import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, History, RotateCcw, Trash2 } from "lucide-react";
import "./Tasbih.css";

const STORAGE_KEY = "quran_tasbih";
const TARGET_PRESET = [33, 99, 100];
const DZIKIR = [
  { id: "subhanallah", nama: "Subhanallah" },
  { id: "alhamdulillah", nama: "Alhamdulillah" },
  { id: "allahuakbar", nama: "Allahu Akbar" },
  { id: "astaghfirullah", nama: "Astaghfirullah" },
  { id: "laillahaillallah", nama: "La ilaha illallah" },
  { id: "shalawatnabi", nama: "Shalawat Nabi" },
];

function baca() {
  const kosong = {
    jumlahPerDzikir: {},
    target: 33,
    dzikirAktif: DZIKIR[0].id,
    riwayat: [],
  };
  try {
    const mentah = localStorage.getItem(STORAGE_KEY);
    if (!mentah) return kosong;
    const parsed = JSON.parse(mentah);
    if (!parsed || typeof parsed !== "object") return kosong;

    // Data versi lama: { jumlah, target } dipindah ke dzikir pertama.
    const jumlahPerDzikir =
      parsed.jumlahPerDzikir && typeof parsed.jumlahPerDzikir === "object"
        ? parsed.jumlahPerDzikir
        : Number.isFinite(parsed.jumlah)
          ? { [DZIKIR[0].id]: parsed.jumlah }
          : {};

    return {
      jumlahPerDzikir,
      target: Number(parsed.target) > 0 ? Number(parsed.target) : 33,
      dzikirAktif: DZIKIR.some((d) => d.id === parsed.dzikirAktif)
        ? parsed.dzikirAktif
        : DZIKIR[0].id,
      riwayat: Array.isArray(parsed.riwayat) ? parsed.riwayat : [],
    };
  } catch {
    return kosong;
  }
}

function formatTanggal(iso) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return String(iso || "");
  }
}

