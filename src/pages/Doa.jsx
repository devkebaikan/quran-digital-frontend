import { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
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

  const scrollRef = useRef(null);
  const gridRef = useRef(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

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

  const updateArrows = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setShowLeftArrow(scrollLeft > 4);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 4);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateArrows();
    el.addEventListener("scroll", updateArrows);
    window.addEventListener("resize", updateArrows);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      window.removeEventListener("resize", updateArrows);
    };
  }, [groups]);

  const scrollByAmount = (amt) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: amt, behavior: "smooth" });
  };

  const handleChipClick = (g, e) => {
    setActiveGrup(g);
    // scroll chip ke tengah baris chip
    const btn = e.currentTarget;
    if (btn && scrollRef.current) {
      btn.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    }
    // scroll halaman ke awal daftar doa agar langsung terlihat
    if (gridRef.current) {
      const topPos = gridRef.current.getBoundingClientRect().top + window.pageYOffset - 80;
      window.scrollTo({ top: topPos, behavior: "smooth" });
    }
  };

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

      {/* Filter chip sticky / wrap */}
      <div className="doaa-filter-wrap">
        <div className="doaa-filter-container">
          {showLeftArrow && (
            <button
              type="button"
              className="doaa-scroll-arrow doaa-scroll-arrow--left"
              onClick={() => scrollByAmount(-300)}
              aria-label="Geser kiri"
            >
              <ChevronLeft size={18} />
            </button>
          )}

          <div className="doaa-filter-scroll" ref={scrollRef}>
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                className={`doaa-chip${g === activeGrup ? " aktif" : ""}`}
                onClick={(e) => handleChipClick(g, e)}
                aria-pressed={g === activeGrup}
              >
                {g === "semua" ? "Semua" : g}
              </button>
            ))}
          </div>

          {showRightArrow && (
            <button
              type="button"
              className="doaa-scroll-arrow doaa-scroll-arrow--right"
              onClick={() => scrollByAmount(300)}
              aria-label="Geser kanan"
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>
      </div>

      <div ref={gridRef}>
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
      </div>

      {/* Detail modal */}
      {selectedDoa && (
        <DoaDetail doa={selectedDoa} tutup={() => setSelectedDoa(null)} />
      )}
    </main>
  );
}
