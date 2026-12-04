import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  Calendar as CalendarIcon, 
  Crosshair, 
  MapPin, 
  Hourglass,
  Clock,
  Sun,
  Sunrise,
  Sunset,
  Cloud,
  Moon,
  Volume2,
  VolumeX
} from "lucide-react";
import { apiGet } from "../utils/api";
import { useAplikasi } from "../contexts/Aplikasi";
import ModalLokasi from "../components/ModalLokasi";
import { deteksiLokasi } from "../utils/lokasi";
import { formatHijriah, formatMasehi } from "../utils/hijri";

function formatDurasiPendek(detik) {
  const h = Math.floor(detik / 3600);
  const m = Math.floor((detik % 3600) / 60);
  if (h > 0) {
    return `${h} j ${m} m`;
  }
  return `${m} m`;
}

function tanggalZona(tz, offsetHari = 0) {
  try {
    const f = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const base = new Date();
    base.setDate(base.getDate() + offsetHari);
    return f.format(base);
  } catch {
    const base = new Date();
    base.setDate(base.getDate() + offsetHari);
    return base.toISOString().split("T")[0];
  }
}

export default function JadwalShalat() {
  const { lokasi, setLokasi } = useAplikasi();
  const navigate = useNavigate();
  const [openLokasi, setOpenLokasi] = useState(false);
  const [jadwal, setJadwal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [offsetHari, setOffsetHari] = useState(0);
  const [waktuSekarang, setWaktuSekarang] = useState(() => new Date());
  const dateInputRef = useRef(null);

  const tz = lokasi?.zonaWaktu || "Asia/Jakarta";
  const tanggalStr = tanggalZona(tz, offsetHari);

  // Status adzan toggle tersimpan di localStorage (default: Imsak & Terbit false, lainnya true)
  const [adzanStatus, setAdzanStatus] = useState(() => {
    try {
      const saved = localStorage.getItem("quran_adzan_status");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      imsak: false,
      subuh: true,
      terbit: false,
      dzuhur: true,
      ashar: true,
      maghrib: true,
      isya: true,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem("quran_adzan_status", JSON.stringify(adzanStatus));
    } catch {}
  }, [adzanStatus]);

  const toggleAdzan = (kunci) => {
    setAdzanStatus((prev) => ({ ...prev, [kunci]: !prev[kunci] }));
  };

  // refresh setiap detik
  useEffect(() => {
    const id = setInterval(() => setWaktuSekarang(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // ambil jadwal saat lokasi atau tanggal target berubah
  useEffect(() => {
    if (!lokasi) return;
    let batalkan = false;
    setLoading(true);
    setError("");
    apiGet("/api/jadwal-shalat", {
      lat: lokasi.lat,
      lon: lokasi.lon,
      tanggal: tanggalStr,
      tz,
    })
      .then((res) => {
        if (!batalkan) {
          setJadwal(res);
          setError("");
        }
      })
      .catch((e) => {
        if (!batalkan) {
          setError(e.message);
          setJadwal(null);
        }
      })
      .finally(() => {
        if (!batalkan) setLoading(false);
      });
    return () => {
      batalkan = true;
    };
  }, [lokasi, tanggalStr, tz]);

  // Tombol target geolocation
  const handleGeolocation = async () => {
    try {
      setLoading(true);
      const loc = await deteksiLokasi();
      setLokasi(loc);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Target date picker change
  const handleDateChange = (e) => {
    const val = e.target.value; // YYYY-MM-DD
    if (!val) return;
    try {
      const targetDate = new Date(val);
      const today = new Date();
      // Reset hours for accurate day diff
      targetDate.setHours(0,0,0,0);
      today.setHours(0,0,0,0);
      const diffTime = targetDate.getTime() - today.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      setOffsetHari(diffDays);
    } catch {}
  };

  // Hitung tanggal Masehi & Hijriah untuk selected date
  const selectedDateObj = (() => {
    const d = new Date();
    d.setDate(d.getDate() + offsetHari);
    return d;
  })();

  const masehiFormatted = formatMasehi(selectedDateObj);
  const hijriahFormatted = formatHijriah(selectedDateObj);

  // Tangani Imsak: pakai dari data sumber, jika tidak ada hitung = Subuh - 10 menit (turunan)
  let imsakVal = null;
  if (jadwal?.jadwal) {
    imsakVal = jadwal.jadwal.imsak;
    if (!imsakVal && jadwal.jadwal.subuh) {
      try {
        const [sh, sm] = jadwal.jadwal.subuh.split(":").map(Number);
        let totalM = sh * 60 + sm - 10;
        if (totalM < 0) totalM += 1440;
        const ih = Math.floor(totalM / 60);
        const im = totalM % 60;
        imsakVal = `${String(ih).padStart(2, "0")}:${String(im).padStart(2, "0")}`;
      } catch {
        imsakVal = "04:00";
      }
    }
  }

  const daftarShalat = [
    { nama: "Imsak", waktu: imsakVal, kunci: "imsak", ikon: <Clock size={20} /> },
    { nama: "Subuh", waktu: jadwal?.jadwal?.subuh, kunci: "subuh", ikon: <Sunrise size={20} /> },
    { nama: "Terbit", waktu: jadwal?.jadwal?.terbit, kunci: "terbit", ikon: <Sun size={20} /> },
    { nama: "Dzuhur", waktu: jadwal?.jadwal?.dzuhur, kunci: "dzuhur", ikon: <Sun size={20} /> },
    { nama: "Ashar", waktu: jadwal?.jadwal?.ashar, kunci: "ashar", ikon: <Cloud size={20} /> },
    { nama: "Maghrib", waktu: jadwal?.jadwal?.maghrib, kunci: "maghrib", ikon: <Sunset size={20} /> },
    { nama: "Isya", waktu: jadwal?.jadwal?.isya, kunci: "isya", ikon: <Moon size={20} /> },
  ];

  // hitung mundur ke shalat berikutnya
  let countdownInfo = null;
  let shalatBesarText = null;

  if (jadwal?.jadwal) {
    const urut = daftarShalat;

    if (offsetHari === 0) {
      let nowStr = "";
      try {
        nowStr = new Intl.DateTimeFormat("en-GB", {
          timeZone: tz,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(waktuSekarang);
      } catch {
        nowStr = "00:00:00";
      }
      const [j, m, s] = nowStr.split(":").map(Number);
      const totalDetik = j * 3600 + m * 60 + s;

      let berikutnya = null;
      for (const item of urut) {
        if (!item.waktu) continue;
        const [hh, mm] = item.waktu.split(":").map(Number);
        const detik = hh * 3600 + mm * 60;
        if (detik > totalDetik) {
          berikutnya = item;
          break;
        }
      }

      if (!berikutnya) {
        berikutnya = urut[1]; // Subuh besok
        const [hh, mm] = berikutnya.waktu.split(":").map(Number);
        const diff = hh * 3600 + mm * 60 - totalDetik + 86400;
        countdownInfo = {
          label: formatDurasiPendek(diff),
          sisa: formatDurasiPendek(diff),
          berikutnya,
        };
        shalatBesarText = `${berikutnya.nama} • ${berikutnya.waktu}`;
      } else {
        const [hh, mm] = berikutnya.waktu.split(":").map(Number);
        const diff = hh * 3600 + mm * 60 - totalDetik;
        countdownInfo = {
          label: formatDurasiPendek(diff),
          sisa: formatDurasiPendek(diff),
          berikutnya,
        };
        shalatBesarText = `${berikutnya.nama} • ${berikutnya.waktu}`;
      }
    } else {
      // Jika bukan hari ini, tampilkan shalat pertama (Subuh) hari itu
      const subuhItem = urut.find((u) => u.kunci === "subuh") || urut[1];
      shalatBesarText = `${subuhItem.nama} • ${subuhItem.waktu}`;
    }
  }

  return (
    <main className="wrap" style={{ maxWidth: "480px", margin: "0 auto", paddingBottom: "40px" }}>
      {/* A. Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            type="button"
            aria-label="Kembali"
            title="Kembali"
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate("/");
              }
            }}
            style={{
              width: 36,
              height: 36,
              display: "grid",
              placeItems: "center",
              background: "transparent",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              padding: 0,
            }}
          >
            <ChevronLeft size={24} strokeWidth={1.8} />
          </button>
          <h1 style={{ fontSize: "1.25rem", fontWeight: "700", margin: "0", textAlign: "left", color: "var(--text)" }}>
            Jadwal Shalat
          </h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {/* 1. Ikon Kalender */}
          <input
            type="date"
            ref={dateInputRef}
            style={{
              position: "absolute",
              opacity: 0,
              pointerEvents: "none",
              width: 0,
              height: 0,
            }}
            value={tanggalStr}
            onChange={handleDateChange}
          />
          <button
            type="button"
            aria-label="Pilih tanggal"
            title="Pilih tanggal"
            onClick={() => {
              if (dateInputRef.current) {
                if (typeof dateInputRef.current.showPicker === "function") {
                  dateInputRef.current.showPicker();
                } else {
                  dateInputRef.current.click();
                }
              }
            }}
            style={{
              width: 36,
              height: 36,
              display: "grid",
              placeItems: "center",
              background: "transparent",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              padding: 0,
            }}
          >
            <CalendarIcon size={22} strokeWidth={1.8} />
          </button>

          {/* 2. Ikon Crosshair / Lokasi perangkat */}
          <button
            type="button"
            aria-label="Gunakan lokasi perangkat"
            title="Gunakan lokasi perangkat"
            onClick={handleGeolocation}
            style={{
              width: 36,
              height: 36,
              display: "grid",
              placeItems: "center",
              background: "transparent",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              padding: 0,
            }}
          >
            <Crosshair size={22} strokeWidth={1.8} />
          </button>

          {/* 3. Ikon Pin lokasi */}
          <button
            type="button"
            aria-label="Ubah lokasi"
            title="Ubah lokasi"
            onClick={() => setOpenLokasi(true)}
            style={{
              width: 36,
              height: 36,
              display: "grid",
              placeItems: "center",
              background: "transparent",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              padding: 0,
            }}
          >
            <MapPin size={22} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {!lokasi ? (
        <div className="kartu-lokasi-hadir" style={{ textAlign: "center", padding: "32px 16px", background: "var(--surface)", borderRadius: "28px", border: "1px solid var(--border)" }}>
          <p style={{ color: "var(--text-muted)", marginBottom: "16px" }}>Lokasi belum diatur. Pilih lokasi agar jadwal shalat akurat.</p>
          <button className="audio-play-btn" onClick={() => setOpenLokasi(true)}>
            📍 Pilih Lokasi
          </button>
        </div>
      ) : (
        <>
          {loading && <p style={{ textAlign: "center", color: "var(--text-muted)" }}>Memuat jadwal...</p>}
          {error && <p className="err" style={{ textAlign: "center" }}>{error}</p>}

          {jadwal && jadwal.jadwal && (
            <>
              {/* B. Kartu utama (hero) */}
              <div
                style={{
                  background: "linear-gradient(135deg, #1FB8D3 0%, #0A8F9C 100%)",
                  borderRadius: "28px",
                  padding: "24px",
                  color: "#ffffff",
                  boxShadow: "0 10px 25px rgba(10, 143, 156, 0.25)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "20px",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", zIndex: 1, flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.9rem", fontWeight: "700" }}>
                    <MapPin size={15} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {lokasi.nama}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.85rem", opacity: 0.9 }}>
                    {masehiFormatted}
                  </div>
                  <div style={{ fontSize: "0.8rem", opacity: 0.8, marginBottom: "8px" }}>
                    {hijriahFormatted}
                  </div>
                  <div style={{ fontSize: "1.25rem", fontWeight: "800", letterSpacing: "-0.01em" }}>
                    {shalatBesarText || "Dzuhur • 11:30"}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", zIndex: 1, marginLeft: "16px", flexShrink: 0 }}>
                  <div
                    style={{
                      width: "100px",
                      height: "100px",
                      borderRadius: "50%",
                      background: "rgba(255, 255, 255, 0.2)",
                      display: "grid",
                      placeItems: "center",
                      marginBottom: "10px",
                      backdropFilter: "blur(4px)",
                    }}
                  >
                    <Hourglass size={44} color="#FFD700" strokeWidth={1.8} />
                  </div>
                  {offsetHari === 0 && countdownInfo && (
                    <div
                      style={{
                        background: "#ffffff",
                        color: "#0A8F9C",
                        fontWeight: "700",
                        fontSize: "0.8rem",
                        padding: "4px 12px",
                        borderRadius: "9999px",
                        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {countdownInfo.sisa}
                    </div>
                  )}
                </div>
              </div>

              {/* C. Kartu daftar waktu shalat */}
              <div
                style={{
                  background: "var(--surface)",
                  borderRadius: "28px",
                  boxShadow: "0 4px 20px rgba(0, 0, 0, 0.05)",
                  border: "1px solid var(--border)",
                  overflow: "hidden",
                }}
              >
                {daftarShalat.map((item, index, arr) => {
                  const isBerikutnya = offsetHari === 0 && countdownInfo?.berikutnya?.kunci === item.kunci;
                  const isActiveRow = isBerikutnya;

                  return (
                    <div
                      key={item.kunci}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        height: "76px",
                        padding: "0 20px",
                        background: isActiveRow ? "#E3F3F7" : "transparent",
                        borderBottom: index < arr.length - 1 ? "1px solid var(--border)" : "none",
                        transition: "background 150ms ease",
                      }}
                    >
                      {/* Kiri: Lingkaran ikon */}
                      <div style={{ display: "flex", alignItems: "center", gap: "16px", flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            width: "52px",
                            height: "52px",
                            borderRadius: "50%",
                            background: isActiveRow ? "#0A8F9C" : "#DDF1F1",
                            color: isActiveRow ? "#ffffff" : "#0A8F9C",
                            display: "grid",
                            placeItems: "center",
                            flexShrink: "0",
                          }}
                        >
                          {item.ikon}
                        </div>
                        <span
                          style={{
                            fontSize: "1.1rem",
                            fontWeight: isActiveRow ? "700" : "600",
                            color: isActiveRow ? "#0A8F9C" : "var(--text)",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.nama}
                        </span>
                      </div>

                      {/* Kanan: Jam & Speaker toggle */}
                      <div style={{ display: "flex", alignItems: "center", gap: "16px", flexShrink: 0 }}>
                        <span
                          style={{
                            fontSize: "1.2rem",
                            fontWeight: "700",
                            fontVariantNumeric: "tabular-nums",
                            color: isActiveRow ? "#0A8F9C" : "var(--text)",
                          }}
                        >
                          {item.waktu || "--:--"}
                        </span>
                        <button
                          onClick={() => toggleAdzan(item.kunci)}
                          aria-label={`Toggle adzan ${item.nama}`}
                          style={{
                            background: "transparent",
                            border: "none",
                            cursor: "pointer",
                            padding: "8px",
                            display: "grid",
                            placeItems: "center",
                            color: adzanStatus[item.kunci] ? "#0A8F9C" : "var(--text-muted)",
                            transition: "color 150ms ease",
                          }}
                        >
                          {adzanStatus[item.kunci] ? <Volume2 size={20} /> : <VolumeX size={20} />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {openLokasi && <ModalLokasi tutup={() => setOpenLokasi(false)} />}
    </main>
  );
}

