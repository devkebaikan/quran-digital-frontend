import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useBookmarks } from "../hooks/useBookmarks";
import HeroQuran from "../components/HeroQuran";

export default function TersimpanPage() {
  const { bookmarks, hapus: hapusBookmark } = useBookmarks();
  const navigate = useNavigate();

  const bukaAyat = (item) => {
    navigate(`/quran/${item.surahId}?ayat=${item.ayahNumber}`);
  };

  return (
    <main className="wrap quran-shell">
      <HeroQuran q="" setQ={() => {}} surahs={[]} />

      <div className="surat-header" style={{ justifyContent: "flex-start" }}>
        <Link to="/quran" className="back-icon-btn" aria-label="Kembali" title="Kembali">
          <ChevronLeft size={24} strokeWidth={1.8} />
        </Link>
        <h2 className="surat-header-title" style={{ fontSize: "1.4rem" }}>Ayat Tersimpan</h2>
      </div>

      {bookmarks.length === 0 ? (
        <p className="kosong">Belum ada ayat yang ditandai.</p>
      ) : (
        <div className="ayat-list">
          {bookmarks.map((item) => (
            <div className="card list-card" key={`${item.surahId}-${item.ayahNumber}`}>
              <div className="info" style={{ flex: 1 }}>
                <strong className="info-nama">
                  {item.surahName} : {item.ayahNumber}
                </strong>
                {item.arabicText && (
                  <p className="arab" dir="rtl" style={{ margin: "4px 0", fontSize: "1.2rem" }}>{item.arabicText}</p>
                )}
                {item.translationSnippet && (
                  <p className="info-sub" style={{ margin: "4px 0" }}>{item.translationSnippet}</p>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <button className="audio-play-btn audio-play-btn-kecil" onClick={() => bukaAyat(item)}>
                  Buka Ayat
                </button>
                <button
                  className="audio-play-btn audio-play-btn-kecil"
                  style={{ background: "var(--danger)" }}
                  onClick={() => hapusBookmark(item.surahId, item.ayahNumber)}
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
