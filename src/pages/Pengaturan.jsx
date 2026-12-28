import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ChevronLeft,
  Download,
  LoaderCircle,
  MapPin,
  Palette,
  RotateCcw,
  Settings2,
  Share2,
  Trash2,
  Volume2,
} from "lucide-react";
import { useAplikasi } from "../contexts/Aplikasi";
import { hapusDataPengguna } from "../hooks/gunakanPengguna";
import { useInstallPrompt } from "../hooks/useInstallPrompt";
import cacheData from "../dataCache";
import { QARI_DEFAULT_ID } from "../data/enabledQari";
import ModalLokasi from "../components/ModalLokasi";

function BagianPengaturan({ ikon: Ikon, judul, deskripsi, children, className = "" }) {
  return (
    <section className={`peng-kartu ${className}`.trim()}>
      <div className="peng-kartu-kepala">
        <span className="peng-kartu-ikon">
          <Ikon size={20} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div>
          <h2 className="peng-kartu-judul">{judul}</h2>
          <p className="peng-kartu-deskripsi">{deskripsi}</p>
        </div>
      </div>
      <div className="peng-kartu-isi">{children}</div>
    </section>
  );
}

function BarisPengaturan({ judul, petunjuk, children }) {
  return (
    <div className="peng-baris">
      <div className="peng-baris-teks">
        <span className="peng-baris-judul">{judul}</span>
        {petunjuk ? <span className="peng-baris-petunjuk">{petunjuk}</span> : null}
      </div>
      <div className="peng-baris-kontrol">{children}</div>
    </div>
  );
}

