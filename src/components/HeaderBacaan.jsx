import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, Info, Pause, Square, MoreHorizontal, X } from "lucide-react";
import NumberBadge from "./NumberBadge";
import SurahNameArabic from "./SurahNameArabic";
import TombolModel from "./TombolModel";
import PolaArabesque from "./PolaArabesque";

// Struktur:
//  - .bacaan-header-penuh  : elemen STATIK di alur dokumen, ikut tergulir.
//  - .bacaan-header-wadah   : wrapper STICKY height:0 berisi .bacaan-header-ringkas
//                              (absolute), muncul saat header lengkap keluar viewport.
//
// Pemicu transisi compact:
//  - Elemen sentinel 1px (aria-hidden) tepat di bawah tepi bawah header lengkap
//    dipakai sebagai target IntersectionObserver. Bar ringkas hanya tampil bila
//    sentinel sudah melewati tepi atas area bar (boundingClientRect.top < 0)
//    DAN sentinel tidak lagi terlihat, sehingga tidak pernah bertabrakan.
//  - Histeresis kecil (~10px) mencegah kedip bolak-balik di batas.
//  - Tinggi bar diukur ResizeObserver → CSS var --compact-h (menyinkan
//    --bh-ringkas-tinggi ke belakang supaya scroll-margin tidak berubah).
//  - Efek exit: opacity header lengkap di-rampingkan bertahap saat mendekati
//    area bar (variabel --exit dihitung di rAF listener scroll passive).
export default function HeaderBacaan({
  suratInfo,
  juzId,
  daftarAyat = [],
  ayatAktif = null,
  mode,
  onMode,
  gayaArabLokal,
  onGantiGaya,
  sedangDiputar,
  onTogglePlay,
  onLompatAyat,
  onAudioStop,
  audioWaktuTeks = "",
  audioProgressPersen = 0,
  audioAyatNomor = null,
  children,
}) {
  const [compact, setCompact] = useState(false);
  const [infoBuka, setInfoBuka] = useState(false);
  const [menuBuka, setMenuBuka] = useState(false);
  const headerPenuhRef = useRef(null);
  const ringkasRef = useRef(null);
  const tutupInfoRef = useRef(null);
  const compactRef = useRef(compact);

  useEffect(() => {
    compactRef.current = compact;
  }, [compact]);

  const adalahJuz = !suratInfo && Boolean(juzId);
  const nomor = Number(suratInfo?.id || juzId || 0);
  const label = adalahJuz
    ? `JUZ ${String(juzId).padStart(2, "0")} / 30`
    : nomor > 0
      ? `SURAT ${String(nomor).padStart(3, "0")} / 114`
      : "";
  const nama = suratInfo?.name_simple || (juzId ? `Juz ${juzId}` : "");
  const arti = suratInfo?.translated_name?.name || "";
  const jumlah = suratInfo?.verses_count ?? daftarAyat.length;
  const tempat = suratInfo?.revelation_place === "madinah" ? "Madinah" : "Mekah";
  const meta = adalahJuz
    ? `Juz ${juzId} · ${jumlah} ayat`
    : `${arti} · ${jumlah} ayat · ${tempat}`;
  const arabFallback = suratInfo?.name_arabic || "";

  // ---- Pemicu compact: IntersectionObserver pada sentinel ----
  // Sentinel 1px tepat di bawah tepi bawah header lengkap. Bar ringkas
  // tampil hanya bila sentinel sudah melewati tepi bawah bar ringkas
  // (boundingClientRect.top < 0 relatif terhadap viewport). Histeresis ~10px
  // mencegah kedip bolak-balik di batas.
  useEffect(() => {
    const target = headerPenuhRef.current;
    if (!target) return;
    if (typeof IntersectionObserver === "undefined") return;

    // Tinggi bar ringkas diukur dari elemen .bacaan-header-ringkas (ResizeObserver).
    // Ambil nilai terakhir dari CSS var --compact-h. Jika belum tersedia,
    // estimasi awal 56px agar rootMargin tidak terlalu lebar.
    const histeresis = 8;
    const pengamat = new IntersectionObserver(
      (entri) => {
        const e = entri[0];
        if (!e) return;
        // e.boundingClientRect.top adalah posisi tepi atas header lengkap
        // relatif terhadap viewport.
        //
        // Jika isIntersecting, header lengkap masih terlihat (sedikit atau
        // banyak). Bar ringkas harus tersembunyi selama ada irisan, kecuali
        // saat header lengkap sudah melampaui batas atas cukup jauh dan
        // hanya sisanya yang masih di viewport — kondisi itu ditangani
        // oleh !isIntersecting setelah seluruhnya lewat.
        //
        // Strategi: set compact = true hanya ketika header lengkap TIDAK
        // intersecting (seluruhnya di atas viewport) atau hanya 1px
        // irisan di tepi atas. Saat masih intersecting, compact = false.
        if (e.isIntersecting) {
          if (compactRef.current) setCompact(false);
        } else {
          // Header lengkap sudah tidak intersecting. Pastikan ia benar-benar
          // di atas viewport, bukan di bawah (misal halaman baru di-load
          // dengan scroll jauh ke bawah).
          const top = e.boundingClientRect.top;
          if (top <= -histeresis) {
            if (!compactRef.current) setCompact(true);
          }
        }
      },
      { threshold: [0, 1] }
    );
    pengamat.observe(target);
    return () => pengamat.disconnect();
  }, []);

  // ---- Ukur tinggi bar → CSS var --compact-h + --bh-ringkas-tinggi (kompatibel) ----
  useEffect(() => {
    const el = ringkasRef.current;
    if (!el) return;
    let nilai = 0;
    const tulis = () => {
      const h = Math.ceil(el.offsetHeight);
      if (h === nilai) return;
      nilai = h;
      const doc = document.documentElement;
      doc.style.setProperty("--compact-h", `${h}px`);
      doc.style.setProperty("--bh-ringkas-tinggi", `${h}px`);
    };
    tulis();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(tulis) : null;
    if (ro) ro.observe(el);
    window.addEventListener("resize", tulis);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", tulis);
    };
  }, []);

  // ---- IntersectionObserver untuk pemicu compact ----
  useEffect(() => {
    const target = headerPenuhRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const pengamat = new IntersectionObserver(
      (entri) => {
        const e = entri[0];
        if (!e) return;
        if (e.isIntersecting) {
          if (compactRef.current) setCompact(false);
        } else {
          // Hanya aktifkan compact saat target benar-benar di atas
          if (e.boundingClientRect.top <= -8) {
            if (!compactRef.current) setCompact(true);
          }
        }
      },
      { threshold: [0, 1] }
    );
    pengamat.observe(target);
    return () => pengamat.disconnect();
  }, []);

  // ---- Ukur dimensi container konten (header lengkap) → CSS var
  //      --bh-left dan --bh-width untuk header ringkas.
  //      Posisi horizontal container pusat tidak berubah saat scroll vertikal,
  //      jadi cukup diukur sekali lalu diperbarui saat resize. ----
  useEffect(() => {
    const target = headerPenuhRef.current;
    const ringkas = ringkasRef.current;
    if (!target || !ringkas) return;

    const ukur = () => {
      const rect = target.getBoundingClientRect();
      ringkas.style.setProperty("--bh-left", `${rect.left}px`);
      ringkas.style.setProperty("--bh-width", `${rect.width}px`);
    };

    // Ukur setelah layout selesai (requestAnimationFrame memastikan
    // getBoundingClientRect sudah valid).
    let rafId = 0;
    rafId = requestAnimationFrame(ukur);
    window.addEventListener("resize", ukur);
    window.addEventListener("orientationchange", ukur);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", ukur);
      window.removeEventListener("orientationchange", ukur);
    };
  }, []);

  // Mini-player di header lengkap mengikuti scroll normal; tidak perlu
  // fade exit khusus. Bar ringkas sendiri sudah menangani transisi masuk.

  // ---- Menu kecil di bar ringkas (mobile): waktu + Stop ----
  useEffect(() => {
    if (!menuBuka) return;
    const padaTombol = (e) => {
      if (e.key === "Escape") setMenuBuka(false);
    };
    document.addEventListener("keydown", padaTombol);
    return () => document.removeEventListener("keydown", padaTombol);
  }, [menuBuka]);

  // Info modal: tutup dengan Escape + fokus otomatis
  useEffect(() => {
    if (!infoBuka) return;
    const padaTombol = (e) => {
      if (e.key === "Escape") setInfoBuka(false);
    };
    document.addEventListener("keydown", padaTombol);
    return () => document.removeEventListener("keydown", padaTombol);
  }, [infoBuka]);

  useEffect(() => {
    if (infoBuka) tutupInfoRef.current?.focus();
  }, [infoBuka]);

  const tab = (nilai, teks) => (
    <button
      type="button"
      className={`bh-tab${mode === nilai ? " aktif" : ""}`}
      aria-pressed={mode === nilai}
      onClick={() => onMode(nilai)}
    >
      {teks}
    </button>
  );

  const tombolKembali = (kelas = "") => (
    <Link
      to="/quran"
      className={`bh-kembali ${kelas}`}
      aria-label="Kembali ke daftar surat"
      title="Kembali"
    >
      <ChevronLeft size={18} strokeWidth={1.8} aria-hidden="true" />
    </Link>
  );

  const tombolInfo = (kelas = "") => (
    <button
      type="button"
      className={`bh-ikon-btn ${kelas}`}
      aria-label="Informasi surat"
      title="Informasi surat"
      onClick={() => setInfoBuka(true)}
    >
      <Info size={17} aria-hidden="true" />
    </button>
  );

  const daftarOpsi = daftarAyat.map((n) => (
    <option key={n} value={n}>
      Ayat {n}
    </option>
  ));
  const lompat = (e) => {
    const n = Number(e.target.value);
    if (n > 0) onLompatAyat(n);
  };
  const nilaiRingkas =
    ayatAktif && daftarAyat.includes(ayatAktif) ? ayatAktif : daftarAyat[0] ?? "";

  return (
    <>
      {/* ===== HEADER LENGKAP : statis, ikut tergulir ke atas ===== */}
      <div ref={headerPenuhRef} className="bacaan-header-penuh">
        <PolaArabesque />
        <div className="bh-bar-atas">
          {tombolKembali("bh-kembali-penuh")}
          <span className="bh-eyebrow">{label}</span>
        </div>

        <div className="bh-judul">
          <h1 className="bh-nama">{nama}</h1>
          <div className="bh-arab-wrap">
            {nomor > 0 && (
              <SurahNameArabic number={nomor} fallback={arabFallback} className="bh-arab" />
            )}
            {tombolInfo()}
          </div>
        </div>

        <p className="bh-meta">{meta}</p>
        <div className="bh-garis" aria-hidden="true" />

        <div className="bh-nav">
          <div className="bh-tab-wadah">
            {tab("per-ayat", "Per Ayat")}
            {tab("semua-ayat", "Semua Ayat")}
          </div>
          <div className="bh-kanan">
            <TombolModel
              gayaArabLokal={gayaArabLokal}
              onGantiGaya={onGantiGaya}
            />
            <select
              className="bh-select"
              aria-label="Lompat ke ayat"
              value=""
              onChange={lompat}
            >
              <option value="" disabled>
                Ke ayat
              </option>
              {daftarOpsi}
            </select>
          </div>
        </div>

        <div className="bh-audio-wadah">{children}</div>
      </div>

      {/* ===== HEADER RINGKAS : sticky, tidak memakan ruang alur ===== */}
      <div className="bacaan-header-wadah">
        <div
          ref={(el) => {
            ringkasRef.current = el;
            if (el) el.inert = !compact;
          }}
          className={`bacaan-header-ringkas${compact ? " aktif" : ""}`}
          aria-hidden={!compact || undefined}
        >
          <PolaArabesque halus />
          <div className="bh-ringkas-utama">
            <div className="bh-ringkas-kiri">
              {tombolKembali("bh-kembali-ringkas")}
              <NumberBadge number={nomor} tone="emas" kecil />
              <div className="bh-ringkas-nama">
                <strong>{nama}</strong>
                <small className="bh-ringkas-meta-teks">
                  {sedangDiputar && audioWaktuTeks ? (
                    <>
                      <span className="bh-desktop-only bh-ringkas-time-inline">{audioWaktuTeks}</span>
                      <span className="bh-mobile-only">{meta}</span>
                    </>
                  ) : (
                    meta
                  )}
                </small>
              </div>
            </div>
            <div className="bh-ringkas-kanan">
              {nomor > 0 && (
                <SurahNameArabic
                  number={nomor}
                  fallback={arabFallback}
                  className="bh-arab bh-arab-ringkas"
                />
              )}
              {tombolInfo("bh-ikon-ringkas")}
              {sedangDiputar && (
                <>
                  <button
                    type="button"
                    className="bh-ikon-btn bh-play-kecil"
                    aria-label="Jeda audio"
                    title="Jeda audio"
                    onClick={onTogglePlay}
                  >
                    <Pause size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="bh-ikon-btn bh-stop-kecil bh-desktop-only"
                    aria-label="Stop audio"
                    title="Stop audio"
                    onClick={onAudioStop}
                  >
                    <Square size={11} aria-hidden="true" />
                  </button>
                </>
              )}
              {sedangDiputar && (
                <button
                  type="button"
                  className="bh-ikon-btn bh-dots-menu bh-mobile-only"
                  aria-label="Kontrol audio"
                  aria-expanded={menuBuka}
                  aria-haspopup="true"
                  onClick={() => setMenuBuka((b) => !b)}
                >
                  <MoreHorizontal size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Mini-player ringkas: progress tipis + waktu (desktop & mobile
              desktop). Di mobile (<640px) waktu & Stop dipindah ke menu kecil. */}
          {sedangDiputar && (
            <>
              {/* Garis progress tipis (2-3px, tosca) di tepi bawah bar ringkas,
                  tampil di mobile DAN desktop. */}
              <div className="bh-ringkas-progress" aria-hidden="true">
                <span style={{ width: `${audioProgressPersen ?? 0}%` }} />
              </div>

              {/* Label "Ayat N" tetap di dropdown kanan (sudah ada di
                  .bh-ringkas-bawah .bh-select). */}

              {/* Menu kecil mobile: waktu + Stop (mobile saja) */}
              {menuBuka && sedangDiputar && (
                <div className="bh-ringkas-menu bh-mobile-only" role="menu">
                  <div className="bh-ringkas-menu-baris">
                    <span className="bh-ringkas-time">{audioWaktuTeks}</span>
                    {audioAyatNomor != null && (
                      <span className="bh-ringkas-ayat">Ayat {audioAyatNomor}</span>
                    )}
                    <button
                      type="button"
                      className="bh-ringkas-menu-stop"
                      role="menuitem"
                      onClick={() => {
                        setMenuBuka(false);
                        onAudioStop?.();
                      }}
                    >
                      <Square size={12} aria-hidden="true" /> Stop
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="bh-ringkas-bawah">
            <div className="bh-tab-wadah">
              {tab("per-ayat", "Per Ayat")}
              {tab("semua-ayat", "Semua Ayat")}
            </div>
            <div className="bh-ringkas-kanan-kontrol">
              <TombolModel
                gayaArabLokal={gayaArabLokal}
                onGantiGaya={onGantiGaya}
              />
              <select
                className="bh-select"
                aria-label="Ayat saat ini, lompat ke ayat lain"
                value={nilaiRingkas}
                onChange={lompat}
              >
                {daftarOpsi}
              </select>
            </div>
          </div>
        </div>
      </div>

      {infoBuka && (
        <div className="bh-modal-latar" onClick={() => setInfoBuka(false)}>
          <div
            className="bh-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bh-info-judul"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={tutupInfoRef}
              type="button"
              className="bh-ikon-btn bh-modal-tutup"
              aria-label="Tutup informasi"
              onClick={() => setInfoBuka(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
            <p className="bh-modal-eyebrow">{label}</p>
            <h2 id="bh-info-judul">{nama}</h2>
            {suratInfo?.name_arabic && (
              <p className="bh-modal-arab" dir="rtl" lang="ar">
                {suratInfo.name_arabic}
              </p>
            )}
            <dl className="bh-modal-daftar">
              <div>
                <dt>Arti</dt>
                <dd>{arti || "—"}</dd>
              </div>
              <div>
                <dt>Jumlah ayat</dt>
                <dd>{jumlah}</dd>
              </div>
              <div>
                <dt>Tempat turun</dt>
                <dd>{adalahJuz ? "—" : tempat}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </>
  );
}