export default function Tasbih() {
  const [data, setData] = useState(baca);
  const [customTarget, setCustomTarget] = useState("");
  const [bukaRiwayat, setBukaRiwayat] = useState(false);
  const [toast, setToast] = useState("");

  const dzikirAktif = data.dzikirAktif;
  const namaAktif = DZIKIR.find((d) => d.id === dzikirAktif)?.nama || DZIKIR[0].nama;
  const jumlah = Number(data.jumlahPerDzikir[dzikirAktif]) || 0;
  const target = data.target > 0 ? data.target : 33;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }, [data]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(id);
  }, [toast]);

  const getar = (ms) => {
    try {
      // vibrate hanya diizinkan setelah gesture pengguna asli.
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      navigator.vibrate?.(ms);
    } catch {}
  };

  const tambah = () => {
    getar(15);
    const baru = jumlah + 1;
    setData((prev) => ({
      ...prev,
      jumlahPerDzikir: { ...prev.jumlahPerDzikir, [prev.dzikirAktif]: baru },
    }));
    if (baru === target) {
      getar(120);
      setToast("Target tercapai");
    }
  };

  const pilihDzikir = (id) => {
    if (id === dzikirAktif) return;
    setData((prev) => ({ ...prev, dzikirAktif: id }));
  };

  const aturTarget = (nilai) => {
    const t = Number(nilai);
    if (!Number.isFinite(t) || t < 1) return;
    setData((prev) => ({ ...prev, target: t }));
    setCustomTarget("");
  };

  const reset = () => {
    if (jumlah > 0) {
      const entri = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        nama: namaAktif,
        jumlah,
        tanggal: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        jumlahPerDzikir: { ...prev.jumlahPerDzikir, [prev.dzikirAktif]: 0 },
        riwayat: [entri, ...prev.riwayat].slice(0, 50),
      }));
    }
    setCustomTarget("");
  };

  const hapusRiwayat = () => {
    if (!data.riwayat.length) return;
    if (!window.confirm("Hapus seluruh riwayat tasbih?")) return;
    setData((prev) => ({ ...prev, riwayat: [] }));
  };

  return (
    <main className="wrap tasbih-halaman">
      <div className="tasbih-header">
        <Link to="/" className="back-icon-btn" aria-label="Kembali" title="Kembali">
          <ChevronLeft size={24} strokeWidth={1.8} />
        </Link>
        <h1 className="tasbih-judul">Tasbih Digital</h1>
        <button
          type="button"
          className="tasbih-riwayat"
          aria-label="Lihat riwayat tasbih"
          title="Riwayat Tasbih"
          onClick={() => setBukaRiwayat(true)}
        >
          <History size={22} strokeWidth={1.8} />
        </button>
      </div>

      <div className="tasbih-konten">
        <div className="tasbih-tabs" role="tablist" aria-label="Pilih dzikir">
          {DZIKIR.map((d) => (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={d.id === dzikirAktif}
              className={`tasbih-tab${d.id === dzikirAktif ? " aktif" : ""}`}
              onClick={() => pilihDzikir(d.id)}
            >
              {d.nama}
            </button>
          ))}
        </div>

        <div className="tasbih-hitungan">
          <div className="tasbih-angka" aria-live="polite">
            {jumlah}
          </div>
          <p className="tasbih-nama">{namaAktif}</p>
        </div>

        <div className="tasbih-target">
          <div className="tasbih-target-pilihan" role="group" aria-label="Target hitungan">
            {TARGET_PRESET.map((t) => (
              <button
                key={t}
                type="button"
                className={`tasbih-chip${target === t ? " aktif" : ""}`}
                aria-pressed={target === t}
                onClick={() => aturTarget(t)}
              >
                {t}
              </button>
            ))}
            <input
              className="tasbih-target-input"
              type="number"
              inputMode="numeric"
              min="1"
              placeholder="Target lain"
              aria-label="Target lain"
              value={customTarget}
              onChange={(e) => setCustomTarget(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") aturTarget(customTarget);
              }}
            />
            {customTarget && Number(customTarget) > 0 ? (
              <button type="button" className="tasbih-chip" onClick={() => aturTarget(customTarget)}>
                Set
              </button>
            ) : null}
          </div>
          <p className="tasbih-progres">
            {jumlah} / {target}
          </p>
        </div>

        <button
          type="button"
          className="tasbih-tap"
          onClick={tambah}
          aria-label={`Tambah hitungan ${namaAktif}`}
        >
          TAP
        </button>

        <button type="button" className="tasbih-reset" onClick={reset}>
          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
          RESET
        </button>
      </div>

      {toast ? (
        <div className="tasbih-toast" role="status">
          {toast}
        </div>
      ) : null}

      {bukaRiwayat ? (
        <div className="modal-overlay" onClick={() => setBukaRiwayat(false)}>
          <div
            className="modal-content"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tasbih-riwayat-judul"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="tasbih-riwayat-judul">Riwayat Tasbih</h3>
            <p className="modal-sub">Sesi yang sudah direset tersimpan di perangkat ini.</p>

            {data.riwayat.length ? (
              <div className="tasbih-riwayat-list">
                {data.riwayat.map((r) => (
                  <div key={r.id} className="tasbih-riwayat-item">
                    <div className="tasbih-riwayat-utama">
                      <strong>{r.nama}</strong>
                      <span>{r.jumlah}x</span>
                    </div>
                    <small>{formatTanggal(r.tanggal)}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="tasbih-riwayat-kosong">
                Belum ada riwayat. Reset hitungan untuk menyimpan sesi.
              </p>
            )}

            <button
              type="button"
              className="tasbih-hapus-riwayat"
              onClick={hapusRiwayat}
              disabled={!data.riwayat.length}
            >
              <Trash2 size={16} strokeWidth={1.9} aria-hidden="true" />
              Hapus riwayat
            </button>
            <button type="button" className="btn-tutup-modal" onClick={() => setBukaRiwayat(false)}>
              Tutup
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}
