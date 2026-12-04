import { useRef, useLayoutEffect } from "react";
import { stringNamaSurah, useSurahNameFont } from "../hooks/useSurahNameFont";

// Komponen bersama untuk daftar surat dan kedua mode header bacaan.
export default function SurahNameArabic({ number, fallback = "", className = "" }) {
  const status = useSurahNameFont();
  const nomor = Number(number);
  const gagal = status === "gagal";
  const teks = gagal ? fallback : nomor > 0 ? stringNamaSurah(nomor) : fallback;
  const ref = useRef(null);

  // Skalakan glyph ligatur yang melampaui kolom agar tetap muat di dalam
  // kolom Arab tanpa mendorong teks di kiri.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const periksa = () => {
      const skala = Math.min(1, el.clientWidth / Math.max(el.scrollWidth, 1));
      el.style.setProperty("--skal", skala.toFixed(3));
    };
    periksa();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(periksa) : null;
    if (ro) ro.observe(el);
    window.addEventListener("resize", periksa);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", periksa);
    };
  }, [teks]);

  if (!teks) return null;

  const kelas = [
    "surah-name-arab",
    gagal ? "surah-name-arab--fallback" : "",
    status === "menunggu" ? "surah-name-arab--menunggu" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      ref={ref}
      className={kelas}
      dir="rtl"
      lang="ar"
      aria-hidden="true"
    >
      {teks}
    </span>
  );
}
