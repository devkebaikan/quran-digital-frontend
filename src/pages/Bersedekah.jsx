import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";

const URL_DONASI = "https://alfilaha.id/donasi";

export default function Bersedekah() {
  return (
    <main className="wrap">
      <div className="surat-header">
        <Link to="/" className="back-icon-btn" aria-label="Kembali" title="Kembali">
          <ChevronLeft size={24} strokeWidth={1.8} />
        </Link>
        <h1 className="surat-header-title">Bersedekah</h1>
        <div className="surat-header-spacer" />
      </div>

      <div style={{ textAlign: "center", padding: "24px" }}>
        <p style={{ color: "#666", maxWidth: "420px", margin: "0 auto 24px" }}>
          Salurkan kebaikan dan sedekah untuk mendukung program Al-Qur'an
          Digital. Setiap sedekah sangat berarti.
        </p>

        {URL_DONASI ? (
          <a
            className="audio-play-btn"
            href={URL_DONASI}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-block",
              padding: "12px 24px",
              textDecoration: "none",
              fontSize: "1rem",
            }}
          >
            🤲 Buka Halaman Donasi
          </a>
        ) : (
          <p style={{ color: "#b91c1c" }}>
            URL donasi belum diatur. Silakan set <code>VITE_DONASI_URL</code>{" "}
            di <code>.env</code>.
          </p>
        )}
      </div>
    </main>
  );
}
