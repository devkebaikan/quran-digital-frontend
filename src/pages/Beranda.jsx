import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Timer,
  Bookmark,
  BookOpen,
  Clock,
  Compass,
  Settings,
  ShoppingBag,
  HeartHandshake,
  MapPin,
  MoreHorizontal,
  LayoutDashboard,
} from "lucide-react";
import ModalLokasi from "../components/ModalLokasi";
import HeroBanner from "../components/HeroBanner";
import { useAplikasi } from "../contexts/Aplikasi";
import { formatMasehi, formatHijriah } from "../utils/hijri";
import { apiGet } from "../utils/api";

const URL_DASHBOARD_SANTRI =
  import.meta.env.VITE_DASHBOARD_SANTRI_URL || "http://localhost:5173/dashboard-santri";

export default function Beranda() {
  const { lokasi, terakhirBaca } = useAplikasi();
  const [bukaLokasi, setBukaLokasi] = useState(false);
  const [tanggal, setTanggal] = useState(() => new Date());
  const [jadwal, setJadwal] = useState(null);
  const [waktuSekarang, setWaktuSekarang] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => {
      setTanggal(new Date());
      setWaktuSekarang(new Date());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const sapaan = "Assalamu'alaikum";

  const linkTerakhirBaca =
    terakhirBaca && terakhirBaca.surahId ? `/quran/${terakhirBaca.surahId}` : "/quran";

  const namaKota = lokasi ? lokasi.nama : "Pilih Lokasi";
  const tz = lokasi?.zonaWaktu || "Asia/Jakarta";

  const tanggalStr = (() => {
    try {
      const f = new Intl.DateTimeFormat("en-CA", {
        timeZone: tz,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      return f.format(tanggal);
    } catch {
      return tanggal.toISOString().split("T")[0];
    }
  })();

  useEffect(() => {
    if (!lokasi) return;
    let batalkan = false;
    apiGet("/api/jadwal-shalat", {
      lat: lokasi.lat,
      lon: lokasi.lon,
      tanggal: tanggalStr,
      tz,
    })
      .then((res) => {
        if (!batalkan) setJadwal(res);
      })
      .catch(() => {
        if (!batalkan) setJadwal(null);
      });
    return () => {
      batalkan = true;
    };
  }, [lokasi, tanggalStr, tz]);

  let namaShalatBerikutnya = "Zuhur";
  let jamShalatBerikutnya = "11:27";
  let countdownTeks = "27 mnt lagi";

  if (jadwal?.jadwal) {
    const urut = [
      { kunci: "subuh", nama: "Subuh", waktu: jadwal.jadwal.subuh },
      { kunci: "terbit", nama: "Terbit", waktu: jadwal.jadwal.terbit },
      { kunci: "dzuhur", nama: "Zuhur", waktu: jadwal.jadwal.dzuhur },
      { kunci: "ashar", nama: "Ashar", waktu: jadwal.jadwal.ashar },
      { kunci: "maghrib", nama: "Maghrib", waktu: jadwal.jadwal.maghrib },
      { kunci: "isya", nama: "Isya", waktu: jadwal.jadwal.isya },
    ];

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
      berikutnya = urut[0];
    }

    if (berikutnya && berikutnya.waktu) {
      namaShalatBerikutnya = berikutnya.nama;
      jamShalatBerikutnya = berikutnya.waktu;
      const [hh, mm] = berikutnya.waktu.split(":").map(Number);
      let diff = hh * 3600 + mm * 60 - totalDetik;
      if (diff < 0) diff += 86400;
      const mnt = Math.floor(diff / 60);
      const jam = Math.floor(mnt / 60);
      const sisaMnt = mnt % 60;
      if (jam > 0) {
        countdownTeks = `${jam} jam ${sisaMnt} mnt lagi`;
      } else {
        countdownTeks = `${mnt} mnt lagi`;
      }
    }
  }

  return (
    <main className="beranda">
      <div className="beranda-wrapper-semua">
        <header className="beranda-header">
          <div className="sapaan">
            <h1>{sapaan}</h1>
            <p>Semoga harimu penuh berkah</p>
          </div>
          <Link to="/pengaturan" className="btn-titik-tiga-mobile" aria-label="Pengaturan">
            <MoreHorizontal size={22} />
          </Link>
        </header>

        <div className="kartu-kartu">
          <section className="kartu-tanggal mobile-card-info">
            <div className="card-info-atas">
              <div className="tanggal-masehi">
                <strong>{formatMasehi(tanggal)}</strong>
                <div className="tanggal-hijriah">{formatHijriah(tanggal)}</div>
              </div>
              <div className="shalat-berikutnya-info">
                <span className="shalat-nama">{namaShalatBerikutnya}</span>
                <strong className="shalat-jam">{jamShalatBerikutnya}</strong>
              </div>
            </div>
            <div className="garis-pemisah" />
            <div className="card-info-bawah">
              <button className="baris-lokasi" onClick={() => setBukaLokasi(true)}>
                <div className="lokasi-kiri">
                  <MapPin size={16} aria-hidden="true" className="lokasi-ikon" />
                  <span className="nama-lokasi">{namaKota}</span>
                </div>
              </button>
              <div className="badge-pil-countdown">
                {countdownTeks}
              </div>
            </div>
          </section>

          <HeroBanner />

          <div className="mobile-baris-kecil-grid">
            <Link to={linkTerakhirBaca} className="mobile-baris-kecil">
              <div className="mobile-kecil-ikon"><Bookmark size={18} /></div>
              <span className="mobile-kecil-teks">Terakhir Baca</span>
            </Link>
            <a href={URL_DASHBOARD_SANTRI} className="mobile-baris-kecil">
              <div className="mobile-kecil-ikon"><LayoutDashboard size={18} /></div>
              <span className="mobile-kecil-teks">Aktivitasku</span>
            </a>
          </div>

          <div className="mobile-baris-besar-grid">
            <Link to="/quran" className="mobile-baris-besar kartu-alquran palet-tua">
              <div className="mobile-besar-ikon"><BookOpen size={24} /></div>
              <strong>Al-Qur'an</strong>
            </Link>
            <Link to="/jadwal-shalat" className="mobile-baris-besar kartu-jadwal-shalat palet-tua">
              <div className="mobile-besar-ikon"><Clock size={24} /></div>
              <strong>Jadwal Shalat</strong>
            </Link>
          </div>

          <div className="mobile-sisa-menu-grid">
            {/* Kolom kiri: Kiblat tinggi */}
            <Link to="/kiblat" className="kartu-menu kartu-kiblat kartu-menu-kiblat-tall palet-lumut">
              <div className="kartu-ikon"><Compass size={22} /></div>
              <div className="kartu-isi">
                <strong>Kiblat</strong>
                <small>Arah kiblat</small>
              </div>
            </Link>

            {/* Kolom kanan atas: Doa-doa (pill) */}
            <Link to="/doa" className="kartu-menu kartu-jadwal-shalat kartu-pill">
              <div className="kartu-ikon"><BookOpen size={20} /></div>
              <div className="kartu-isi">
                <strong>Doa-doa</strong>
              </div>
            </Link>

            {/* Kolom kanan bawah: Pengaturan (pill) */}
            <Link to="/pengaturan" className="kartu-menu kartu-pengaturan kartu-pill">
              <div className="kartu-ikon"><Settings size={20} /></div>
              <div className="kartu-isi">
                <strong>Pengaturan</strong>
              </div>
            </Link>

            {/* Baris kedua: Bersedekah & Toko */}
            <a
              href="https://alfilaha.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="kartu-menu kartu-bersedekah palet-oranye"
            >
              <div className="kartu-ikon"><HeartHandshake size={22} /></div>
              <div className="kartu-isi">
                <strong>Bersedekah</strong>
                <small>Salurkan kebaikan</small>
              </div>
            </a>
            <Link to="/toko" className="kartu-menu kartu-toko palet-cokelat">
              <div className="kartu-ikon"><ShoppingBag size={22} /></div>
              <div className="kartu-isi">
                <strong>Toko Tani</strong>
                <small>Bibit & Pupuk</small>
              </div>
            </Link>

            {/* Baris ketiga: Digital Tasbih (lebar penuh) */}
            <Link to="/tasbih" className="kartu-menu kartu-tasbih kartu-menu-lebar">
              <div className="kartu-ikon"><Timer size={22} /></div>
              <div className="kartu-isi">
                <strong>Digital Tasbih</strong>
                <small>Hitung dzikir harianmu</small>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {bukaLokasi && <ModalLokasi tutup={() => setBukaLokasi(false)} />}
    </main>
  );
}
