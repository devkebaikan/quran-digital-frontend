import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Check,
  Code2,
  Download,
  Image as ImageIcon,
  Share2,
  X,
} from "lucide-react";
import { salinTeks } from "../utils/clipboard";
import {
  gambarKartuAyat,
  salinAtauUnduh,
  salinGambar,
  unduhGambar,
} from "../utils/gambarAyat";
import "./DialogBagikanAyat.css";

const FOKUS = 'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

function IkonFacebook(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.47 1.48-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
    </svg>
  );
}

function IkonX(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.25l-4.9-6.42L6.4 22H3.3l7.24-8.28L2.8 2h6.4l4.43 5.86L18.9 2Zm-1.1 18h1.73L7.26 3.9H5.4L17.8 20Z" />
    </svg>
  );
}

function IkonWhatsApp(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.34 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.17h-.01a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.4c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.25 8.24Zm4.52-6.16c-.25-.12-1.47-.73-1.7-.81-.23-.08-.4-.12-.57.12-.17.25-.65.81-.8.98-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23a7.5 7.5 0 0 1-2.77-2.58c-.17-.29-.02-.45.13-.6.13-.13.29-.34.43-.51.14-.17.19-.29.29-.48.1-.19.05-.36-.02-.51-.08-.12-.57-1.37-.78-1.88-.2-.5-.41-.43-.57-.44h-.49c-.17 0-.45.06-.68.32-.23.25-.88.86-.88 2.09s.9 2.42 1.03 2.59c.12.17 1.78 2.71 4.3 3.8.6.26 1.07.42 1.43.54.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.16-.48-.29Z" />
    </svg>
  );
}

