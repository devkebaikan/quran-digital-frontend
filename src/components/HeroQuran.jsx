import { Link, useNavigate } from "react-router-dom";
import { Bookmark, Play, Search, ChevronLeft } from "lucide-react";
import { useBookmarks } from "../hooks/useBookmarks";
import { useAplikasi } from "../contexts/Aplikasi";
import cacheData from "../dataCache";

export default function HeroQuran({ q, setQ, surahs = [] }) {
  const navigate = useNavigate();
  const { terakhirBaca } = useAplikasi();
  const { bookmarks } = useBookmarks();

  // Kembali ke beranda
  const kembaliBeranda = () => {
    navigate("/");
  };

  // Cari nama surat berdasarkan nomor dari daftar surahs yang sudah dimuat
  const namaSurah = (id) => {
    const s = surahs.find((x) => x.id === id);
    return s?.name_simple || (terakhirBaca?.surahNama || "");
  };

  const validTerakhirBaca = terakhirBaca && terakhirBaca.surahId;
  const labelTerakhirBaca = validTerakhirBaca
    ? `${namaSurah(terakhirBaca.surahId)} · Ayat ${terakhirBaca.ayatanNo ?? 1}`
    : "Mulai dari Al-Fatihah";

  const handleTerakhirBaca = () => {
    if (validTerakhirBaca) {
      navigate(`/quran/${terakhirBaca.surahId}?ayat=${terakhirBaca.ayatanNo ?? 1}`);
    } else {
      navigate("/quran/1");
    }
  };

  return (
    <div className="hero-quran">
      <div className="hero-pola" aria-hidden="true" />
      <div className="hero-content">
        <div className="hero-atas">
          <button
            type="button"
            className="hero-kembali"
            aria-label="Kembali ke beranda"
            title="Kembali ke beranda"
            onClick={kembaliBeranda}
          >
            <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="label-emas">AL-QUR'AN · 114 SURAT</div>

        <h1 className="hero-judul">
          <span>Baca Al-Qur'an </span>
          <span className="emas">setiap hari.</span>
        </h1>

        <p className="hero-sub">
          Telusuri 114 surat, lanjutkan bacaan terakhirmu, dan buka ayat yang kamu simpan.
        </p>

        <div className="hero-search">
          <Search className="search-icon" size={20} aria-hidden="true" />
          <input
            type="search"
            aria-label="Cari surat Al-Qur'an"
            placeholder="Contoh: Yasin, 36, Al-Kahfi"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="hero-actions">
          <button
            className="btn-utama"
            onClick={handleTerakhirBaca}
            onMouseEnter={() => cacheData.prefetchAyat(validTerakhirBaca ? terakhirBaca.surahId : 1)}
            onFocus={() => cacheData.prefetchAyat(validTerakhirBaca ? terakhirBaca.surahId : 1)}
            onTouchStart={() => cacheData.prefetchAyat(validTerakhirBaca ? terakhirBaca.surahId : 1)}
          >
            <Play size={18} fill="currentColor" />
            <div className="btn-teks">
              <span className="btn-atas">Terakhir baca</span>
              <span className="btn-bawah">{labelTerakhirBaca}</span>
            </div>
          </button>
          <Link to="/quran/tersimpan" className="btn-outline">
            <Bookmark size={18} />
            <span>Tersimpan ({bookmarks.length})</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
