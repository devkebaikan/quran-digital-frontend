import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Mic } from "lucide-react";
import { QARI_DEFAULT_ID } from "../data/enabledQari";
import usePopoverPosition from "../hooks/usePopoverPosition";

export default function QariSelect({
  reciters = [],
  selectedReciter,
  onPilihReciter,
  onGantiQari,
  loadingReciters,
  reciterError,
}) {
  const [buka, setBuka] = useState(false);
  const wadahRef = useRef(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const optionRefs = useRef([]);

  const aktifQari =
    selectedReciter ||
    reciters.find((r) => Number(r.id) === Number(QARI_DEFAULT_ID)) ||
    reciters[0] ||
    null;

  const idxAktif = reciters.findIndex((r) => Number(r.id) === Number(aktifQari?.id));
  const [fokusOverride, setFokusOverride] = useState(null);
  const fokusIndeks = buka
    ? (fokusOverride ?? (idxAktif >= 0 ? idxAktif : 0))
    : -1;

  const tutup = useCallback(() => setBuka(false), []);

  const { posisi, hitung } = usePopoverPosition({
    triggerRef,
    buka,
    onTutup: tutup,
    lebarMin: 260,
    lebarMaks: 420,
    margin: 12,
    tinggiEstimasi: 280,
    ikutiLebarTrigger: true,
  });

  useEffect(() => {
    if (!buka || fokusIndeks < 0) return;
    optionRefs.current[fokusIndeks]?.scrollIntoView({ block: "nearest" });
  }, [buka, fokusIndeks]);

  useEffect(() => {
    if (!buka) return;
    const diLuar = (e) => {
      if (wadahRef.current?.contains(e.target)) return;
      if (popupRef.current?.contains(e.target)) return;
      setBuka(false);
    };
    const padaKey = (e) => {
      if (e.key === "Escape") {
        setBuka(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        const berikut = (fokusIndeks + 1) % Math.max(reciters.length, 1);
        setFokusOverride(berikut);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const berikut = (fokusIndeks - 1 + reciters.length) % Math.max(reciters.length, 1);
        setFokusOverride(berikut);
      } else if (e.key === "Home") {
        e.preventDefault();
        setFokusOverride(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setFokusOverride(Math.max(reciters.length - 1, 0));
      } else if ((e.key === "Enter" || e.key === " ") && fokusIndeks >= 0) {
        e.preventDefault();
        const r = reciters[fokusIndeks];
        if (r) {
          onGantiQari?.();
          onPilihReciter?.(r);
          setBuka(false);
        }
      }
    };
    document.addEventListener("pointerdown", diLuar);
    document.addEventListener("keydown", padaKey);
    return () => {
      document.removeEventListener("pointerdown", diLuar);
      document.removeEventListener("keydown", padaKey);
    };
  }, [buka, fokusIndeks, reciters, onGantiQari, onPilihReciter]);

  const toggleBuka = () => {
    setFokusOverride(null);
    hitung();
    setBuka((b) => !b);
  };

  const pilih = (r) => {
    onGantiQari?.();
    onPilihReciter?.(r);
    setBuka(false);
  };

  const popup =
    buka &&
    posisi &&
    reciters.length > 0 &&
    createPortal(
      <div
        ref={popupRef}
        className={`qari-popup ${posisi.arah === "atas" ? "ke-atas" : ""}`}
        role="listbox"
        aria-label="Daftar qari"
        style={{
          top: posisi.top,
          bottom: posisi.bottom,
          left: posisi.left,
          width: posisi.lebar,
        }}
      >
        {reciters.map((r, idx) => {
          const isAktif = Number(r.id) === Number(aktifQari?.id);
          const isFokus = idx === fokusIndeks;
          return (
            <button
              key={r.id}
              ref={(el) => (optionRefs.current[idx] = el)}
              type="button"
              role="option"
              aria-selected={isAktif}
              className={`qari-option ${isAktif ? "aktif" : ""} ${isFokus ? "fokus" : ""}`}
              onClick={() => pilih(r)}
            >
              <span className="qari-option-nama">{r.name}</span>
              {isAktif && <Check size={16} className="qari-check" aria-hidden="true" />}
            </button>
          );
        })}
      </div>,
      document.body
    );

  return (
    <div className="qari-select-wadah" ref={wadahRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`qari-select-btn ${buka ? "buka" : ""}`}
        aria-label="Pilih qari"
        aria-haspopup="listbox"
        aria-expanded={buka}
        onClick={toggleBuka}
      >
        <Mic size={16} className="qari-btn-ikon" aria-hidden="true" />
        <span className="qari-btn-nama">
          {loadingReciters
            ? "Memuat qari…"
            : reciterError
              ? "Gagal memuat qari"
              : aktifQari?.name || "Misyari Rasyid Al-Afasi"}
        </span>
        <ChevronDown
          size={16}
          className={`qari-btn-chevron ${buka ? "putar" : ""}`}
          aria-hidden="true"
        />
      </button>
      {popup}
    </div>
  );
}
