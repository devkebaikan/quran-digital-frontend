import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ChevronLeft,
  LoaderCircle,
  LocateFixed,
  MapPin,
  RotateCw,
} from "lucide-react";
import { useAplikasi } from "../contexts/Aplikasi";
import { deteksiLokasi } from "../utils/lokasi";
import KompasKiblat from "../components/KompasKiblat";
import ModalLokasi from "../components/ModalLokasi";
import "./Kiblat.css";

// Koordinat Ka'bah
const KAABAH = { lat: 21.4225, lon: 39.8262 };
const FILTER = 0.18;

// hitung arah kiblat (bearing dari titik ke Ka'bah) menggunakan rumus great-circle
export function hitungKiblat(lat, lon) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const deg = (radVal) => (radVal * 180) / Math.PI;

  const phi1 = rad(lat);
  const phi2 = rad(KAABAH.lat);
  const deltaLambda = rad(KAABAH.lon - lon);

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
  const bearing = deg(Math.atan2(y, x));

  return (bearing + 360) % 360; // 0-359.99
}

// selisih terpendek dua sudut, hasil -180..180
function selisihSudut(dari, ke) {
  return ((ke - dari + 540) % 360) - 180;
}

function bacaSudutLayar() {
  if (typeof screen !== "undefined" && screen.orientation?.angle !== undefined) {
    return screen.orientation.angle;
  }
  return typeof window !== "undefined" && window.orientation ? window.orientation : 0;
}

