import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, Pause, Play } from "lucide-react";
import cacheData from "../dataCache";
import { useAplikasi } from "../contexts/Aplikasi";
import { QARI_DEFAULT_ID } from "../data/enabledQari";
import "./BacaAyatPage.css";

export default function BacaAyatPage() {
  const { surahId: parameterSurat, ayahNumber: parameterAyat } = useParams();
  const { pengaturan } = useAplikasi();
  const surahId = Number(parameterSurat);
  const ayahNumber = Number(parameterAyat);
  const valid = Number.isInteger(surahId) && surahId > 0 && Number.isInteger(ayahNumber) && ayahNumber > 0;

  const [surat, setSurat] = useState(null);
  const [ayat, setAyat] = useState(null);
  const [audio, setAudio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sedangDiputar, setSedangDiputar] = useState(false);
  const audioRef = useRef(null);
  const dipasangRef = useRef(false);

  useEffect(() => {
    if (!valid) return;
    let batal = false;
    setLoading(true);
    setError("");
    setSurat(null);
    setAyat(null);
    setAudio(null);
    setSedangDiputar(false);

    Promise.all([cacheData.surat(), cacheData.ayat(surahId), cacheData.qari()])
      .then(([{ data: daftarSurat }, { data: daftarAyat }, { data: daftarQari }]) => {
        if (batal) return;
        const info = daftarSurat.find((s) => String(s.id) === String(surahId)) || null;
        const verse = daftarAyat.find((v) => v.verse_number === ayahNumber) || null;
        setSurat(info);
        setAyat(verse);
        if (!verse || ayahNumber > daftarAyat.length) {
          setError(`Surat ${surahId} tidak memiliki ayat ${ayahNumber}.`);
          setLoading(false);
          return;
        }
        const pilih =
          daftarQari.find((r) => String(r.id) === String(pengaturan.qariDefault || QARI_DEFAULT_ID)) ||
          daftarQari.find((r) => String(r.id) === String(QARI_DEFAULT_ID)) ||
          daftarQari[0];
        if (!pilih) {
          setLoading(false);
          return;
        }
        return cacheData.audio(pilih.id, surahId).then(({ data: audioData }) => {
          if (batal) return;
          setAudio(audioData || null);
          setLoading(false);
        });
      })
      .catch((e) => {
        if (batal) return;
        setError(e?.message || "Gagal memuat ayat.");
        setLoading(false);
      });

    return () => {
      batal = true;
    };
  }, [valid, surahId, ayahNumber, pengaturan.qariDefault]);

  const penanda = useMemo(() => {
    const kunci = `${surahId}:${ayahNumber}`;
    return (audio?.timestamps || []).find((t) => t.verse_key === kunci) || null;
  }, [audio, surahId, ayahNumber]);

  const bisaPutar = Boolean(audio?.audio_url && penanda);
  const arab = ayat?.text_uthmani || "";
  const terjemahan = (ayat?.translations?.[0]?.text || "").replace(/<[^>]*>/g, "");
  const namaSurat = surat?.name_simple || `Surat ${surahId}`;
  const gayaArab = pengaturan.gayaArab === "utsmani" ? "arab-utsmani" : "arab-lpmq";

  useEffect(() => {
    dipasangRef.current = false;
    const el = audioRef.current;
    if (!el || !audio?.audio_url) return;
    el.pause();
  }, [audio?.audio_url]);

  const pasangAwal = () => {
    const el = audioRef.current;
    if (!el || dipasangRef.current || !penanda) return;
    dipasangRef.current = true;
    el.currentTime = Number(penanda.timestamp_from) / 1000 || 0;
  };

  const hentikanDiAkhir = () => {
    const el = audioRef.current;
    if (!el || !penanda?.timestamp_to) return;
    if (el.currentTime >= Number(penanda.timestamp_to) / 1000) {
      el.pause();
      setSedangDiputar(false);
    }
  };

  const toggleAudio = async () => {
    const el = audioRef.current;
    if (!el || !bisaPutar) return;
    if (!el.paused) {
      el.pause();
      setSedangDiputar(false);
      return;
    }
    pasangAwal();
    try {
      await el.play();
      setSedangDiputar(true);
    } catch {
      setSedangDiputar(false);
    }
  };

  return (
    <main className="wrap ayat-halaman">
      <div className="surat-header">
        <Link to="/quran" className="back-icon-btn" aria-label="Kembali" title="Kembali">
          <ChevronLeft size={24} strokeWidth={1.8} />
        </Link>
        <h1 className="surat-header-title">{namaSurat} · Ayat {ayahNumber}</h1>
        <div className="surat-header-spacer" />
      </div>

      {!valid ? (
        <div className="ayat-halaman-kosong" role="alert">
          <p>Ayat tidak ditemukan.</p>
          <Link className="ayat-halaman-tautan" to="/quran">Kembali ke daftar surat</Link>
        </div>
      ) : loading ? (
        <div className="ayat-halaman-kosong" role="status">Memuat ayat…</div>
      ) : error || !ayat ? (
        <div className="ayat-halaman-kosong" role="alert">
          <p>{error || "Ayat tidak ditemukan."}</p>
          <Link className="ayat-halaman-tautan" to="/quran">Kembali ke daftar surat</Link>
        </div>
      ) : (
        <>
          <article className="ayat-halaman-kartu">
            <div className="ayat-halaman-ref">QS. {namaSurat}: {ayahNumber}</div>
            <p className={`arab ${gayaArab}`} dir="rtl" lang="ar">{arab}</p>
            <p className="arti">{terjemahan}</p>
            <div className="ayat-halaman-audio">
              <button
                type="button"
                className="audio-play-btn"
                onClick={toggleAudio}
                disabled={!bisaPutar}
                aria-label={sedangDiputar ? "Jeda audio ayat" : "Putar audio ayat"}
              >
                {sedangDiputar ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                {sedangDiputar ? "Jeda" : "Putar audio"}
              </button>
              {!bisaPutar && <span>Audio untuk ayat ini tidak tersedia.</span>}
              <audio
                ref={audioRef}
                src={audio?.audio_url || undefined}
                preload="metadata"
                onLoadedMetadata={pasangAwal}
                onTimeUpdate={hentikanDiAkhir}
                onEnded={() => setSedangDiputar(false)}
                onPause={() => setSedangDiputar(false)}
              />
            </div>
          </article>
          <Link className="ayat-halaman-tautan" to={`/quran/${surahId}`}>
            Buka surat lengkap →
          </Link>
        </>
      )}
    </main>
  );
}
