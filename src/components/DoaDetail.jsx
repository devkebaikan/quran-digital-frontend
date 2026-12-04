import { useState } from "react";
import { X, Copy } from "lucide-react";
import "./Doaa.css";

export default function DoaDetail({ doa, tutup }) {
  const [copied, setCopied] = useState(false);

  if (!doa) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(doa.ar).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="doaa-modal-overlay" onClick={tutup}>
      <div className="doaa-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="doaa-modal-head">
          <h2 className="doaa-modal-judul">{doa.nama}</h2>
          <button type="button" className="doaa-modal-tutup" onClick={tutup} aria-label="Tutup">
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        {/* Grup label */}
        <span className="doaa-modal-grup">{doa.grup}</span>

        {/* Teks Arab */}
        <div className="doaa-modal-arab-wrap">
          <p className="doaa-modal-arab">{doa.ar}</p>
        </div>

        {/* Baris aksi Salin — berada di bawah kartu Arab */}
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
  );
}

