import { useState, useRef, useCallback, useEffect, memo, useMemo } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Check } from "lucide-react";
import { PemutarAudio } from "../components/PemutarAudio";
import HeaderBacaan from "../components/HeaderBacaan";
import ToolbarAyat from "../components/ToolbarAyat";
import MushafSemuaAyat from "../components/MushafSemuaAyat";
import AyahMarker from "../components/AyahMarker";
import { kataDariWords, cariKataAktif } from "../useSorotanKata.js";
import { useBookmarks } from "../hooks/useBookmarks";
import { useCatatan } from "../hooks/useCatatan";
import cacheData from "../dataCache";
import { apiGet } from "../utils/api";
import { useAplikasi } from "../contexts/Aplikasi";
import { QARI_DEFAULT_ID } from "../data/enabledQari";
import { bacaJson, tulisJson } from "../utils/storageSinkron";
import "./BacaSuratPage.css";

// Definisikan di module scope supaya identitas komponen stabil: state lokal
// ToolbarAyat (dialog catatan / menu) tidak ter-reset saat halaman render ulang.
const AyatItem = memo(function AyatItem({
  v,
  surahId,
  namaSurat,
  isAktif,
  sedangDiputar,
  penghitung,
  bisaPutar,
  bookmarked,
  catatan,
  bisaPutarDariAyat,
  pengaturan,
  onKlikTombol,
  onBookmark,
  onPlaySampaiAkhir,
  onSimpanCatatan,
  onHapusCatatan,
  onToast,
  registerAyat,
  registerSpan,
}) {
  const kata = kataDariWords(v.words);
  const gaya = pengaturan.gayaArab || "lpmq";
  const kelasArab = gaya === "utsmani" ? "arab arab-utsmani" : "arab arab-lpmq";
  const terjemahan = (v.translations?.[0]?.text || "").replace(/<[^>]*>/g, "");

  return (
    <article
      ref={registerAyat}
      data-ayat-no={v.verse_number}
      className={`ayat ${isAktif ? "ayat-aktif" : ""}`}
    >
      <ToolbarAyat
        surahId={surahId}
        ayahNumber={v.verse_number}
        surahName={namaSurat}
        arab={v.text_uthmani || ""}
        terjemahan={terjemahan}
        diputar={sedangDiputar}
        penghitung={penghitung}
        bisaPutar={bisaPutar}
        bookmarked={bookmarked}
        adaCatatan={Boolean(catatan?.text)}
        catatanAwal={catatan?.text || ""}
        bisaPutarDariAyat={bisaPutarDariAyat}
        onPlay={onKlikTombol}
        onToggleBookmark={onBookmark}
        onPlaySampaiAkhir={() => onPlaySampaiAkhir?.(v.verse_number)}
        onSimpanCatatan={onSimpanCatatan}
        onHapusCatatan={onHapusCatatan}
        onToast={onToast}
      />
      <p className={kelasArab} dir="rtl" lang="ar">
        {kata.length > 0
          ? kata.map((w) => (
              <span
                key={w.position}
                ref={(s) => registerSpan(w.position, s)}
                className="kata"
                data-pos={w.position}
              >
                {w.text}{" "}
              </span>
            ))
          : v.text_uthmani}
        <AyahMarker number={v.verse_number} />
      </p>
      {pengaturan.tampilkanTerjemahan !== false && (
        <p className="arti">{terjemahan}</p>
      )}
    </article>
  );
});

