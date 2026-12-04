import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { LoaderCircle, Pause, Play, Square } from "lucide-react";
import QariSelect from "./QariSelect";
import { cariAyatAktif } from "../useSorotanKata.js";
import cacheData from "../dataCache";

const OFFSET_AWAL_SEKON = 0.05;
const TOLERANSI_MS = 300;

// MOCK sementara untuk verifikasi UI mini-player header (diaktifkan ?mockAudio=1, lalu dihapus).
const MOCK_AUDIO =
  import.meta.env.DEV &&
  typeof location !== "undefined" &&
  new URLSearchParams(location.search).get("mockAudio") === "1";
const mockAudioData = MOCK_AUDIO
  ? {
      audio_url: "about:blank",
      duration: 120,
      timestamps: [],
    }
  : null;

export const PemutarAudio = forwardRef(function PemutarAudio(
  {
    surah,
    reciters,
    reciterError,
    loadingReciters,
    muatDaftarQari,
    selectedReciter,
    onPilihReciter,
    onJeda,
    onSelesai,
    onSorot,
    onGantiQari,
    onTimestamps,
    onAkhirSurat,
    onStop,
    onPlayingChange,
    onAudioStatus,
    onToast,
  },
  apiRef
) {
  const [audioData, setAudioData] = useState(MOCK_AUDIO ? mockAudioData : null);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [isPlaying, setIsPlaying] = useState(MOCK_AUDIO);
  const [sedangMulai, setSedangMulai] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(MOCK_AUDIO ? 42000 : 0);
  const [durasiAudio, setDurasiAudio] = useState(MOCK_AUDIO ? 120000 : null);
  const audioRef = useRef(null);
  const onJedaRef = useRef(onJeda);
  const onSelesaiRef = useRef(onSelesai);
  const onSorotRef = useRef(onSorot);
  const onAkhirSuratRef = useRef(onAkhirSurat);
  const onStopRef = useRef(onStop);
  const onPlayingChangeRef = useRef(onPlayingChange);
  const onAudioStatusRef = useRef(onAudioStatus);
  const onToastRef = useRef(onToast);

  useEffect(() => {
    onPlayingChangeRef.current = onPlayingChange;
  }, [onPlayingChange]);

  useEffect(() => {
    onAudioStatusRef.current = onAudioStatus;
  }, [onAudioStatus]);

  useEffect(() => {
    onToastRef.current = onToast;
  }, [onToast]);

  useEffect(() => {
    onJedaRef.current = onJeda;
  }, [onJeda]);
  useEffect(() => {
    onSelesaiRef.current = onSelesai;
  }, [onSelesai]);
  useEffect(() => {
    onSorotRef.current = onSorot;
  }, [onSorot]);
  useEffect(() => {
    onAkhirSuratRef.current = onAkhirSurat;
  }, [onAkhirSurat]);
  useEffect(() => {
    onStopRef.current = onStop;
  }, [onStop]);

  const ayatModeRef = useRef({ kunci: null, ulang: 1, n: 0, sudah: false });
  const tsRef = useRef([]);
  const rafRef = useRef(0);
  const lewatiPembuka = true;
  const [aktifVerseKey, setAktifVerseKey] = useState(MOCK_AUDIO ? `${surah?.id || 8}:5` : null);

  useEffect(() => {
    if (!MOCK_AUDIO) return;
    onPlayingChangeRef.current?.(isPlaying);
  }, [isPlaying]);

  // ambil data audio (JSON kecil) saat qari/surah berubah
  useEffect(() => {
    if (MOCK_AUDIO || !selectedReciter) return;
    setLoadingAudio(true);
    setAudioError("");
    setAudioData(null);
    setIsPlaying(false);
    setSedangMulai(false);
    setCurrentTimeMs(0);
    setDurasiAudio(null);
    let batalkan = false;

    cacheData
      .audio(selectedReciter.id, surah.id)
      .then(({ data }) => {
        if (batalkan) return;
        setAudioData(data);
      })
      .catch((e) => {
        if (!batalkan) {
          const pesanErr = "Gagal memuat data audio. Coba lagi.";
          setAudioError(pesanErr);
          onToastRef.current?.(pesanErr);
          console.error("[audio] gagal memuat data audio:", e.message);
        }
      })
      .finally(() => {
        if (!batalkan) setLoadingAudio(false);
      });

    return () => {
      batalkan = true;
    };
  }, [selectedReciter, surah.id]);

  // set src audio dan sinkronkan event
  useEffect(() => {
    if (!audioData?.audio_url || !audioRef.current) return;
    const audio = audioRef.current;
    audio.preload = "auto";
    audio.muted = false;
    audio.volume = 1;
    audio.src = audioData.audio_url;
    audio.load();

    let lastTimeMs = 0;
    const tick = () => {
      const modeAyat = ayatModeRef.current.kunci !== null;
      const ms = audio.currentTime * 1000;

      if (!modeAyat && Math.abs(ms - lastTimeMs) >= 100) {
        lastTimeMs = ms;
        setCurrentTimeMs(ms);
      }

      let kunciAktif;
      let tAktif;
      if (modeAyat) {
        kunciAktif = ayatModeRef.current.kunci;
        tAktif = tsRef.current.find((x) => x.verse_key === kunciAktif);
      } else {
        tAktif = cariAyatAktif(tsRef.current, ms);
        kunciAktif = tAktif ? tAktif.verse_key : null;
      }

      if (!modeAyat) {
        const baru = kunciAktif ?? null;
        setAktifVerseKey((prev) => (prev === baru ? prev : baru));
      }

      // Jangan mengisi sorotan saat audio sedang pause: tick tetap berjalan
      // sehingga tanpa pengecekan ini ayat pertama ikut tersorot & auto-scroll.
      if (tAktif && !audio.paused && !audio.ended) {
        onSorotRef.current?.({
          mode: modeAyat ? "ayat" : "surat",
          kunci: kunciAktif,
          ms,
          from: tAktif.timestamp_from,
          to: tAktif.timestamp_to,
          segments: tAktif.segments || [],
        });
      }

      if (modeAyat && !ayatModeRef.current.sudah) {
        const ayat = ayatModeRef.current;
        const t = tsRef.current.find((x) => x.verse_key === ayat.kunci);
        if (t && ms >= t.timestamp_to - TOLERANSI_MS) {
          ayat.sudah = true;
          audio.pause();
          if (ayat.ulang === null || ayat.n < ayat.ulang) {
            ayat.n += 1;
            onJedaRef.current?.(true, ayat.n);
            audio.currentTime = t.timestamp_from / 1000;
            audio.play().catch(() => {});
            ayat.sudah = false;
          } else {
            onJedaRef.current?.(true, ayat.n);
            ayatModeRef.current.kunci = null;
            ayatModeRef.current.n = 0;
            onSelesaiRef.current?.();
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    const onPlaying = () => {
      setIsPlaying(true);
      setSedangMulai(false);
      setAudioError("");
      onPlayingChangeRef.current?.(true);
    };
    const onPause = () => {
      setIsPlaying(false);
      setSedangMulai(false);
      onPlayingChangeRef.current?.(false);
    };
    const onEnded = () => {
      setIsPlaying(false);
      setSedangMulai(false);
      onPlayingChangeRef.current?.(false);
      if (ayatModeRef.current.kunci === null) {
        onAkhirSuratRef.current?.();
      }
    };
    const onWaiting = () => {
      setSedangMulai(true);
    };
    const onStalled = () => {
      setSedangMulai(true);
    };
    const onCanPlay = () => {
      // Jika audio sudah siap dan belum ada error, siapkannya untuk diputar.
      // Jangan set isPlaying di sini; tetap tunggu event "playing".
      setSedangMulai(false);
    };
    const onError = () => {
      const kode = audio.error?.code;
      const pesan = audio.error?.message || "";
      console.warn("[audio] error", { kode, pesan, src: audio.src });
      const pesanErr = "Audio gagal diputar, coba qari lain atau periksa koneksi.";
      setAudioError(pesanErr);
      onToastRef.current?.(pesanErr);
      setIsPlaying(false);
      setSedangMulai(false);
      onPlayingChangeRef.current?.(false);
    };
    const onLoadedMetadata = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDurasiAudio(audio.duration * 1000);
      }
    };

    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("stalled", onStalled);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("error", onError);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);

    return () => {
      cancelAnimationFrame(rafRef.current);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("stalled", onStalled);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
      setCurrentTimeMs(0);
      setDurasiAudio(null);
      onPlayingChangeRef.current?.(false);
    };
  }, [audioData?.audio_url]);

  // sinkronkan timestamps
  useEffect(() => {
    const ts = [...(audioData?.timestamps || [])].sort(
      (a, b) => a.timestamp_from - b.timestamp_from
    );
    tsRef.current = ts;
    onTimestamps?.(ts);
  }, [audioData?.timestamps, onTimestamps]);

  // bersihkan sorotan saat unmount
  useEffect(
    () => () => {
      document.querySelectorAll(".ayat.ayat-aktif").forEach((el) =>
        el.classList.remove("ayat-aktif")
      );
      document.querySelectorAll(".arab .kata-aktif").forEach((el) =>
        el.classList.remove("kata-aktif")
      );
    },
    []
  );

  const togglePlay = useCallback(() => {
    if (!audioRef.current || !audioData) return;
    const audio = audioRef.current;
    audio.muted = false;
    audio.volume = 1;

    let waktuAwal = 0;
    if (lewatiPembuka) {
      if (tsRef.current && tsRef.current.length > 0) {
        const t1 =
          tsRef.current.find((x) => x.verse_key === `${surah.id}:1`) ||
          tsRef.current[0];
        if (t1 && typeof t1.timestamp_from === "number" && t1.timestamp_from > 0) {
          waktuAwal = Math.max(0, t1.timestamp_from / 1000 - OFFSET_AWAL_SEKON);
        }
      }
    }

    if (isPlaying) {
      audio.pause();
    } else {
      if (ayatModeRef.current.kunci !== null) {
        ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
        onSelesaiRef.current?.();
      }
      const pos = audio.currentTime;
      const sudahSelesai = audio.ended || pos === 0;
      if (sudahSelesai && waktuAwal > 0) {
        audio.currentTime = waktuAwal;
      }
      setAudioError("");
      setSedangMulai(true);
      // Panggil play() langsung dari event klik, tanpa await, agar tidak
      // diblokir kebijakan autoplay.
      audio
        .play()
        .then(() => {
          // Event "playing" akan memastikan state benar-benar sudah bersuara.
        })
        .catch(() => {
          const pesanErr = "Audio gagal diputar, coba qari lain atau periksa koneksi.";
          setSedangMulai(false);
          setIsPlaying(false);
          setAudioError(pesanErr);
          onToastRef.current?.(pesanErr);
          onPlayingChangeRef.current?.(false);
        });
    }
  }, [isPlaying, audioData, lewatiPembuka, surah.id]);

  useImperativeHandle(
    apiRef,
    () => ({
      get timestamps() {
        return tsRef.current;
      },
      get isPlaying() {
        return audioRef.current ? !audioRef.current.paused : false;
      },
      togglePlay,
      putarAyat(kunci, ulang) {
        const audio = audioRef.current;
        const t = tsRef.current.find((x) => x.verse_key === kunci);
        if (!audio || !t) return;
        audio.muted = false;
        audio.volume = 1;
        ayatModeRef.current = { kunci, ulang: ulang ?? 1, n: 1, sudah: false };
        setAktifVerseKey(kunci);
        audio.currentTime = t.timestamp_from / 1000;
        setSedangMulai(true);
        audio
          .play()
          .catch(() => {
            const pesanErr = "Audio gagal diputar, coba qari lain atau periksa koneksi.";
            setSedangMulai(false);
            setIsPlaying(false);
            setAudioError(pesanErr);
            onToastRef.current?.(pesanErr);
          });
      },
      lanjutAyat() {
        const audio = audioRef.current;
        if (!audio) return;
        audio.muted = false;
        audio.volume = 1;
        setSedangMulai(true);
        audio
          .play()
          .catch(() => {
            const pesanErr = "Audio gagal diputar, coba qari lain atau periksa koneksi.";
            setSedangMulai(false);
            setIsPlaying(false);
            setAudioError(pesanErr);
            onToastRef.current?.(pesanErr);
          });
      },
      pause() {
        audioRef.current?.pause();
      },
      stopAyat() {
        const audio = audioRef.current;
        const ayat = ayatModeRef.current;
        if (!audio) return;
        audio.pause();
        const t = tsRef.current.find((x) => x.verse_key === ayat.kunci);
        audio.currentTime = t ? t.timestamp_from / 1000 : 0;
        ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
        setAktifVerseKey(null);
        setSedangMulai(false);
      },
      resetAyat() {
        const audio = audioRef.current;
        if (!audio) return;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
        tsRef.current = [];
        setAktifVerseKey(null);
        setCurrentTimeMs(0);
        setSedangMulai(false);
      },
      stopSuratPenuh() {
        audioRef.current?.pause();
        setSedangMulai(false);
      },
      mulaiSurat() {
        const audio = audioRef.current;
        if (!audio) return;
        audio.muted = false;
        audio.volume = 1;
        ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
        audio.currentTime = 0;
        setSedangMulai(true);
        audio
          .play()
          .catch(() => {
            const pesanErr = "Audio gagal diputar, coba qari lain atau periksa koneksi.";
            setSedangMulai(false);
            setIsPlaying(false);
            setAudioError(pesanErr);
            onToastRef.current?.(pesanErr);
          });
      },
      // Putar surat penuh mulai dari ayat tertentu (bukan mode pengulangan per ayat).
      putarSuratDariAyat(kunci) {
        const audio = audioRef.current;
        const t = tsRef.current.find((x) => x.verse_key === kunci);
        if (!audio || !t) return false;
        audio.muted = false;
        audio.volume = 1;
        ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
        onSelesaiRef.current?.();
        audio.currentTime = t.timestamp_from / 1000;
        setSedangMulai(true);
        audio
          .play()
          .catch(() => {
            const pesanErr = "Audio gagal diputar, coba qari lain atau periksa koneksi.";
            setSedangMulai(false);
            setIsPlaying(false);
            setAudioError(pesanErr);
            onToastRef.current?.(pesanErr);
          });
        return true;
      },
      resetSurat() {
        const audio = audioRef.current;
        if (!audio) return;
        audio.pause();
        audio.currentTime = 0;
        ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
        setAktifVerseKey(null);
        setCurrentTimeMs(0);
        setSedangMulai(false);
      },
      stop() {
        const a = audioRef.current;
        if (!a) return;
        a.pause();
        a.currentTime = 0;
        ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
        setAktifVerseKey(null);
        setCurrentTimeMs(0);
        setIsPlaying(false);
        setSedangMulai(false);
        setAudioError("");
        onPlayingChangeRef.current?.(false);
        onStopRef.current?.();
      },
    }),
    [togglePlay]
  );

  const formatWaktu = (ms) => {
    const totalDetik = Math.floor(ms / 1000);
    const menit = Math.floor(totalDetik / 60);
    const detik = totalDetik % 60;
    return `${menit}:${String(detik).padStart(2, "0")}`;
  };

  const durasiRelatif = () => {
    const sumberDurasi = durasiAudio ?? audioData?.duration ?? 0;
    if (!lewatiPembuka || !tsRef.current?.length) return sumberDurasi;
    const t1 =
      tsRef.current.find((x) => x.verse_key === `${surah.id}:1`) ||
      tsRef.current[0];
    const msAwal =
      t1 && typeof t1.timestamp_from === "number" ? t1.timestamp_from : 0;
    return Math.max(0, sumberDurasi - msAwal);
  };

  const waktuRelatif = (ms) => {
    if (!lewatiPembuka || !tsRef.current?.length) return ms;
    const t1 =
      tsRef.current.find((x) => x.verse_key === `${surah.id}:1`) ||
      tsRef.current[0];
    const msAwal =
      t1 && typeof t1.timestamp_from === "number" ? t1.timestamp_from : 0;
    return Math.max(0, ms - msAwal);
  };

  const durasi = durasiRelatif();
  const persen =
    durasi > 0
      ? Math.min(100, Math.max(0, (waktuRelatif(currentTimeMs) / durasi) * 100))
      : 0;
  const waktuTeks = `${formatWaktu(waktuRelatif(currentTimeMs))} / ${formatWaktu(
    durasi
  )}`;
  const ayatNomor =
    aktifVerseKey !== null
      ? Number(String(aktifVerseKey).split(":")[1])
      : null;

  // Umumkan status ke parent (header ringkas) tanpa mengubah logika audio.
  useEffect(() => {
    if (!onAudioStatusRef.current) return;
    if (!(isPlaying || sedangMulai) || !audioData) {
      onAudioStatusRef.current(null);
      return;
    }
    onAudioStatusRef.current({
      waktuTeks,
      persen,
      ayatNomor,
    });
  }, [isPlaying, sedangMulai, audioData, waktuTeks, persen, ayatNomor]);

  const hentikan = () => {
    const a = audioRef.current;
    if (!a) return;
    a.pause();
    a.currentTime = 0;
    ayatModeRef.current = { kunci: null, ulang: 1, n: 0, sudah: false };
    setAktifVerseKey(null);
    setCurrentTimeMs(0);
    setIsPlaying(false);
    setSedangMulai(false);
    setAudioError("");
    onStopRef.current?.();
  };

  const statusTombol =
    loadingAudio || sedangMulai
      ? "memuat"
      : isPlaying
        ? "main"
        : "siap";

  return (
    <div className="audio-player">
      <div className="audio-controls">
        <QariSelect
          reciters={reciters}
          selectedReciter={selectedReciter}
          onPilihReciter={onPilihReciter}
          onGantiQari={onGantiQari}
          loadingReciters={loadingReciters}
          reciterError={reciterError}
        />
        <button
          className="audio-play-btn"
          onClick={togglePlay}
          disabled={!selectedReciter || statusTombol === "memuat"}
          title={!selectedReciter ? "Pilih qari dulu" : undefined}
          aria-label={statusTombol === "main" ? "Jeda audio surat" : "Putar surat"}
        >
          {statusTombol === "memuat" ? (
            <>
              <LoaderCircle size={16} className="berputar" aria-hidden="true" /> Memuat...
            </>
          ) : statusTombol === "main" ? (
            <>
              <Pause size={16} aria-hidden="true" /> Jeda
            </>
          ) : (
            <>
              <Play size={16} aria-hidden="true" /> Putar surat
            </>
          )}
        </button>
      </div>

      {reciterError && (
        <div className="audio-err-box">
          <p className="err">
            Gagal memuat daftar qari. Pastikan backend berjalan.{" "}
            <small>(detail: {reciterError})</small>
          </p>
          <button className="audio-play-btn audio-play-btn-kecil" onClick={muatDaftarQari}>
            Coba lagi
          </button>
        </div>
      )}
      {audioError && !onToast && <p className="err">{audioError}</p>}

      <audio ref={audioRef} preload="auto" />
      <div
        className={`audio-status-anim${(isPlaying || sedangMulai) && audioData ? " buka" : ""}`}
        aria-hidden={!((isPlaying || sedangMulai) && audioData)}
      >
        {(isPlaying || sedangMulai) && audioData && (
          <div className="audio-status">
            <div className="audio-progress" aria-hidden="true">
              <span style={{ width: `${persen}%` }} />
            </div>
            <span className="audio-time">
              {formatWaktu(waktuRelatif(currentTimeMs))} / {formatWaktu(durasi)}
            </span>
            {aktifVerseKey !== null && (
              <span className="audio-active-verse">Ayat {aktifVerseKey.split(":")[1]}</span>
            )}
            <button
              type="button"
              className="audio-stop"
              onClick={hentikan}
              aria-label="Stop audio"
            >
              <Square size={12} aria-hidden="true" /> Stop
            </button>
          </div>
        )}
      </div>
    </div>
  );
});