export default function Kiblat() {
  const { lokasi, setLokasi } = useAplikasi();
  const [openLokasi, setOpenLokasi] = useState(false);
  const [sensorStatus, setSensorStatus] = useState("siap");
  const [heading, setHeading] = useState(null);
  const [sudutLayar, setSudutLayar] = useState(bacaSudutLayar);
  const [sedangKalibrasi, setSedangKalibrasi] = useState(false);
  const [lokasiLoading, setLokasiLoading] = useState(false);
  const [lokasiError, setLokasiError] = useState("");

  const headingRef = useRef(null);
  const diterimaRef = useRef(false);
  const absolutRef = useRef(false);
  const sensorRef = useRef(null);
  const kalibrasiTimerRef = useRef(null);
  const sudahGetarRef = useRef(false);

  const arahKiblat = useMemo(
    () => (lokasi ? hitungKiblat(lokasi.lat, lokasi.lon) : null),
    [lokasi]
  );
  const jarak = useMemo(() => (lokasi ? lokalJarak(lokasi) : null), [lokasi]);

  const bersihkanSensor = useCallback(() => {
    const s = sensorRef.current;
    if (!s) return;
    if (s.abs) window.removeEventListener("deviceorientationabsolute", s.abs, true);
    if (s.rel) window.removeEventListener("deviceorientation", s.rel, true);
    clearTimeout(s.pengganti);
    clearTimeout(s.pengecekan);
    sensorRef.current = null;
  }, []);

  // terima pembacaan sensor: utamakan webkitCompassHeading (iOS), else alpha Android.
  const terimaOrientasi = useCallback((e) => {
    let mentah = null;
    if (typeof e.webkitCompassHeading === "number") {
      mentah = e.webkitCompassHeading;
    } else if (typeof e.alpha === "number") {
      // alpha bertambah berlawanan arah jarum jam, heading kompas searah jarum jam
      mentah = (360 - e.alpha + 360) % 360;
    }
    if (!Number.isFinite(mentah)) return;

    diterimaRef.current = true;
    const saatIni = headingRef.current ?? mentah;
    // low-pass filter lewat jalur terpendek: 359 -> 0 tidak muter balik penuh
    const halus = (saatIni + selisihSudut(saatIni, mentah) * FILTER + 360) % 360;
    headingRef.current = halus;
    setHeading(halus);
  }, []);

  const aktifkanSensor = useCallback(async () => {
    if (typeof DeviceOrientationEvent?.requestPermission === "function") {
      try {
        const izin = await DeviceOrientationEvent.requestPermission();
        if (izin !== "granted") {
          setSensorStatus("ditolak");
          return;
        }
      } catch {
        setSensorStatus("ditolak");
        return;
      }
    }
    if (!("DeviceOrientationEvent" in window)) {
      setSensorStatus("tidak ada");
      return;
    }

    bersihkanSensor();
    headingRef.current = null;
    diterimaRef.current = false;
    absolutRef.current = false;
    setHeading(null);

    const abs = (e) => {
      // Beberapa browser mengirim event absolut tanpa data; jangan menutup fallback.
      if (typeof e.alpha !== "number" && typeof e.webkitCompassHeading !== "number") return;
      absolutRef.current = true;
      terimaOrientasi(e);
    };
    const rel = (e) => {
      if (absolutRef.current) return;
      terimaOrientasi(e);
    };

    window.addEventListener("deviceorientationabsolute", abs, true);
    // Pasang fallback tetap, meski event absolut pernah muncul tanpa data.
    const pengganti = setTimeout(() => {
      window.addEventListener("deviceorientation", rel, true);
    }, 700);
    const pengecekan = setTimeout(() => {
      if (!diterimaRef.current) setSensorStatus("tidak ada");
    }, 2500);

    sensorRef.current = { abs, rel, pengganti, pengecekan };
    setSensorStatus("aktif");
  }, [bersihkanSensor, terimaOrientasi]);

  const jalankanKalibrasi = () => {
    headingRef.current = null;
    setHeading(null);
    setSedangKalibrasi(true);
    clearTimeout(kalibrasiTimerRef.current);
    kalibrasiTimerRef.current = setTimeout(() => setSedangKalibrasi(false), 3000);
  };

  const deteksiUlang = async () => {
    setLokasiLoading(true);
    setLokasiError("");
    try {
      setLokasi(await deteksiLokasi());
    } catch (err) {
      setLokasiError(err.message);
    } finally {
      setLokasiLoading(false);
    }
  };

  useEffect(() => {
    const perbarui = () => setSudutLayar(bacaSudutLayar());
    window.addEventListener("orientationchange", perbarui);
    screen.orientation?.addEventListener?.("change", perbarui);
    return () => {
      window.removeEventListener("orientationchange", perbarui);
      screen.orientation?.removeEventListener?.("change", perbarui);
      bersihkanSensor();
      clearTimeout(kalibrasiTimerRef.current);
    };
  }, [bersihkanSensor]);

  const sensorAktif = sensorStatus === "aktif";
  // heading sensor + rotasi layar = arah hadap sisi atas layar
  const headingLayar =
    sensorAktif && heading !== null ? (heading + sudutLayar + 360) % 360 : null;
  const selisih = arahKiblat !== null && headingLayar !== null
    ? selisihSudut(headingLayar, arahKiblat)
    : null;
  const sesuai = selisih !== null && Math.abs(selisih) <= 3;

  const instruksi =
    selisih === null
      ? "Mencari arah sensor…"
      : sesuai
        ? "Anda sudah menghadap kiblat"
        : selisih > 0
          ? `Putar ke Kanan ${Math.round(selisih)}°`
          : `Putar ke Kiri ${Math.round(-selisih)}°`;

  useEffect(() => {
    if (sesuai && !sudahGetarRef.current) {
      navigator.vibrate?.(80);
    }
    sudahGetarRef.current = sesuai;
  }, [sesuai]);

  let statusSensor = "Sensor tidak tersedia / belum diaktifkan";
  if (sensorStatus === "ditolak") statusSensor = "Izin sensor ditolak";

  return (
    <main className="wrap kb-halaman">
      <header className="kb-header">
        <Link to="/" className="back-icon-btn" aria-label="Kembali" title="Kembali">
          <ChevronLeft size={24} strokeWidth={1.8} />
        </Link>
        <h1 className="surat-header-title">Arah Kiblat</h1>
        <button
          type="button"
          className="kb-gps"
          onClick={deteksiUlang}
          disabled={lokasiLoading}
          aria-label="Deteksi ulang lokasi"
          title="Deteksi ulang lokasi"
        >
          {lokasiLoading ? (
            <LoaderCircle size={20} className="kb-berputar" aria-hidden="true" />
          ) : (
            <LocateFixed size={20} strokeWidth={1.9} aria-hidden="true" />
          )}
        </button>
      </header>

      {lokasiError ? (
        <p className="kb-error" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          {lokasiError}
        </p>
      ) : null}

      {!lokasi ? (
        <section className="kb-kosong">
          <p>Lokasi belum diatur. Pilih lokasi untuk menghitung arah kiblat.</p>
          <button type="button" className="kb-tombol-utama" onClick={deteksiUlang}>
            <LocateFixed size={16} aria-hidden="true" />
            Deteksi lokasi
          </button>
          <button type="button" className="kb-tautan" onClick={() => setOpenLokasi(true)}>
            Pilih lokasi manual
          </button>
        </section>
      ) : (
        <>
          <div className="kb-kompas-wadah">
            <KompasKiblat
              arahKiblat={arahKiblat}
              rotasi={headingLayar ?? 0}
              sensorAktif={sensorAktif}
              sesuai={sesuai}
            />
          </div>

          <div className="kb-sudut">
            <div className="kb-sudut-angka">
              {Math.round(arahKiblat)}<span>°</span>
            </div>
            <div className="kb-sudut-label">SUDUT KIBLAT</div>
          </div>

          {sensorAktif ? (
            <p className={`kb-instruksi${sesuai ? " sesuai" : ""}`} aria-live="polite">
              {instruksi}
            </p>
          ) : (
            <p className="kb-status-sensor">{statusSensor}</p>
          )}

          {sedangKalibrasi ? (
            <p className="kb-petunjuk-kalibrasi" role="status">
              Gerakkan HP membentuk angka 8
            </p>
          ) : null}

          {sensorStatus === "ditolak" ? (
            <p className="kb-error" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              Izin sensor ditolak. Aktifkan kembali izin gerak dan orientasi di browser.
            </p>
          ) : null}

          <button
            type="button"
            className="kb-tombol-kalibrasi"
            onClick={sensorAktif ? jalankanKalibrasi : aktifkanSensor}
            disabled={lokasiLoading}
          >
            <RotateCw size={16} strokeWidth={1.9} aria-hidden="true" />
            {sensorAktif ? "Kalibrasi Sensor" : "Aktifkan Sensor Kompas"}
          </button>

          <section className="kb-info" aria-label="Lokasi saat ini">
            <div className="kb-info-nama">
              <MapPin size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>
                {lokasi.nama}
                {lokasi.provinsi ? ` · ${lokasi.provinsi}` : ""}
              </span>
            </div>
            <p className="kb-info-detail">
              {lokasi.lat.toFixed(4)}, {lokasi.lon.toFixed(4)}
            </p>
            <p className="kb-info-jarak">{jarak.toLocaleString("id-ID")} km dari Ka'bah</p>
            <button type="button" className="kb-tautan" onClick={() => setOpenLokasi(true)}>
              Ubah lokasi
            </button>
          </section>
        </>
      )}

      {openLokasi && <ModalLokasi tutup={() => setOpenLokasi(false)} />}
    </main>
  );
}

function lokalJarak(lokasi) {
  // Jarak haversine dalam km
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(KAABAH.lat - lokasi.lat);
  const dLon = rad(KAABAH.lon - lokasi.lon);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lokasi.lat)) *
      Math.cos(rad(KAABAH.lat)) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}
