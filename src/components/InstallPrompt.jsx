import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { useInstallPrompt } from "../hooks/useInstallPrompt";
import "./InstallPrompt.css";

const DISMISS_KEY = "quran_alfilaha_install_dismissed"; // localStorage: timestamp saat ditutup
const SESSION_KEY = "quran_alfilaha_install_shown"; // sessionStorage: sudah tampil di sesi ini
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000; // jangan tampil lagi selama 7 hari
const JEDA_MUNCUL = 2000; // tunggu ±2 detik sebelum kartu muncul
const DURASI_TAMPIL = 8000; // kartu hilang sendiri setelah 8 detik
const DURASI_ANIMASI = 300;

const bacaStorage = (store, key) => {
  try {
    return store.getItem(key);
  } catch {
    return null; // storage bisa diblokir (mode privat)
  }
};
const tulisStorage = (store, key, value) => {
  try {
    store.setItem(key, value);
  } catch {
    /* abaikan */
  }
};

// Dev saja: ?forceInstall=1 mengabaikan semua penahan untuk uji tampilan.
const cekForce = () =>
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get("forceInstall") === "1";

const bolehTampil = ({ bisaPasang, sudahTerpasang, isIOS }) => {
  if (sudahTerpasang) return false;
  const ditutup = Number(bacaStorage(localStorage, DISMISS_KEY)) || 0;
  if (Date.now() - ditutup <= DISMISS_MS) return false;
  if (bacaStorage(sessionStorage, SESSION_KEY)) return false;
  return bisaPasang || isIOS;
};

/**
 * Kartu ajakan memasang aplikasi (PWA), mengikuti pola web Alfilaha.
 * - Android/Chrome/Edge (desktop & mobile): tombol "Instal" lewat `beforeinstallprompt`.
 * - iOS Safari: petunjuk "Bagikan → Tambah ke Layar Utama".
 */
export default function InstallPrompt() {
  const { bisaPasang, sudahTerpasang, isIOS, pasang } = useInstallPrompt();
  const [tampil, setTampil] = useState(false); // ada di DOM
  const [aktif, setAktif] = useState(false); // posisi akhir (animasi)
  const [jeda, setJeda] = useState(false); // hitung mundur dihentikan
  const [paksa] = useState(cekForce);
  const sisaRef = useRef(DURASI_TAMPIL);
  const menutupRef = useRef(false);
  const sudahTampilRef = useRef(false);
  const judulId = useId();
  const deskId = useId();

  const adaTombolInstal = !isIOS && bisaPasang;

  // Munculkan ±2 detik setelah event tersedia, sekali per sesi.
  useEffect(() => {
    if (tampil || sudahTampilRef.current) return;
    if (!paksa && !bolehTampil({ bisaPasang, sudahTerpasang, isIOS })) return;
    const t = setTimeout(() => {
      sudahTampilRef.current = true;
      if (!paksa) tulisStorage(sessionStorage, SESSION_KEY, "1");
      sisaRef.current = DURASI_TAMPIL;
      menutupRef.current = false;
      setTampil(true);
    }, JEDA_MUNCUL);
    return () => clearTimeout(t);
  }, [bisaPasang, sudahTerpasang, isIOS, tampil, paksa]);

  // Animasi masuk.
  useEffect(() => {
    if (!tampil) return;
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setAktif(true)));
    return () => cancelAnimationFrame(raf);
  }, [tampil]);

  const tutup = useCallback((simpanDismiss) => {
    if (menutupRef.current) return;
    menutupRef.current = true;
    if (simpanDismiss) tulisStorage(localStorage, DISMISS_KEY, String(Date.now()));
    setAktif(false);
    setTimeout(() => setTampil(false), DURASI_ANIMASI);
  }, []);

  // Hitung mundur 8 detik yang bisa dijeda (hover/sentuh/fokus).
  useEffect(() => {
    if (!tampil || jeda) return;
    const mulai = Date.now();
    const t = setTimeout(() => tutup(false), sisaRef.current);
    return () => {
      clearTimeout(t);
      sisaRef.current = Math.max(0, sisaRef.current - (Date.now() - mulai));
    };
  }, [tampil, jeda, tutup]);

  // Esc untuk menutup.
  useEffect(() => {
    if (!tampil) return;
    const onKey = (e) => e.key === "Escape" && tutup(true);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tampil, tutup]);

  // Terpasang dari tempat lain (mis. menu Chrome) → sembunyikan.
  useEffect(() => {
    if (sudahTerpasang && tampil) tutup(false);
  }, [sudahTerpasang, tampil, tutup]);

  const instal = async () => {
    await pasang();
    tutup(true);
  };

  if (!tampil) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby={judulId}
      aria-describedby={deskId}
      className={`install-prompt${aktif ? " aktif" : ""}`}
      onMouseEnter={() => setJeda(true)}
      onMouseLeave={() => setJeda(false)}
      onTouchStart={() => setJeda(true)}
      onTouchEnd={() => setJeda(false)}
      onTouchCancel={() => setJeda(false)}
      onFocus={() => setJeda(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setJeda(false);
      }}
    >
      <button
        type="button"
        className="install-prompt-tutup"
        onClick={() => tutup(true)}
        aria-label="Tutup ajakan instal aplikasi"
      >
        <X size={16} />
      </button>

      <div className={`install-prompt-isi${adaTombolInstal ? " ada-tombol" : ""}`}>
        <div className="install-prompt-info">
          <img
            src="/icons/icon-192.png"
            alt=""
            width="48"
            height="48"
            decoding="async"
            className="install-prompt-logo"
          />
          <div className="install-prompt-teks">
            <h2 id={judulId}>Instal Qur'an Alfilaha</h2>
            <p id={deskId}>
              {adaTombolInstal ? (
                "Akses lebih cepat langsung dari layar utama"
              ) : (
                <>
                  Ketuk ikon{" "}
                  <span className="install-prompt-tegas nowrap">
                    Bagikan <Share size={14} aria-hidden="true" className="install-prompt-share" />
                  </span>{" "}
                  lalu pilih <span className="install-prompt-tegas">Tambah ke Layar Utama</span>
                </>
              )}
            </p>
          </div>
        </div>

        {adaTombolInstal && (
          <button type="button" className="install-prompt-tombol" onClick={instal}>
            <Download size={15} aria-hidden="true" />
            Instal
          </button>
        )}
      </div>

      <div className="install-prompt-progress" aria-hidden="true">
        <div style={{ animationPlayState: jeda ? "paused" : "running" }} />
      </div>
    </div>
  );
}