function htmlAman(teks) {
  return String(teks || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function potongTeks(teks, anggaran) {
  const asli = String(teks || "");
  if (anggaran < 3) return "";
  if (encodeURIComponent(asli).length <= anggaran) return asli;
  let lo = 0;
  let hi = asli.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (encodeURIComponent(`${asli.slice(0, mid)}...`).length <= anggaran) lo = mid;
    else hi = mid - 1;
  }
  return `${asli.slice(0, lo).trimEnd()}...`;
}

function teksUntukX(arab, terjemahan, url) {
  // URL dikirim lewat parameter &url, jadi tidak diulang di dalam teks.
  // Sisakan ruang untuk parameter dan URL supaya total tetap <280 karakter.
  const anggaran = Math.max(0, 270 - encodeURIComponent(url).length - 10);
  const awal = `${arab}\n`;
  if (encodeURIComponent(awal).length < anggaran) {
    const sisa = anggaran - encodeURIComponent(awal).length;
    return `${awal}${potongTeks(terjemahan, sisa)}`;
  }
  // Ayat yang sangat panjang: teks Arabnya sendiri yang dipersingkat.
  return potongTeks(arab, anggaran);
}

export default function DialogBagikanAyat({
  surahId,
  ayahNumber,
  surahName,
  arab = "",
  terjemahan = "",
  onToast,
  tutup,
}) {
  const [tab, setTab] = useState("ayat");
  const [tersalin, setTersalin] = useState(false);
  const [panelMedia, setPanelMedia] = useState(false);
  const [ukuran, setUkuran] = useState("persegi");
  const [temaGambar, setTemaGambar] = useState("gelap");
  const [pratinjau, setPratinjau] = useState(null);
  const [pratinjauError, setPratinjauError] = useState("");
  const [memproses, setMemproses] = useState(false);
  const dialogRef = useRef(null);
  const tutupRef = useRef(null);
  const kembaliRef = useRef(null);
  const kembaliPanelRef = useRef(null);
  const timerSalinRef = useRef(0);
  const urlPratinjauRef = useRef(null);
  const judulId = `bagikan-judul-${surahId}-${ayahNumber}`;

  const referensi = `QS. ${surahName}: ${ayahNumber}`;
  const teksLengkap = `${arab}\n${terjemahan}\n(${referensi})`;
  const url = useMemo(() => {
    const asal = window.location.origin;
    const patokan =
      tab === "ayat"
        ? `/quran/${surahId}/${ayahNumber}`
        : `/quran/${surahId}?ayat=${ayahNumber}`;
    return new URL(patokan, asal).toString();
  }, [tab, surahId, ayahNumber]);

  const buatBlob = useCallback(
    () =>
      gambarKartuAyat({
        arab,
        terjemahan,
        referensi,
        lebar: 1080,
        tinggi: ukuran === "story" ? 1920 : 1080,
        tema: temaGambar,
      }),
    [arab, terjemahan, referensi, ukuran, temaGambar]
  );
  const namaGambar = `quran-${surahId}-${ayahNumber}.png`;

  useEffect(() => {
    kembaliRef.current = document.activeElement;
    tutupRef.current?.focus();
    const lama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = lama;
      window.clearTimeout(timerSalinRef.current);
      if (urlPratinjauRef.current) {
        URL.revokeObjectURL(urlPratinjauRef.current);
        urlPratinjauRef.current = null;
      }
      if (kembaliRef.current instanceof HTMLElement) kembaliRef.current.focus();
    };
  }, []);

  useEffect(() => {
    const padaTombol = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (panelMedia) setPanelMedia(false);
        else tutup();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const fokus = [...dialogRef.current.querySelectorAll(FOKUS)].filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
      if (fokus.length === 0) return;
      const pertama = fokus[0];
      const terakhir = fokus[fokus.length - 1];
      if (e.shiftKey && document.activeElement === pertama) {
        e.preventDefault();
        terakhir.focus();
      } else if (!e.shiftKey && document.activeElement === terakhir) {
        e.preventDefault();
        pertama.focus();
      }
    };
    document.addEventListener("keydown", padaTombol, true);
    return () => document.removeEventListener("keydown", padaTombol, true);
  }, [panelMedia, tutup]);

  useEffect(() => {
    if (panelMedia) kembaliPanelRef.current?.focus();
  }, [panelMedia]);

  useEffect(() => {
    if (!panelMedia) return;
    let batal = false;
    buatBlob()
      .then((blob) => {
        if (batal) return;
        const hasil = URL.createObjectURL(blob);
        urlPratinjauRef.current = hasil;
        setPratinjau(hasil);
      })
      .catch(() => {
        if (!batal) setPratinjauError("Pratinjau tidak dapat dibuat.");
      });
    return () => {
      batal = true;
      if (urlPratinjauRef.current) {
        URL.revokeObjectURL(urlPratinjauRef.current);
        urlPratinjauRef.current = null;
      }
    };
  }, [panelMedia, buatBlob]);

  const salinTautan = async () => {
    const berhasil = await salinTeks(url);
    if (!berhasil) {
      onToast?.("Gagal menyalin");
      return;
    }
    setTersalin(true);
    window.clearTimeout(timerSalinRef.current);
    timerSalinRef.current = window.setTimeout(() => setTersalin(false), 2000);
    onToast?.("Tautan disalin");
  };

  const bukaSosial = (target) => {
    window.open(target, "_blank", "noopener,noreferrer");
  };

  const salinSematkan = async () => {
    const sematan =
      `<blockquote style="border-left:3px solid #e5b25d;margin:0;padding-left:16px">\n` +
      `<p lang="ar" dir="rtl" style="font-family:'LPMQ Isep Misbah',serif;font-size:1.5rem">${htmlAman(arab)}</p>\n` +
      `<p>${htmlAman(terjemahan)}</p>\n` +
      `<footer>(${htmlAman(referensi)}) — <a href="${htmlAman(url)}">${htmlAman(url)}</a></footer>\n` +
      `</blockquote>`;
    const berhasil = await salinTeks(sematan);
    onToast?.(berhasil ? "Kode sematan disalin" : "Gagal menyalin");
  };

  const salinAtauUnduhKartu = async () => {
    setMemproses(true);
    try {
      const blob = await buatBlob();
      const hasil = await salinAtauUnduh(blob, namaGambar);
      onToast?.(hasil === "tersalin" ? "Gambar disalin" : "Gambar diunduh");
    } catch {
      onToast?.("Gagal membuat gambar");
    } finally {
      setMemproses(false);
    }
  };

  const unduhKartu = async () => {
    setMemproses(true);
    try {
      const blob = await buatBlob();
      unduhGambar(blob, namaGambar);
      onToast?.("Gambar diunduh");
    } catch {
      onToast?.("Gagal membuat gambar");
    } finally {
      setMemproses(false);
    }
  };

  const salinDariPanel = async () => {
    setMemproses(true);
    try {
      const blob = await buatBlob();
      if (await salinGambar(blob)) onToast?.("Gambar disalin");
      else {
        unduhGambar(blob, namaGambar);
        onToast?.("Gambar diunduh");
      }
    } catch {
      onToast?.("Gagal membuat gambar");
    } finally {
      setMemproses(false);
    }
  };

  const aksi = [
    {
      label: "Facebook",
      ikon: <IkonFacebook className="bagikan-ikon-svg" />,
      jalankan: () =>
        bukaSosial(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`),
    },
    {
      label: "X",
      ikon: <IkonX className="bagikan-ikon-svg" />,
      jalankan: () =>
        bukaSosial(
          `https://x.com/intent/post?text=${encodeURIComponent(teksUntukX(arab, terjemahan, url))}&url=${encodeURIComponent(url)}`
        ),
    },
    {
      label: "WhatsApp",
      ikon: <IkonWhatsApp className="bagikan-ikon-svg" />,
      jalankan: () =>
        bukaSosial(`https://wa.me/?text=${encodeURIComponent(`${teksLengkap}\n${url}`)}`),
    },
    {
      label: "Salin Sematkan",
      ikon: <Code2 size={24} strokeWidth={1.8} aria-hidden="true" />,
      jalankan: salinSematkan,
    },
    {
      label: "Hasilkan Media",
      ikon: <ImageIcon size={24} strokeWidth={1.8} aria-hidden="true" />,
      jalankan: () => {
        setPratinjau(null);
        setPratinjauError("");
        setPanelMedia(true);
      },
    },
    {
      label: "Salin/Unduh",
      ikon: <Download size={24} strokeWidth={1.8} aria-hidden="true" />,
      jalankan: salinAtauUnduhKartu,
    },
  ];

  return createPortal(
    <div
      className="bagikan-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) tutup();
      }}
    >
      <div
        ref={dialogRef}
        className="bagikan-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={judulId}
      >
        <button
          ref={tutupRef}
          type="button"
          className="bagikan-tutup"
          onClick={tutup}
          aria-label="Tutup bagikan"
          title="Tutup"
        >
          <X size={20} aria-hidden="true" />
        </button>

        {panelMedia ? (
          <div className="bagikan-media">
            <button
              ref={kembaliPanelRef}
              type="button"
              className="bagikan-kembali"
              onClick={() => setPanelMedia(false)}
            >
              <ArrowLeft size={18} aria-hidden="true" />
              Kembali
            </button>
            <h2 id={judulId} className="bagikan-media-judul">Hasilkan Media</h2>

            <div className="bagikan-pratinjau">
              {pratinjau && (
                <img
                  src={pratinjau}
                  alt={`Pratinjau kartu ayat ${referensi}`}
                  className={`bagikan-pratinjau-gambar${ukuran === "story" ? " story" : ""}`}
                />
              )}
              {!pratinjau && !pratinjauError && (
                <div className="bagikan-pratinjau-pemuat">Menyiapkan pratinjau…</div>
              )}
              {pratinjauError && <p className="bagikan-error">{pratinjauError}</p>}
            </div>

            <p className="bagikan-label">Ukuran</p>
            <div className="bagikan-pilihan" role="group" aria-label="Ukuran gambar">
              {[
                { nilai: "persegi", teks: "Persegi 1080x1080" },
                { nilai: "story", teks: "Story 1080x1920" },
              ].map((pil) => (
                <button
                  key={pil.nilai}
                  type="button"
                  className="bagikan-chip"
                  aria-pressed={ukuran === pil.nilai}
                  onClick={() => {
                    setPratinjau(null);
                    setUkuran(pil.nilai);
                  }}
                >
                  {ukuran === pil.nilai && <Check size={14} aria-hidden="true" />}
                  {pil.teks}
                </button>
              ))}
            </div>

            <p className="bagikan-label">Tema</p>
            <div className="bagikan-pilihan" role="group" aria-label="Tema gambar">
              {[
                { nilai: "gelap", teks: "Gelap" },
                { nilai: "terang", teks: "Terang" },
                { nilai: "teal", teks: "Teal" },
              ].map((pil) => (
                <button
                  key={pil.nilai}
                  type="button"
                  className="bagikan-chip"
                  aria-pressed={temaGambar === pil.nilai}
                  onClick={() => {
                    setPratinjau(null);
                    setTemaGambar(pil.nilai);
                  }}
                >
                  {temaGambar === pil.nilai && <Check size={14} aria-hidden="true" />}
                  {pil.teks}
                </button>
              ))}
            </div>

            <div className="bagikan-media-aksi">
              <button type="button" className="bagikan-utama" onClick={unduhKartu} disabled={memproses}>
                <Download size={17} aria-hidden="true" /> Unduh PNG
              </button>
              <button type="button" className="bagikan-sekunder" onClick={salinDariPanel} disabled={memproses}>
                <Share2 size={17} aria-hidden="true" /> Salin
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 id={judulId} className="bagikan-judul">
              Bagikan Al-Quran!
            </h2>

            <div className="bagikan-hadits">
              <p>Nabi ﷺ bersabda:</p>
              <p>'Sampaikanlah dariku, meskipun hanya satu ayat.'</p>
              <p>(HR. Al-Bukhari 3461)</p>
            </div>

            <p className="bagikan-label">Tautan terbuka</p>
            <div className="bagikan-tab" role="tablist" aria-label="Jenis tautan">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "ayat"}
                onClick={() => {
                  setTab("ayat");
                  setTersalin(false);
                }}
              >
                Hanya ayat
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "surah"}
                onClick={() => {
                  setTab("surah");
                  setTersalin(false);
                }}
              >
                Ayat dalam surah
              </button>
            </div>

            <div className="bagikan-tautan">
              <input
                type="text"
                readOnly
                value={url}
                aria-label="Tautan ayat"
                onFocus={(e) => e.currentTarget.select()}
              />
              <button type="button" className="bagikan-salin" onClick={salinTautan}>
                {tersalin ? <Check size={16} aria-hidden="true" /> : null}
                {tersalin ? "Tersalin" : "Salin tautan"}
              </button>
            </div>

            <div className="bagikan-grid">
              {aksi.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="bagikan-item"
                  onClick={item.jalankan}
                  disabled={memproses && item.label === "Salin/Unduh"}
                >
                  <span className="bagikan-lingkaran">{item.ikon}</span>
                  <span className="bagikan-nama">{item.label}</span>
                </button>
              ))}
            </div>

            <p className="bagikan-catatan">Membagikan ayat tidak mengubah audio atau bookmark.</p>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