function PilihanBersegment({ nilai, opsi, onChange, label }) {
  return (
    <div className="peng-segment" role="group" aria-label={label}>
      {opsi.map((o) => {
        const aktif = nilai === o.nilai;
        const Ikon = o.ikon;
        return (
          <button
            key={String(o.nilai)}
            type="button"
            className={`peng-segment-item${aktif ? " aktif" : ""}`}
            aria-pressed={aktif}
            onClick={() => onChange(o.nilai)}
          >
            {Ikon ? <Ikon size={16} strokeWidth={1.9} aria-hidden="true" /> : null}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function Pengaturan() {
  const { pengaturan, setPengaturan, setLokasi, setTerakhirBaca, setTersimpan, lokasi } =
    useAplikasi();

  const [bukaModalLokasi, setBukaModalLokasi] = useState(false);
  const { bisaPasang, sudahTerpasang, isIOS, pasang } = useInstallPrompt();
  const [statusPasang, setStatusPasang] = useState("");

  const [ukuranArab, setUkuranArab] = useState(pengaturan.ukuranArab || "normal");
  const [gayaArab, setGayaArab] = useState(pengaturan.gayaArab || "lpmq");
  const [tampilkanTerjemahan, setTampilTerjemahan] = useState(
    pengaturan.tampilkanTerjemahan !== false
  );
  const [qariDefault, setQariDefault] = useState(pengaturan.qariDefault || "");
  const [pengulanganDefault, setPengulanganDefault] = useState(
    pengaturan.pengulanganDefault ?? 1
  );
  const [reciters, setReciters] = useState([]);
  const [loadingReciters, setLoadingReciters] = useState(false);
  const [errorReciters, setErrorReciters] = useState(false);
  const [muatUlangQari, setMuatUlangQari] = useState(0);

  // muat daftar qari (bisa diulang lewat tombol "Coba lagi")
  useEffect(() => {
    let batalkan = false;
    setLoadingReciters(true);
    setErrorReciters(false);
    cacheData
      .qari()
      .then(({ data }) => {
        if (batalkan) return;
        const daftar = data || [];
        setReciters(daftar);
        // Setting lama yang menunjuk qari nonaktif dikembalikan ke qari default.
        const idDefault = daftar.some((r) => Number(r.id) === Number(QARI_DEFAULT_ID))
          ? QARI_DEFAULT_ID
          : daftar[0]?.id;
        if (
          daftar.length &&
          (String(qariDefault || "") === "" ||
            !daftar.some((r) => String(r.id) === String(qariDefault)))
        ) {
          setQariDefault(String(idDefault));
          setPengaturan({ qariDefault: idDefault });
        }
      })
      .catch(() => {
        if (!batalkan) setErrorReciters(true);
      })
      .finally(() => {
        if (!batalkan) setLoadingReciters(false);
      });
    return () => {
      batalkan = true;
    };
  }, [muatUlangQari, qariDefault, setPengaturan]);

  // apply CSS var untuk ukuran Arab
  useEffect(() => {
    const root = document.documentElement;
    if (ukuranArab === "kecil") {
      root.style.setProperty("--arab-font-size", "1.5rem");
    } else if (ukuranArab === "besar") {
      root.style.setProperty("--arab-font-size", "2.8rem");
    } else {
      root.style.removeProperty("--arab-font-size");
    }
  }, [ukuranArab]);

  const resetPengaturan = () => {
    setUkuranArab("normal");
    setTampilTerjemahan(true);
    setQariDefault("");
    setPengulanganDefault(1);
    setPengaturan({
      ukuranArab: "normal",
      tampilkanTerjemahan: true,
      qariDefault: null,
      pengulanganDefault: null,
    });
    setLokasi(null);
    setTerakhirBaca(null);
    setTersimpan([]);
    hapusDataPengguna();
    localStorage.removeItem("quran_tasbih");
    localStorage.removeItem("quran:bookmarks:v1");
    localStorage.removeItem("quran:notes:v1");
  };

  const ubahUkuranArab = (u) => {
    setUkuranArab(u);
    setPengaturan({ ukuranArab: u });
  };

  const ubahGayaArab = (g) => {
    setGayaArab(g);
    setPengaturan({ gayaArab: g });
  };

  const ubahTampilTerjemahan = (val) => {
    setTampilTerjemahan(val);
    setPengaturan({ tampilkanTerjemahan: val });
  };

  const ubahQariDefault = (val) => {
    setQariDefault(val);
    setPengaturan({ qariDefault: val || null });
  };

  const ubahPengulanganDefault = (n) => {
    setPengulanganDefault(n);
    setPengaturan({ pengulanganDefault: n ?? null });
  };

  const pasangAplikasi = async () => {
    setStatusPasang("meminta");
    try {
      const hasil = await pasang();
      setStatusPasang(
        hasil === "accepted"
          ? "diterima"
          : hasil === "tidak-tersedia"
            ? "tidak-tersedia"
            : "ditolak"
      );
    } catch {
      setStatusPasang("gagal");
    }
  };

  return (
    <main className="wrap peng-halaman">
      <div className="surat-header">
        <Link to="/" className="back-icon-btn" aria-label="Kembali" title="Kembali">
          <ChevronLeft size={24} strokeWidth={1.8} />
        </Link>
        <h1 className="surat-header-title">Pengaturan</h1>
        <div className="surat-header-spacer" />
      </div>

      <header className="peng-intro">
        <span className="peng-intro-ikon">
          <Settings2 size={22} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div>
          <h2 className="peng-intro-judul">Sesuaikan pengalaman membaca</h2>
          <p className="peng-intro-teks">
            Preferensi disimpan di perangkat ini dan langsung diterapkan.
          </p>
        </div>
      </header>

      <div className="peng-grid">
        <BagianPengaturan
          ikon={Palette}
          judul="Tampilan"
          deskripsi="Tema dan gaya teks Al-Qur'an."
        >
          <BarisPengaturan judul="Ukuran teks Arab" petunjuk="Ukuran huruf saat membaca ayat.">
            <PilihanBersegment
              label="Ukuran teks Arab"
              nilai={ukuranArab}
              onChange={ubahUkuranArab}
              opsi={[
                { nilai: "kecil", label: "Kecil" },
                { nilai: "normal", label: "Normal" },
                { nilai: "besar", label: "Besar" },
              ]}
            />
          </BarisPengaturan>

          <BarisPengaturan judul="Gaya teks Arab" petunjuk="Jenis font yang dipakai pada ayat.">
            <PilihanBersegment
              label="Gaya teks Arab"
              nilai={gayaArab}
              onChange={ubahGayaArab}
              opsi={[
                { nilai: "utsmani", label: "Utsmani" },
                { nilai: "lpmq", label: "LPMQ" },
              ]}
            />
          </BarisPengaturan>

          <div className="peng-baris peng-baris-sakelar">
            <div className="peng-baris-teks">
              <span className="peng-baris-judul">Terjemahan ayat</span>
              <span className="peng-baris-petunjuk">
                Tampilkan arti di bawah setiap ayat.
              </span>
            </div>
            <button
              type="button"
              className={`peng-sakelar${tampilkanTerjemahan ? " aktif" : ""}`}
              role="switch"
              aria-checked={tampilkanTerjemahan}
              aria-label="Tampilkan terjemahan ayat"
              onClick={() => ubahTampilTerjemahan(!tampilkanTerjemahan)}
            >
              <span className="peng-sakelar-tombol" />
            </button>
          </div>
        </BagianPengaturan>

        <BagianPengaturan
          ikon={Volume2}
          judul="Audio & Bacaan"
          deskripsi="Atur qari dan pengulangan default."
        >
          <div className="peng-baris peng-baris-field">
            <label className="peng-baris-teks" htmlFor="peng-qari">
              <span className="peng-baris-judul">Qari utama</span>
              <span className="peng-baris-petunjuk">
                Dipilih otomatis saat membuka surat.
              </span>
            </label>
            <div className="peng-baris-kontrol">
              <select
                id="peng-qari"
                className="peng-select"
                value={qariDefault}
                onChange={(e) => ubahQariDefault(e.target.value || "")}
                disabled={loadingReciters || errorReciters || reciters.length === 0}
              >
                <option value="">
                  {loadingReciters ? "Memuat qari…" : "Pilih qari"}
                </option>
                {reciters.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                    {r.style?.name ? ` — ${r.style.name}` : ""}
                  </option>
                ))}
              </select>
              {loadingReciters ? (
                <p className="peng-bantu">
                  <LoaderCircle size={14} className="peng-berputar" aria-hidden="true" />
                  Memuat daftar qari…
                </p>
              ) : null}
              {errorReciters ? (
                <div className="peng-error" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>Gagal memuat daftar qari.</span>
                  <button type="button" onClick={() => setMuatUlangQari((n) => n + 1)}>
                    Coba lagi
                  </button>
                </div>
              ) : null}
              {!loadingReciters && !errorReciters && reciters.length === 0 ? (
                <p className="peng-bantu">Belum ada qari yang tersedia.</p>
              ) : null}
            </div>
          </div>

          <BarisPengaturan
            judul="Pengulangan ayat"
            petunjuk="Jumlah ulang saat memutar audio."
          >
            <PilihanBersegment
              label="Pengulangan ayat"
              nilai={pengulanganDefault}
              onChange={ubahPengulanganDefault}
              opsi={[
                { nilai: 1, label: "1x" },
                { nilai: 3, label: "3x" },
                { nilai: 5, label: "5x" },
                { nilai: 10, label: "10x" },
                { nilai: null, label: "∞" },
              ]}
            />
          </BarisPengaturan>
        </BagianPengaturan>

        <BagianPengaturan
          ikon={MapPin}
          judul="Lokasi"
          deskripsi="Dipakai untuk jadwal shalat dan arah kiblat."
          className="peng-kartu-lebar"
        >
          {lokasi ? (
            <div className="peng-lokasi">
              <div className="peng-lokasi-utama">
                <strong>{lokasi.nama}</strong>
                {lokasi.provinsi ? <span> · {lokasi.provinsi}</span> : null}
              </div>
              {typeof lokasi.lat === "number" && typeof lokasi.lon === "number" ? (
                <p className="peng-lokasi-detail">
                  {lokasi.lat.toFixed(4)}, {lokasi.lon.toFixed(4)}
                </p>
              ) : null}
              {lokasi.zonaWaktu ? (
                <p className="peng-lokasi-detail">Zona waktu: {lokasi.zonaWaktu}</p>
              ) : null}
              <div className="peng-aksi">
                <button
                  type="button"
                  className="peng-tombol peng-tombol-sekunder"
                  onClick={() => setBukaModalLokasi(true)}
                >
                  Ubah lokasi
                </button>
                <button
                  type="button"
                  className="peng-tombol peng-tombol-bahaya"
                  onClick={() => {
                    if (window.confirm(`Hapus lokasi ${lokasi.nama}?`)) {
                      setLokasi(null);
                      setTerakhirBaca(null);
                    }
                  }}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Hapus lokasi
                </button>
              </div>
            </div>
          ) : (
            <div className="peng-kosong">
              <p>Lokasi belum diatur. Atur lokasi untuk melihat jadwal shalat di daerahmu.</p>
              <button
                type="button"
                className="peng-tombol peng-tombol-utama"
                onClick={() => setBukaModalLokasi(true)}
              >
                <MapPin size={16} aria-hidden="true" />
                Atur lokasi
              </button>
            </div>
          )}
        </BagianPengaturan>

        {!sudahTerpasang ? (
          <BagianPengaturan
            ikon={Download}
            judul="Instal aplikasi"
            deskripsi="Pasang Alfilaha Quran di layar utama perangkat."
          >
            {isIOS ? (
              <p className="peng-bantu">
                <Share2 size={16} strokeWidth={1.8} aria-hidden="true" />
                <span>
                  Ketuk tombol <strong>Bagikan</strong> di Safari, lalu pilih{" "}
                  <strong>Tambahkan ke Layar Utama</strong>.
                </span>
              </p>
            ) : bisaPasang ? (
              <div>
                <p className="peng-bantu">
                  <Download size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span>
                    Buka aplikasi tanpa browser dan tetap simpan data di perangkat ini.
                  </span>
                </p>
                <div className="peng-aksi">
                  <button
                    type="button"
                    className="peng-tombol peng-tombol-utama"
                    onClick={pasangAplikasi}
                    disabled={statusPasang === "meminta"}
                  >
                    <Download size={16} aria-hidden="true" />
                    {statusPasang === "meminta" ? "Membuka dialog…" : "Instal aplikasi"}
                  </button>
                </div>
                {statusPasang === "diterima" ? (
                  <p className="peng-bantu">
                    Instalasi diproses. Ikuti petunjuk yang muncul di layar.
                  </p>
                ) : null}
                {statusPasang === "ditolak" ? (
                  <p className="peng-bantu">
                    Instalasi dibatalkan. Kamu bisa mencoba lagi lewat menu browser.
                  </p>
                ) : null}
                {statusPasang === "tidak-tersedia" || statusPasang === "gagal" ? (
                  <p className="peng-bantu">
                    Dialog instalasi tidak tersedia. Buka menu browser lalu pilih &quot;Instal
                    aplikasi&quot;.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="peng-bantu">
                <Download size={16} strokeWidth={1.8} aria-hidden="true" />
                <span>
                  Buka menu browser (⋮), lalu pilih &quot;Instal aplikasi&quot; atau
                  &quot;Tambahkan ke Layar Utama&quot;.
                </span>
              </p>
            )}
          </BagianPengaturan>
        ) : null}
      </div>

      <section className="peng-bahaya">
        <div>
          <h2 className="peng-bahaya-judul">Kembalikan ke pengaturan awal</h2>
          <p className="peng-bahaya-teks">
            Menghapus preferensi, lokasi, riwayat baca, dan data tersimpan di perangkat ini.
          </p>
        </div>
        <button
          type="button"
          className="peng-tombol peng-tombol-bahaya"
          onClick={() => {
            if (
              window.confirm(
                "Reset seluruh pengaturan dan data lokal? Tindakan ini tidak bisa dibatalkan."
              )
            ) {
              resetPengaturan();
            }
          }}
        >
          <RotateCcw size={16} aria-hidden="true" />
          Reset semua
        </button>
      </section>

      {bukaModalLokasi && <ModalLokasi tutup={() => setBukaModalLokasi(false)} />}
    </main>
  );
}