export default function BacaSuratPage() {
  const { id } = useParams();
  const { pengaturan, setPengaturan, setTerakhirBaca } = useAplikasi();
  const [searchParams] = useSearchParams();
  const { isBookmarked, toggle: toggleBookmark } = useBookmarks();
  const { dapat: dapatCatatan, simpan: simpanCatatan, hapus: hapusCatatan } = useCatatan();

  // tentukan apakah ini rute surah atau juz
  const isJuz = id?.startsWith("juz/") ?? false;
  const surahId = isJuz ? null : id;
  const juzId = isJuz ? id.replace("juz/", "") : null;

  const [reciters, setReciters] = useState([]);
  const [reciterError, setReciterError] = useState("");
  const [loadingReciters, setLoadingReciters] = useState(false);
  const [selectedReciter, setSelectedReciter] = useState(null);
  const [ulang] = useState(pengaturan.pengulanganDefault ?? 1);

  const [verses, setVerses] = useState(() => (surahId ? cacheData.ayatSync(surahId) : null));
  const [daftarSurat, setDaftarSurat] = useState(() => cacheData.suratSync() || []);
  const [suratInfo, setSuratInfo] = useState(() => {
    if (!surahId) return null;
    const daftar = cacheData.suratSync() || [];
    return daftar.find((s) => String(s.id) === String(surahId)) || null;
  });
  const [toast, setToast] = useState(null);
  const [error, setError] = useState("");
  const [jumlahRender, setJumlahRender] = useState(12);

  const [sorotKata, setSorotKata] = useState({ kunci: null, pos: -1 });
  const [sorotAyat, setSorotAyat] = useState(null);
  const [aktifAyat, setAktifAyat] = useState(null);
  const [jedaAyat, setJedaAyat] = useState(false);
  const [audioBerjalan, setAudioBerjalan] = useState(false);
  const [audioStatus, setAudioStatus] = useState(null);
  const [nUlang, setNUlang] = useState(0);
  const [adaTimestamps, setAdaTimestamps] = useState(false);
  const [timestamps, setTimestamps] = useState([]);

  // Keadaan UI header & daftar ayat (bukan logika data/audio)
  const [modeBaca, setModeBaca] = useState(() => bacaJson("quran_modeBaca", "per-ayat") || "per-ayat");
  const setModeBacaDANsimpan = (m) => {
    setModeBaca(m);
    tulisJson("quran_modeBaca", m);
  };
  const [ayatTerlihat, setAyatTerlihat] = useState(null);
  const [ayatLompat, setAyatLompat] = useState(null);

  // Toggle cepat Utsmani / LPMQ. Satu sumber kebenaran: preferensi di context
  // (pengaturan.gayaArab) yang otomatis tersimpan ke localStorage.
  const gayaArab = pengaturan.gayaArab || "lpmq";
  const gantiGayaArab = useCallback(
    (g) => setPengaturan({ gayaArab: g }),
    [setPengaturan]
  );

  void timestamps;

  const kataSpanRefs = useRef(new Map());
  const ayatElRefs = useRef(new Map());
  const kataMapRef = useRef(new Map());
  // ref ayat terakhir yang sudah di-scroll — scroll hanya saat ayat BERGANTI
  const lastScrolledAyatRef = useRef(null);
  // ref timestamp sentuhan terakhir user (untuk pause auto-scroll saat scroll manual)
  const lastUserScrollRef = useRef(0);
  const pemutarRef = useRef(null);

  // muat daftar qari
  const muatDaftarQari = useCallback(() => {
    setLoadingReciters(true);
    setReciterError("");
    cacheData
      .qari()
      .then(({ data }) => {
        setReciters(data);
        // cacheData.qari() sudah menyaring qari aktif; setting lama yang
        // menunjuk qari nonaktif otomatis dikembalikan ke qari pertama.
        const qariPilih =
          data.find((r) => Number(r.id) === Number(pengaturan.qariDefault || QARI_DEFAULT_ID)) ||
          data.find((r) => Number(r.id) === Number(QARI_DEFAULT_ID)) ||
          data[0];
        setSelectedReciter(qariPilih);
        if (qariPilih && String(pengaturan.qariDefault ?? "") !== String(qariPilih.id)) {
          setPengaturan({ qariDefault: qariPilih.id });
        }
      })
      .catch((e) => {
        setReciterError(e.message);
        console.error("[qari] gagal memuat daftar qari:", e.message);
      })
      .finally(() => setLoadingReciters(false));
  }, [pengaturan.qariDefault, setPengaturan]);

  // muat ayat dari surah atau juz
  const muatAyat = useCallback(() => {
    let batalkan = false;
    const cached = surahId ? cacheData.ayatSync(surahId) : null;
    setVerses(cached);
    setError("");
    setJumlahRender(12);

    if (surahId) {
      cacheData
        .ayat(surahId)
        .then(({ data }) => {
          if (batalkan) return;
          setVerses(data);
          setError("");
        })
        .catch((e) => {
          if (batalkan) return;
          setVerses(null);
          setError(e.message);
        });
    }

    if (juzId) {
      apiGet(`/api/juz/${juzId}/ayat`)
        .then((res) => {
          if (batalkan) return;
          setVerses(res.verses || []);
          setError("");
        })
        .catch((e) => {
          if (batalkan) return;
          setVerses(null);
          setError(e.message);
        });
    }

    return () => {
      batalkan = true;
    };
  }, [surahId, juzId]);

  useEffect(() => {
    const bersihkan = muatAyat();
    return () => bersihkan?.();
  }, [muatAyat]);

  // ambil nama surah dari daftar surat (dipakai juga untuk label ayat di mode juz)
  useEffect(() => {
    let batalkan = false;
    cacheData
      .surat()
      .then(({ data }) => {
        if (batalkan) return;
        const daftar = data || [];
        setDaftarSurat(daftar);
        setSuratInfo(
          surahId ? daftar.find((s) => String(s.id) === String(surahId)) || null : null
        );
      })
      .catch(() => {});
    return () => {
      batalkan = true;
    };
  }, [surahId]);

  // simpan riwayat terakhir baca (nama surah + nomor ayat)
  useEffect(() => {
    if (!surahId) return;
    setTerakhirBaca({
      surahId: Number(surahId),
      surahNama: suratInfo?.name_simple || `Surat ${surahId}`,
      surahNamaArab: suratInfo?.name_arabic || "",
      ayatNo: 1,
      waktu: Date.now(),
    });
  }, [surahId, suratInfo, setTerakhirBaca]);

  useEffect(() => {
    muatDaftarQari();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // sinkronkan kata map
  useEffect(() => {
    if (!verses) return;
    const m = new Map();
    for (const v of verses) {
      const kunci = surahId ? `${surahId}:${v.verse_number}` : `juz:${v.verse_number}`;
      m.set(kunci, v.words || []);
    }
    kataMapRef.current = m;
  }, [verses, surahId]);

  // render bertahap: tampilkan 12 ayat pertama secepat mungkin, lanjut +24 per frame
  useEffect(() => {
    if (!verses || jumlahRender >= verses.length) return;
    const rAF =
      window.requestAnimationFrame || ((cb) => setTimeout(cb, 16));
    const cAF = window.cancelAnimationFrame || clearTimeout;
    const id = rAF(() => {
      setJumlahRender((n) => Math.min(n + 24, verses.length));
    });
    return () => {
      cAF(id);
    };
  }, [verses, jumlahRender]);

  const kunciAyat = useCallback(
    (no) => (surahId ? `${surahId}:${no}` : `juz:${no}`),
    [surahId]
  );

  // kunci data (bookmark/catatan) selalu memakai nomor surat asli, termasuk saat mode juz
  const infoSuratAyat = useCallback(
    (v) => {
      const asal = String(v?.verse_key || "").split(":")[0];
      const id = Number(asal || surahId);
      const info =
        daftarSurat.find((s) => String(s.id) === String(id)) ||
        (String(id) === String(surahId) ? suratInfo : null);
      return {
        surahId: id,
        surahName: info?.name_simple || `Surat ${id}`,
      };
    },
    [daftarSurat, suratInfo, surahId]
  );

  const lapor = useCallback((teks) => {
    setToast({ id: Date.now() + Math.random(), teks });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  // Lift status audio untuk mini-player bar ringkas.
  const handleAudioStatus = useCallback((status) => {
    setAudioStatus(status);
  }, []);

  const ayatDariUrl = useMemo(() => {
    const n = Number(searchParams.get("ayat"));
    return Number.isInteger(n) && n > 0 ? n : null;
  }, [searchParams]);

  // Nomor yang dipakai dropdown "Ke ayat" (data yang sudah ada, tanpa request baru)
  const daftarNomorAyat = useMemo(() => {
    if (suratInfo?.verses_count) {
      return Array.from({ length: suratInfo.verses_count }, (_, i) => i + 1);
    }
    return (verses || []).map((v) => v.verse_number);
  }, [suratInfo, verses]);

  // pastikan ayat dari tautan ikut dirender sebelum discroll
  useEffect(() => {
    if (!verses || !ayatDariUrl) return;
    setJumlahRender((n) => Math.max(n, Math.min(ayatDariUrl, verses.length)));
  }, [verses, ayatDariUrl]);

  // Tunggu sampai elemen ayat tersedia (render bertahap), lalu scroll + sorot ~2 detik.
  useEffect(() => {
    if (!ayatDariUrl || (verses && ayatDariUrl > verses.length)) return;
    let batal = false;
    let raf = 0;
    let timer = 0;
    const coba = () => {
      if (batal) return;
      const el = ayatElRefs.current.get(kunciAyat(ayatDariUrl));
      if (!el) {
        raf = requestAnimationFrame(coba);
        return;
      }
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.add("ayat-deeplink");
      timer = window.setTimeout(() => el.classList.remove("ayat-deeplink"), 2000);
    };
    raf = requestAnimationFrame(coba);
    return () => {
      batal = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [ayatDariUrl, verses, kunciAyat]);

  // Dropdown "Ke ayat": pastikan ayat tujuan ikut dirender sebelum discroll.
  useEffect(() => {
    if (!ayatLompat || !verses) return;
    const indeks = daftarNomorAyat.indexOf(ayatLompat);
    if (indeks < 0) return;
    setJumlahRender((n) => Math.max(n, indeks + 1));
    let batal = false;
    let raf = 0;
    let timer = 0;
    const coba = () => {
      if (batal) return;
      const el = ayatElRefs.current.get(kunciAyat(ayatLompat));
      if (!el) {
        raf = requestAnimationFrame(coba);
        return;
      }
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.add("ayat-deeplink");
      timer = window.setTimeout(() => {
        el.classList.remove("ayat-deeplink");
        setAyatLompat(null);
      }, 1600);
    };
    raf = requestAnimationFrame(coba);
    return () => {
      batal = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [ayatLompat, verses, daftarNomorAyat, kunciAyat]);

  // Ayat yang sedang terlihat dipakai sebagai label dropdown pada header ringkas.
  useEffect(() => {
    if (!verses || verses.length === 0) return;
    const pengamat = new IntersectionObserver(
      (entri) => {
        const terlihat = entri
          .filter((e) => e.isIntersecting)
          .map((e) => Number(e.target.dataset.ayatNo))
          .filter(Number.isFinite);
        if (terlihat.length > 0) setAyatTerlihat(Math.min(...terlihat));
      },
      { rootMargin: "-96px 0px -55% 0px", threshold: 0 }
    );
    for (const [, el] of ayatElRefs.current) {
      if (el) pengamat.observe(el);
    }
    return () => pengamat.disconnect();
  }, [verses, jumlahRender]);

  const handleTimestamps = useCallback((ts) => {
    setTimestamps(ts);
    setAdaTimestamps(ts.length > 0);
  }, []);

  // Deteksi scroll manual oleh user untuk jeda auto-scroll sementara
  useEffect(() => {
    const handleTouchOrWheel = () => {
      lastUserScrollRef.current = Date.now();
    };
    window.addEventListener("wheel", handleTouchOrWheel, { passive: true });
    window.addEventListener("touchmove", handleTouchOrWheel, { passive: true });
    return () => {
      window.removeEventListener("wheel", handleTouchOrWheel);
      window.removeEventListener("touchmove", handleTouchOrWheel);
    };
  }, []);

  const handleSorot = useCallback(
    ({ kunci, ms, from, to, segments }) => {
      const kata = kataMapRef.current.get(kunci)?.filter((w) => w.type === "word");
      if (!kata || kata.length === 0) return;
      const hasil = cariKataAktif(kata, segments, from, to, ms);
      if (!hasil) return;
      setSorotKata((prev) =>
        prev.kunci === kunci && prev.pos === hasil.wordPos
          ? prev
          : { kunci, pos: hasil.wordPos }
      );
      setSorotAyat((prev) => (prev === kunci ? prev : kunci));
    },
    []
  );

  // Auto-scroll hanya dipicu saat sorotAyat (ayat aktif) BERGANTI, dan tidak bertabrakan dengan scroll manual user
  useEffect(() => {
    if (!sorotAyat) return;
    if (lastScrolledAyatRef.current === sorotAyat) return;

    // Jika user baru saja scroll manual dalam 3 detik terakhir, jangan paksakan auto-scroll
    const waktuSejakScrollUser = Date.now() - lastUserScrollRef.current;
    if (waktuSejakScrollUser < 3000) return;

    const el = ayatElRefs.current.get(sorotAyat);
    if (el) {
      lastScrolledAyatRef.current = sorotAyat;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [sorotAyat]);

  const handleJeda = (olehPerAyat, n) => {
    if (olehPerAyat && n !== undefined) setNUlang(n);
  };

  const handleSelesai = () => {
    setAktifAyat(null);
    setJedaAyat(false);
    setNUlang(0);
  };

  const handleAkhirSurat = useCallback(() => {
    setSorotKata({ kunci: null, pos: -1 });
    setSorotAyat(null);
  }, []);

  const handleResetPerAyat = () => {
    const p = pemutarRef.current;
    if (p) {
      p.stopAyat();
      p.resetAyat();
    }
    setAktifAyat(null);
    setJedaAyat(false);
    setNUlang(0);
    setSorotKata({ kunci: null, pos: -1 });
    setSorotAyat(null);
  };

  const handleStop = () => {
    setSorotKata({ kunci: null, pos: -1 });
    setSorotAyat(null);
    setAktifAyat(null);
    setJedaAyat(false);
    setNUlang(0);
  };

  const klikTombolAyat = (no) => {
    const p = pemutarRef.current;
    if (!p) return;
    const k = kunciAyat(no);
    if (!p.timestamps.some((t) => t.verse_key === k)) return;

    if (aktifAyat === k && jedaAyat) {
      p.lanjutAyat();
      setJedaAyat(false);
      setNUlang(1);
      return;
    }
    if (aktifAyat === k && p.isPlaying) {
      p.pause();
      setJedaAyat(true);
      return;
    }
    p.stopSuratPenuh();
    setNUlang(1);
    setAktifAyat(k);
    setJedaAyat(false);
    p.putarAyat(k, ulang);
  };

  const stopAyat = () => {
    const p = pemutarRef.current;
    if (!p) return;
    p.stopAyat();
    setAktifAyat(null);
    setJedaAyat(false);
    setNUlang(0);
    handleStop();
  };
  void stopAyat;

  const displayCounter =
    aktifAyat && nUlang > 0
      ? (ulang === null ? `${nUlang}/∞` : `${nUlang}/${ulang}`)
      : null;

  // terapkan sorotan kata
  useEffect(() => {
    for (const [k, spans] of kataSpanRefs.current) {
      spans.forEach((s, i) => {
        const harus = k === sorotKata.kunci && i === sorotKata.pos;
        s.classList.toggle("kata-aktif", harus);
      });
    }
  }, [sorotKata]);

  // terapkan sorotan ayat
  useEffect(() => {
    for (const [k, el] of ayatElRefs.current) {
      el.classList.toggle("ayat-aktif", k === sorotAyat);
    }
  }, [sorotAyat]);

  const toggleBookmarkAyat = useCallback(
    (v) => {
      const { surahId: idSurat, surahName } = infoSuratAyat(v);
      const tersimpan = toggleBookmark({
        surahId: idSurat,
        ayahNumber: v.verse_number,
        surahName,
        translationSnippet: v.translations?.[0]?.text?.replace(/<[^>]*>/g, "") || "",
        createdAt: Date.now(),
        arabicText: v.text_uthmani || "",
      });
      lapor(tersimpan ? "Ayat disimpan" : "Bookmark dihapus");
    },
    [infoSuratAyat, lapor, toggleBookmark]
  );

  const putarSampaiAkhir = useCallback(
    (no) => {
      const p = pemutarRef.current;
      if (!p?.putarSuratDariAyat?.(kunciAyat(no))) return;
      setAktifAyat(null);
      setJedaAyat(false);
      setNUlang(0);
      lastScrolledAyatRef.current = null;
      lapor("Memutar dari ayat ini");
    },
    [kunciAyat, lapor]
  );

  const daftarVerses = (verses || []).slice(0, jumlahRender);

  return (
    <div className="ayat-halaman-luar">
      <main className="wrap ayat-halaman">
        <HeaderBacaan
          suratInfo={suratInfo}
          juzId={juzId}
          daftarAyat={daftarNomorAyat}
          ayatAktif={
            sorotAyat ? Number(String(sorotAyat).split(":")[1]) : ayatTerlihat
          }
          mode={modeBaca}
          onMode={setModeBacaDANsimpan}
          gayaArabLokal={gayaArab}
          onGantiGaya={gantiGayaArab}
          sedangDiputar={audioBerjalan}
          onTogglePlay={() => pemutarRef.current?.togglePlay()}
          onLompatAyat={setAyatLompat}
          onAudioStop={() => pemutarRef.current?.stop()}
          audioWaktuTeks={audioStatus?.waktuTeks || ""}
          audioProgressPersen={audioStatus?.persen ?? 0}
          audioAyatNomor={audioStatus?.ayatNomor ?? null}
        >
          <PemutarAudio
            ref={pemutarRef}
            surah={surahId ? { id: Number(surahId) } : { id: Number(juzId), isJuz: true }}
            reciters={reciters}
            reciterError={reciterError}
            loadingReciters={loadingReciters}
            muatDaftarQari={muatDaftarQari}
            selectedReciter={selectedReciter}
            onPilihReciter={setSelectedReciter}
            onJeda={handleJeda}
            onSelesai={handleSelesai}
            onSorot={handleSorot}
            onGantiQari={handleResetPerAyat}
            onTimestamps={handleTimestamps}
            onAkhirSurat={handleAkhirSurat}
            onStop={handleStop}
            onPlayingChange={setAudioBerjalan}
            onAudioStatus={handleAudioStatus}
            onToast={lapor}
          />
        </HeaderBacaan>

        {error && (
          <div className="state-msg">
            <p className="err">Gagal memuat ayat: {error}</p>
            <button className="audio-play-btn" onClick={() => muatAyat()}>
              Coba lagi
            </button>
          </div>
        )}

        {verses === null ? (
          <div className="skeleton-list">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-ayat">
                <div className="skeleton-header" />
                <div className="skeleton-arab" />
                <div className="skeleton-arti" />
              </div>
            ))}
          </div>
        ) : modeBaca === "semua-ayat" ? (
          <MushafSemuaAyat
            surahId={surahId}
            juzId={juzId}
            verses={verses || []}
            suratInfo={suratInfo}
            gayaArabLokal={gayaArab}
            aktifAyat={sorotAyat}
            pengaturan={pengaturan}
            isBookmarked={isBookmarked}
            dapatCatatan={dapatCatatan}
            toggleBookmark={toggleBookmarkAyat}
            simpanCatatan={simpanCatatan}
            hapusCatatan={hapusCatatan}
            onToast={lapor}
            sorotKata={sorotKata}
          />
        ) : (
          <div className="ayat-list">
            {daftarVerses.map((v) => {
              const k = kunciAyat(v.verse_number);
              const isAktif = aktifAyat === k || sorotAyat === k;
              const { surahId: idSurat, surahName } = infoSuratAyat(v);
              const bookmarked = isBookmarked(idSurat, v.verse_number);

              const registerSpan = (pos, span) => {
                let arr = kataSpanRefs.current.get(k);
                if (!arr) {
                  arr = [];
                  kataSpanRefs.current.set(k, arr);
                }
                if (span) arr[pos] = span;
              };
              const registerAyat = (el) => {
                if (el) ayatElRefs.current.set(k, el);
              };

              return (
                <AyatItem
                  key={surahId ? `${surahId}-${v.verse_number}` : `juz-${v.verse_number}`}
                  v={v}
                  surahId={idSurat}
                  namaSurat={surahName}
                  isAktif={isAktif}
                  sedangDiputar={isAktif && audioBerjalan && !jedaAyat}
                  penghitung={isAktif ? displayCounter : null}
                  bisaPutar={adaTimestamps}
                  bookmarked={bookmarked}
                  catatan={dapatCatatan(idSurat, v.verse_number)}
                  bisaPutarDariAyat={adaTimestamps && !isJuz}
                  pengaturan={pengaturan}
                  onKlikTombol={() => klikTombolAyat(v.verse_number)}
                  onBookmark={() => toggleBookmarkAyat(v)}
                  onPlaySampaiAkhir={putarSampaiAkhir}
                  onSimpanCatatan={simpanCatatan}
                  onHapusCatatan={hapusCatatan}
                  onToast={lapor}
                  registerAyat={registerAyat}
                  registerSpan={registerSpan}
                />
              );
            })}
          </div>
        )}

        {toast && (
          <div className="ayat-toast" role="status" aria-live="polite" key={toast.id}>
            <Check size={16} aria-hidden="true" />
            {toast.teks}
          </div>
        )}
      </main>
    </div>
  );
}
