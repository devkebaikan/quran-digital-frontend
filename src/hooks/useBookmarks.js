import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { bacaJson, pasangSinkron, tulisJson } from "../utils/storageSinkron";

export const KUNCI_BOOKMARK = "quran:bookmarks:v1";

const teksBersih = (s) => String(s || "").replace(/<[^>]*>/g, "").trim();
const kunciAyat = (surahId, ayahNumber) => `${surahId}:${ayahNumber}`;

function bentukBookmark({ surahId, ayahNumber, surahName, translationSnippet, createdAt, arabicText }) {
  return {
    surahId: Number(surahId),
    ayahNumber: Number(ayahNumber),
    surahName: String(surahName || `Surat ${surahId}`),
    translationSnippet: teksBersih(translationSnippet),
    createdAt: Number(createdAt) || Date.now(),
    // teks Arab disimpan sebagai pelengkap agar tab Tersimpan tetap menampilkannya
    arabicText: String(arabicText || ""),
  };
}

// bentuk lama tersimpan di quran_user_data — dipakai sekali saat migrasi
function bacaAwal() {
  const mentah = bacaJson(KUNCI_BOOKMARK, null);
  if (Array.isArray(mentah)) {
    const hasil = [];
    const dilihat = new Set();
    for (const item of mentah) {
      const b = bentukBookmark({
        surahId: item.surahId,
        ayahNumber: item.ayahNumber ?? item.ayatNo,
        surahName: item.surahName ?? item.surahNama,
        translationSnippet: item.translationSnippet ?? item.arti,
        createdAt: item.createdAt ?? item.waktu,
        arabicText: item.arabicText ?? item.teks,
      });
      if (!Number.isFinite(b.surahId) || !Number.isFinite(b.ayahNumber)) continue;
      const k = kunciAyat(b.surahId, b.ayahNumber);
      if (dilihat.has(k)) continue;
      dilihat.add(k);
      hasil.push(b);
    }
    return hasil;
  }

  const pengguna = bacaJson("quran_user_data", null);
  const lama = Array.isArray(pengguna?.tersimpan) ? pengguna.tersimpan : [];
  return lama
    .map((item) =>
      bentukBookmark({
        surahId: item.surahId,
        ayahNumber: item.ayatNo,
        surahName: item.surahNama,
        translationSnippet: item.arti || item.teks,
        createdAt: item.waktu,
        arabicText: item.teks,
      })
    )
    .filter((b) => Number.isFinite(b.surahId) && Number.isFinite(b.ayahNumber));
}

export function useBookmarks() {
  const [daftar, setDaftar] = useState(bacaAwal);
  const daftarRef = useRef(daftar);

  useEffect(() => {
    daftarRef.current = daftar;
  }, [daftar]);

  const terima = useCallback(() => {
    const baru = bacaAwal();
    daftarRef.current = baru;
    setDaftar(baru);
  }, []);

  useEffect(() => pasangSinkron(KUNCI_BOOKMARK, terima), [terima]);

  const tulis = useCallback((pembuat) => {
    const baru = typeof pembuat === "function" ? pembuat(daftarRef.current) : pembuat;
    daftarRef.current = baru;
    tulisJson(KUNCI_BOOKMARK, baru);
    setDaftar(baru);
    return baru;
  }, []);

  const isBookmarked = useCallback(
    (surahId, ayahNumber) =>
      daftar.some(
        (b) => b.surahId === Number(surahId) && b.ayahNumber === Number(ayahNumber)
      ),
    [daftar]
  );

  // klik pertama menyimpan, klik kedua menghapus. Mengembalikan true jika tersimpan.
  const toggle = useCallback(
    (data) => {
      const b = bentukBookmark(data);
      if (!Number.isFinite(b.surahId) || !Number.isFinite(b.ayahNumber)) return false;
      const k = kunciAyat(b.surahId, b.ayahNumber);
      const sudahAda = daftarRef.current.some(
        (item) => kunciAyat(item.surahId, item.ayahNumber) === k
      );
      tulis((prev) =>
        sudahAda
          ? prev.filter((item) => kunciAyat(item.surahId, item.ayahNumber) !== k)
          : [...prev.filter((item) => kunciAyat(item.surahId, item.ayahNumber) !== k), b]
      );
      return !sudahAda;
    },
    [tulis]
  );

  const hapus = useCallback(
    (surahId, ayahNumber) => {
      const k = kunciAyat(surahId, ayahNumber);
      tulis((prev) => prev.filter((item) => kunciAyat(item.surahId, item.ayahNumber) !== k));
    },
    [tulis]
  );

  return useMemo(
    () => ({ bookmarks: daftar, isBookmarked, toggle, hapus }),
    [daftar, isBookmarked, toggle, hapus]
  );
}
