import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="wrap" style={{ textAlign: "center", padding: "48px 16px" }}>
      <h1 style={{ fontSize: "3rem" }}>404</h1>
      <p>Halaman yang kamu cari tidak ditemukan.</p>
      <Link to="/" className="back">← Kembali ke Beranda</Link>
    </main>
  );
}
