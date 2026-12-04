import { useState } from "react";
import { cariLokasi, deteksiLokasi } from "../utils/lokasi";
import { useAplikasi } from "../contexts/Aplikasi";

export default function ModalLokasi({ tutup }) {
  const { setLokasi } = useAplikasi();
  const [q, setQ] = useState("");
  const [hasil, setHasil] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCari = async (e) => {
    e.preventDefault();
    if (!q || q.trim().length < 2) return;
    setLoading(true);
    setError("");
    try {
      const res = await cariLokasi(q.trim());
      setHasil(res || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtomatis = async () => {
    setLoading(true);
    setError("");
    try {
      const loc = await deteksiLokasi();
      setLokasi(loc);
      tutup();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={tutup}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3>Pilih Lokasi</h3>
        <p className="modal-sub">Untuk jadwal shalat dan arah kiblat yang akurat</p>
        <button className="btn-otomatis" onClick={handleOtomatis} disabled={loading}>
          📍 Deteksi Lokasi Otomatis
        </button>
        <div className="divider-teks">atau cari manual</div>
        <form onSubmit={handleCari} className="form-cari-lokasi">
          <input
            type="text"
            placeholder="Ketik nama kota (mis: Medan, Jakarta)..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button type="submit" disabled={loading}>Cari</button>
        </form>
        {error && <p className="err">{error}</p>}
        {loading && <p>Memuat...</p>}
        <div className="list-hasil-lokasi">
          {hasil.map((h, i) => (
            <button
              key={i}
              className="item-lokasi"
              onClick={() => {
                setLokasi({
                  nama: h.name,
                  provinsi: h.province,
                  lat: h.lat,
                  lon: h.lon,
                  zonaWaktu: h.timezone || "Asia/Jakarta",
                  sumber: "manual",
                });
                tutup();
              }}
            >
              <strong>{h.name}</strong>
              <small>{h.displayName || h.province}</small>
            </button>
          ))}
        </div>
        <button className="btn-tutup-modal" onClick={tutup}>Tutup</button>
      </div>
    </div>
  );
}
