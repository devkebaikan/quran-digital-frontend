import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Trash2, X } from "lucide-react";

const FOKUS = 'textarea, button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

export default function DialogCatatanAyat({
  surahId,
  ayahNumber,
  surahName,
  nilaiAwal = "",
  onSimpan,
  onHapus,
  onToast,
  tutup,
}) {
  const [nilai, setNilai] = useState(nilaiAwal);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const dialogRef = useRef(null);
  const textareaRef = useRef(null);
  const kembaliRef = useRef(null);
  const judulId = `catatan-judul-${surahId}-${ayahNumber}`;
  const bersih = nilai.trim() === nilaiAwal.trim();
  const adaCatatan = nilaiAwal.trim().length > 0;

  useEffect(() => {
    kembaliRef.current = document.activeElement;
    textareaRef.current?.focus();
    const lama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = lama;
      if (kembaliRef.current instanceof HTMLElement) kembaliRef.current.focus();
    };
  }, []);

  const mintaTutup = () => {
    if (bersih || !nilai.trim()) {
      tutup();
      return;
    }
    setKonfirmasi(true);
  };

  const simpan = () => {
    const isi = nilai.trim();
    if (!isi) return;
    onSimpan?.(surahId, ayahNumber, isi);
    onToast?.("Catatan disimpan");
    tutup();
  };

  const hapus = () => {
    onHapus?.(surahId, ayahNumber);
    onToast?.("Catatan dihapus");
    tutup();
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (konfirmasi) setKonfirmasi(false);
        else mintaTutup();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const fokus = [...dialogRef.current.querySelectorAll(FOKUS)];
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
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  });

  return createPortal(
    <div
      className="ayat-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) mintaTutup();
      }}
    >
      <div
        ref={dialogRef}
        className="catatan-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={judulId}
      >
        <div className="catatan-kepala">
          <div>
            <h2 id={judulId}>Catatan ayat</h2>
            <p>QS. {surahName}: {ayahNumber}</p>
          </div>
          <button type="button" className="ayat-ikon-tutup" onClick={mintaTutup} aria-label="Tutup catatan" title="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <label className="catatan-label" htmlFor={`catatan-isian-${surahId}-${ayahNumber}`}>
          Catatan pribadi
        </label>
        <textarea
          id={`catatan-isian-${surahId}-${ayahNumber}`}
          ref={textareaRef}
          className="catatan-textarea"
          value={nilai}
          onChange={(e) => setNilai(e.target.value)}
          rows={5}
          placeholder="Tulis catatan untuk ayat ini…"
        />

        {konfirmasi && (
          <div className="catatan-konfirmasi" role="alertdialog" aria-label="Catatan belum disimpan">
            <p>Catatan belum disimpan. Simpan perubahan atau buang?</p>
            <div className="catatan-konfirmasi-aksi">
              <button type="button" onClick={() => setKonfirmasi(false)}>Batal</button>
              <button type="button" onClick={() => { setNilai(nilaiAwal); setKonfirmasi(false); tutup(); }}>Buang</button>
              <button type="button" className="utama" onClick={simpan}>Simpan</button>
            </div>
          </div>
        )}

        <div className="catatan-aksi">
          {adaCatatan && (
            <button type="button" className="catatan-hapus" onClick={hapus}>
              <Trash2 size={16} aria-hidden="true" />
              Hapus catatan
            </button>
          )}
          <button type="button" className="catatan-simpan" onClick={simpan} disabled={!nilai.trim()}>
            <Check size={16} aria-hidden="true" />
            Simpan
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
