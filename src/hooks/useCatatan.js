import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { bacaJson, pasangSinkron, tulisJson } from "../utils/storageSinkron";

export const KUNCI_CATATAN = "quran:notes:v1";

const kunciAyat = (surahId, ayahNumber) => `${surahId}:${ayahNumber}`;

function bacaAwal() {
  const mentah = bacaJson(KUNCI_CATATAN, []);
  if (!Array.isArray(mentah)) return [];
  const hasil = [];
  const dilihat = new Set();
  for (const item of mentah) {
    const surahId = Number(item?.surahId);
    const ayahNumber = Number(item?.ayahNumber);
    if (!Number.isFinite(surahId) || !Number.isFinite(ayahNumber)) continue;
    const k = kunciAyat(surahId, ayahNumber);
    if (dilihat.has(k)) continue;
    dilihat.add(k);
    hasil.push({
      surahId,
      ayahNumber,
      text: String(item.text || ""),
      updatedAt: Number(item.updatedAt) || Date.now(),
    });
  }
  return hasil;
}

export function useCatatan() {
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

  useEffect(() => pasangSinkron(KUNCI_CATATAN, terima), [terima]);

  const tulis = useCallback((pembuat) => {
    const baru = typeof pembuat === "function" ? pembuat(daftarRef.current) : pembuat;
    daftarRef.current = baru;
    tulisJson(KUNCI_CATATAN, baru);
    setDaftar(baru);
    return baru;
  }, []);

  const dapat = useCallback(
    (surahId, ayahNumber) => {
      const k = kunciAyat(surahId, ayahNumber);
      return daftar.find((n) => kunciAyat(n.surahId, n.ayahNumber) === k) || null;
    },
    [daftar]
  );

  const simpan = useCallback(
    (surahId, ayahNumber, text) => {
      const isi = String(text || "").trim();
      if (!Number.isFinite(Number(surahId)) || !Number.isFinite(Number(ayahNumber))) return false;
      if (!isi) return false;
      const k = kunciAyat(surahId, ayahNumber);
      const baru = {
        surahId: Number(surahId),
        ayahNumber: Number(ayahNumber),
        text: isi,
        updatedAt: Date.now(),
      };
      tulis((prev) => [
        ...prev.filter((n) => kunciAyat(n.surahId, n.ayahNumber) !== k),
        baru,
      ]);
      return true;
    },
    [tulis]
  );

  const hapus = useCallback(
    (surahId, ayahNumber) => {
      const k = kunciAyat(surahId, ayahNumber);
      tulis((prev) => prev.filter((n) => kunciAyat(n.surahId, n.ayahNumber) !== k));
    },
    [tulis]
  );

  return useMemo(
    () => ({ catatan: daftar, dapat, simpan, hapus }),
    [daftar, dapat, simpan, hapus]
  );
}
