import { useState, useEffect, useRef } from "react";
import { X, Copy } from "lucide-react";
import "./Doaa.css";

export default function DoaDetail({ doa, tutup }) {
  const [copied, setCopied] = useState(false);
  const modalRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        tutup();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    // Fokus ke modal saat dibuka
    if (modalRef.current) {
      modalRef.current.focus();
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [tutup]);

  if (!doa) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(doa.ar).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="doaa-modal-overlay" onClick={tutup}>
      <div
        className="doaa-modal"
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={doa.nama}
      >
        {/* Sticky Header */}
        <div className="doaa-modal-sticky-head">
          <div className="doaa-modal-head">
            <h2 className="doaa-modal-judul">{doa.nama}</h2>
            <button type="button" className="doaa-modal-tutup" onClick={tutup} aria-label="Tutup">
              <X size={20} strokeWidth={2} />
            </button>
          </div>
          {/* Grup label */}
          <span className="doaa-modal-grup">{doa.grup}</span>
        </div>

        {/* Scrollable Body */}
        <div className="doaa-modal-body">
          {/* Teks Arab */}
          <div className="doaa-modal-arab-wrap">
            <p className="doaa-modal-arab">{doa.ar}</p>
          </div>

          {/* Baris aksi Salin */}
          <div className="doaa-modal-copy-bar">
            <button
              type="button"
              className={`doaa-modal-copy-row${copied ? " copied" : ""}`}
              onClick={handleCopy}
              aria-label="Salin teks Arab"
              title={copied ? "Tersalin" : "Salin"}
            >
              <Copy size={16} strokeWidth={2} aria-hidden="true" />
              {copied ? "Tersalin" : "Salin"}
            </button>
          </div>

          {/* Latin */}
          {doa.tr && (
            <div className="doaa-modal-latin">
              <span className="doaa-modal-label">Latin</span>
              <p>{doa.tr}</p>
            </div>
          )}

          {/* Terjemahan */}
          {doa.idn && (
            <div className="doaa-modal-idn">
              <span className="doaa-modal-label">Arti</span>
              <p>{doa.idn}</p>
            </div>
          )}

          {/* Referensi hadits */}
          {doa.tentang && (
            <div className="doaa-modal-referensi">
              <span className="doaa-modal-label">Referensi</span>
              <p dangerouslySetInnerHTML={{ __html: doa.tentang.replace(/\n/g, "<br/>") }} />
            </div>
          )}

          {/* Tags */}
          {doa.tag && doa.tag.length > 0 && (
            <div className="doaa-modal-tags">
              {doa.tag.map((t) => (
                <span key={t} className="doaa-modal-tag">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
