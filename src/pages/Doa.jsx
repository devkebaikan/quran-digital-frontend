import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ChevronLeft } from "lucide-react";
import { getDoaList } from "../utils/doaa";
import DoaDetail from "../components/DoaDetail";
import PolaArabesque from "../components/PolaArabesque";

export default function Doa() {
  const navigate = useNavigate();
  const [doaList, setDoaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [activeGrup, setActiveGrup] = useState("semua");
  const [selectedDoa, setSelectedDoa] = useState(null);

  useEffect(() => {
    let batalkan = false;
    setLoading(true);
    setError("");
    getDoaList()
      .then((data) => {
        if (!batalkan) {
          setDoaList(data || []);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!batalkan) {
          setError(e.message || "Gagal memuat doa");
          setLoading(false);
        }
      });
    return () => {
      batalkan = true;
    };
  }, []);

  const groups = useMemo(() => {
    const g = new Set(doaList.map((d) => d.grup));
    return ["semua", ...Array.from(g).sort()];
  }, [doaList]);

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return doaList.filter((d) => {
      const matchGrup = activeGrup === "semua" || d.grup === activeGrup;
      if (!matchGrup) return false;
      if (!kw) return true;
      return (
        (d.nama || "").toLowerCase().includes(kw) ||
        (d.tr || "").toLowerCase().includes(kw) ||
        (d.idn || "").toLowerCase().includes(kw) ||
        (d.grup || "").toLowerCase().includes(kw)
      );
    });
  }, [doaList, q, activeGrup]);

  const kembaliBeranda = () => navigate("/");

  return (
    <main className="wrap doaa-shell">
      {/* Hero */}
      <div className="doaa-hero">
        <PolaArabesque />
        <div className="doaa-hero-content">
          <div className="doaa-hero-atas">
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

          <span className="label-emas">DOA &amp; DZIKIR · {doaList.length} DOA</span>

          <h1 className="doaa-hero-judul">
            <span>Doa untuk </span>
            <span className="emas">setiap keadaan.</span>
          </h1>

          <p className="doaa-hero-sub">
            Kumpulkan doa-doa pilihan dari Al-Qur'an dan Hadits untuk pendampingan ibadah harianmu.
          </p>

          {/* Pencarian */}
          <div className="hero-search">
            <Search className="search-icon" size={20} aria-hidden="true" />
            <input
              type="search"
              aria-label="Cari doa"
              placeholder="Judul, latin, atau arti…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Filter chip */}
      <div className="doaa-filter-wrap">
        <div className="doaa-filter-scroll">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              className={`doaa-chip${g === activeGrup ? " aktif" : ""}`}
              onClick={() => setActiveGrup(g)}
              aria-pressed={g === activeGrup}
            >
              {g === "semua" ? "Semua" : g}
            </button>
          ))}
        </div>
      </div>

      {/* Loading / Error / Empty */}
      {loading && (
        <div className="doaa-loading">
          {[1, 2, 3].map((i) => (
            <div key={i} className="doaa-skeleton-card" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="doaa-empty">
          <p>Gagal memuat data doa.</p>
          <button type="button" className="doaa-retry-btn" onClick={() => window.location.reload()}>
            Coba lagi
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="doaa-empty">
          <p>Tidak ada doa yang cocok dengan pencarianmu.</p>
        </div>
      )}

      {/* Card grid */}
      {!loading && !error && filtered.length > 0 && (
        <div className="doaa-grid">
          {filtered.map((doa) => (
            <button
              key={doa.id}
              type="button"
              className="doaa-card"
              onClick={() => setSelectedDoa(doa)}
              aria-label={`Buka ${doa.nama}`}
            >
              <div className="doaa-card-isi">
                <strong className="doaa-card-nama">{doa.nama}</strong>
                <span className="doaa-card-grup">{doa.grup}</span>
                {doa.idn && (
                  <p className="doaa-card-arti">{doa.idn.slice(0, 100)}{doa.idn.length > 100 ? "…" : ""}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Detail modal */}
      {selectedDoa && (
        <DoaDetail doa={selectedDoa} tutup={() => setSelectedDoa(null)} />
      )}
    </main>
  );
}
