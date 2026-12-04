import { useEffect, useState } from "react";

// Font ligatur nama surah yang sama dipakai daftar surat dan header bacaan.
// String ligatur dibentuk sekali di sini: surah001 … surah114.
export const stringNamaSurah = (n) => `surah${String(n).padStart(3, "0")}`;

const PERINTAH_FONT = '1em "surah-name-v4-icon"';
let janjiFont = null;

function muatFontNamaSurah() {
  if (janjiFont) return janjiFont;
  if (typeof document === "undefined" || !document.fonts?.load) {
    janjiFont = Promise.reject(new Error("Font API tidak tersedia"));
  } else {
    janjiFont = document.fonts.load(PERINTAH_FONT).then((daftarFont) => {
      if (!daftarFont || daftarFont.length === 0) {
        throw new Error("Font nama surah tidak ditemukan");
      }
      return document.fonts.ready.then(() => true);
    });
  }
  // Hindari unhandled rejection; status tetap ditangani oleh hook.
  janjiFont.catch(() => {});
  return janjiFont;
}

// "menunggu" -> "siap" | "gagal". Pemanggil menyembunyikan teks ligatur
// selama menunggu dan memakai nama Arab biasa bila font gagal dimuat.
export function useSurahNameFont() {
  const [status, setStatus] = useState("menunggu");
  useEffect(() => {
    let hidup = true;
    muatFontNamaSurah()
      .then(() => {
        if (hidup) setStatus("siap");
      })
      .catch(() => {
        if (hidup) setStatus("gagal");
      });
    return () => {
      hidup = false;
    };
  }, []);
  return status;
}
