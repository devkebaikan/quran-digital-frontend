import { Link, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";

/*
  Konfigurasi toko.
  - kategori: field gambar opsional kosong. Kalau diisi, card otomatis
    menampilkan foto + overlay gradient (class: toko-card-item --berfoto).
  - brand: tombol BELUM dinavigasikan. TODO: sambungkan handler navigasi
    (mis. /toko/brand/:slug) kemudian.
*/
const KATEGORI = [
  {
    slug: "mukena",
    nama: "Mukena",
    warna: "sage",
    gambar: "",
    brand: [],
  },
  {
    slug: "jilbab",
    nama: "Jilbab",
    warna: "sage",
    gambar: "",
    brand: [],
  },
  {
    slug: "sajadah",
    nama: "Sajadah",
    warna: "sage",
    gambar: "",
    brand: [],
  },
  {
    slug: "baju-muslim-pria",
    nama: "Baju Muslim Pria",
    warna: "sage",
    gambar: "",
    brand: ["Cutoff", "Baihaqi", "Broodis", "Muslimadani"],
  },
  {
    slug: "baju-muslim-wanita",
    nama: "Baju Muslim Wanita",
    warna: "sage",
    gambar: "",
    brand: [],
  },
  {
    slug: "peci-dan-sarung",
    nama: "Peci dan Sarung",
    warna: "sage",
    gambar: "",
    brand: [],
  },
  {
    slug: "bibit",
    nama: "Bibit",
    warna: "lumut",
    gambar: "",
    brand: [],
    pesanKosong: "Produk bibit segera hadir.",
  },
  {
    slug: "pupuk",
    nama: "Pupuk",
    warna: "cokelat",
    gambar: "",
    brand: [],
    pesanKosong: "Produk pupuk segera hadir.",
  },
];

export default function Toko() {
  const { kategori } = useParams();

  if (!kategori) {
    return (
      <main className="toko-container">
        <div className="toko-header">
          <Link to="/" className="toko-back-btn" aria-label="Kembali" title="Kembali">
            <ChevronLeft size={24} strokeWidth={2} />
          </Link>
          <h1 className="toko-title">Temani Ibadahmu</h1>
        </div>
        <div className="toko-grid-kategori">
          {KATEGORI.map((k) => (
            <Link
              to={`/toko/${k.slug}`}
              className={`toko-card-item palet-${k.warna}`}
              key={k.slug}
            >
              {k.gambar ? (
                <>
                  <img
                    src={k.gambar}
                    alt={k.nama}
                    loading="lazy"
                    className="toko-card-foto"
                  />
                  <div className="toko-gradient-overlay" />
                  <div className="toko-card-label">{k.nama}</div>
                </>
              ) : (
                <div className="toko-card-nama">{k.nama}</div>
              )}
            </Link>
          ))}
        </div>
      </main>
    );
  }

  const kategoriAktif = KATEGORI.find((k) => k.slug === kategori);

  return (
    <main className="toko-container">
      <div className="toko-header">
        <Link to="/toko" className="toko-back-btn" aria-label="Kembali" title="Kembali">
          <ChevronLeft size={24} strokeWidth={2} />
        </Link>
        <h1 className="toko-title">{kategoriAktif ? kategoriAktif.nama : "Kategori tidak ditemukan"}</h1>
      </div>

      {!kategoriAktif ? (
        <div className="toko-kosong-pesan">
          <p>Kategori tidak ditemukan.</p>
          <Link to="/toko" className="toko-kembali-btn">Kembali ke /toko</Link>
        </div>
      ) : kategoriAktif.brand.length > 0 ? (
        <div className="toko-grid-brand">
          {kategoriAktif.brand.map((namaBrand) => (
            <div className="toko-card-brand" key={namaBrand}>
              <div className={`toko-brand-gambar palet-${kategoriAktif.warna}`} />
              <button
                type="button"
                className="toko-brand-tombol"
                onClick={() => {
                  // TODO: sambungkan ke halaman/brand detail
                }}
              >
                {namaBrand}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="toko-kosong-pesan">
          <p>{kategoriAktif.pesanKosong ?? "Brand untuk kategori ini segera hadir."}</p>
          <Link to="/toko" className="toko-kembali-btn">Kembali ke /toko</Link>
        </div>
      )}
    </main>
  );
}
