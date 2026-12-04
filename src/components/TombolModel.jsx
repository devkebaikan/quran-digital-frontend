import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, X } from "lucide-react";
import usePopoverPosition from "../hooks/usePopoverPosition";
import useMediaQuery from "../hooks/useMediaQuery";

/**
 * Tombol "Model" (pilih gaya penulisan Arab).
 *
 * - Tablet/desktop (>=640px): popup `position: fixed` via portal, dihitung
 *   dan di-clamp ke viewport oleh usePopoverPosition.
 * - Mobile (<640px): bottom sheet dengan backdrop, tetap ter-render utuh
 *   tidak terpotong tepi layar.
 *
 * Terpasang dua kali di header (lengkap + ringkas), perilaku sama.
 */
export default function TombolModel({ gayaArabLokal, onGantiGaya }) {
  const [buka, setBuka] = useState(false);
  const wadahRef = useRef(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const sheetRef = useRef(null);
  const adalahMobile = useMediaQuery("(max-width: 639px)");

  const tutup = useCallback(() => setBuka(false), []);

  const { posisi } = usePopoverPosition({
    triggerRef,
    buka: buka && !adalahMobile,
    onTutup: tutup,
    lebarMaks: 280,
    margin: 12,
    tinggiEstimasi: 220,
  });

  // Kunci papan + tutup di luar / Escape
  useEffect(() => {
    if (!buka) return;
    const diLuar = (e) => {
      if (wadahRef.current?.contains(e.target)) return;
      if (popupRef.current?.contains(e.target)) return;
      setBuka(false);
    };
    const padaKey = (e) => {
      if (e.key === "Escape") setBuka(false);
    };
    document.addEventListener("pointerdown", diLuar);
    document.addEventListener("keydown", padaKey);
    return () => {
      document.removeEventListener("pointerdown", diLuar);
      document.removeEventListener("keydown", padaKey);
    };
  }, [buka]);

  // Fokus ke panel saat buka (bottom sheet)
  useEffect(() => {
    if (!buka) return;
    const fokus = () => {
      if (sheetRef.current) {
        sheetRef.current.focus();
      } else if (popupRef.current) {
        popupRef.current.focus();
      }
    };
    fokus();
  }, [buka]);

  // Kunci scroll dokumen saat bottom sheet terbuka (mobile)
  useEffect(() => {
    if (!buka || !adalahMobile) return;
    const asli = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = asli;
    };
  }, [buka, adalahMobile]);

  const pilih = (gaya) => {
    onGantiGaya(gaya);
    setBuka(false);
  };

  const daftarOpsi = [
    {
      id: "utsmani",
      nama: "Utsmani",
      pratinjau: "بِسْمِ ٱللَّهِ",
      kelas: "arab-utsmani",
    },
    {
      id: "lpmq",
      nama: "LPMQ Isep Misbah",
      pratinjau: "بِسْمِ ٱللَّهِ",
      kelas: "arab-lpmq",
    },
  ];

  const panelPopup = (
    <div
      ref={popupRef}
      tabIndex={-1}
      className={`bh-model-popup ${posisi?.arah === "atas" ? "ke-atas" : ""}`}
      role="listbox"
      aria-label="Model"
      style={
        posisi
          ? {
              top: posisi.top,
              bottom: posisi.bottom,
              left: posisi.left,
              width: posisi.lebar,
            }
          : undefined
      }
    >
      <p className="bh-model-judul">MODEL</p>
      {daftarOpsi.map((o) => (
        <button
          key={o.id}
          type="button"
          role="option"
          aria-selected={gayaArabLokal === o.id}
          className={`bh-model-item ${gayaArabLokal === o.id ? "aktif" : ""}`}
          onClick={() => pilih(o.id)}
        >
          <div className="bh-model-item-kiri">
            <span className="bh-model-item-nama">{o.nama}</span>
            <span className={`bh-model-preview ${o.kelas}`} dir="rtl" lang="ar">
              {o.pratinjau}
            </span>
          </div>
          {gayaArabLokal === o.id && (
            <Check size={16} className="bh-model-check" aria-hidden="true" />
          )}
        </button>
      ))}
    </div>
  );

  // Bottom sheet mobile
  const sheet =
    buka &&
    adalahMobile &&
    createPortal(
      <div className="bh-model-sheet-latar" onClick={tutup}>
        <div
          ref={sheetRef}
          tabIndex={-1}
          className="bh-model-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Model"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bh-sheet-kepala">
            <span className="bh-model-judul">MODEL</span>
            <button
              type="button"
              className="bh-sheet-tutup"
              aria-label="Tutup"
              onClick={tutup}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {daftarOpsi.map((o) => (
            <button
              key={o.id}
              type="button"
              role="option"
              aria-selected={gayaArabLokal === o.id}
              className={`bh-model-item ${gayaArabLokal === o.id ? "aktif" : ""}`}
              onClick={() => pilih(o.id)}
            >
              <div className="bh-model-item-kiri">
                <span className="bh-model-item-nama">{o.nama}</span>
                <span className={`bh-model-preview ${o.kelas}`} dir="rtl" lang="ar">
                  {o.pratinjau}
                </span>
              </div>
              {gayaArabLokal === o.id && (
                <Check size={16} className="bh-model-check" aria-hidden="true" />
              )}
            </button>
          ))}
          <button
            type="button"
            className="bh-sheet-tutup-tombol"
            onClick={tutup}
          >
            Tutup
          </button>
        </div>
      </div>,
      document.body
    );

  return (
    <div className="bh-model-wadah" ref={wadahRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`bh-model-btn ${buka ? "buka" : ""}`}
        aria-label="Model"
        title="Model"
        aria-haspopup="dialog"
        aria-expanded={buka}
        onClick={() => setBuka((b) => !b)}
      >
        <span className="bh-model-label">Model</span>
        <ChevronDown
          size={14}
          className={`bh-model-chevron ${buka ? "putar" : ""}`}
          aria-hidden="true"
        />
      </button>

      {buka && !adalahMobile && createPortal(panelPopup, document.body)}
      {sheet}
    </div>
  );
}
