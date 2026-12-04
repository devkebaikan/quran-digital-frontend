import { useCallback, useEffect, useState } from "react";

// Kunci localStorage tunggal untuk semua data pengguna (kecuali cache dataCache)
const STORAGE_KEY = "quran_user_data";
// Lokasi pilihan pengguna disimpan terpisah agar tidak tertimpa preferensi lain
const LOKASI_KEY = "quran_lokasi";

function bacaJson(kunci) {
  try {
    const mentah = localStorage.getItem(kunci);
    if (!mentah) return undefined;
    return JSON.parse(mentah);
  } catch {
    return undefined;
  }
}

function bacaData() {
  const parsed = bacaJson(STORAGE_KEY);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && Object.keys(parsed).length > 0) {
    // Data versi lama bisa menyimpan default Jakarta sebagai lokasi pilihan
    if (parsed.lokasi?.sumber === "default") parsed.lokasi = null;
    return parsed;
  }
  return {};
}

function baca() {
  const data = bacaData();
  // Lokasi yang pernah dipilih pengguna selalu menang, termasuk null (sengaja dihapus)
  const lokasiTersimpan = bacaJson(LOKASI_KEY);
  if (lokasiTersimpan !== undefined) {
    const lokasi = lokasiTersimpan?.sumber === "default" ? null : lokasiTersimpan;
    return { ...data, lokasi };
  }
  if (Object.prototype.hasOwnProperty.call(data, "lokasi")) {
    return data;
  }
  // Belum ada lokasi pilihan: biarkan kosong, jangan mengarang Jakarta
  return { ...data, lokasi: null };
}

// Cache ayat/audio bisa memenuhi quota localStorage dan menggagalkan penyimpanan lokasi.
// Cache ini aman dibuang karena bisa diambil ulang dari API.
function bersihkanCacheData() {
  try {
    for (const kunci of Object.keys(localStorage)) {
      if (/^quran_(surat|reciters|ayat_v2_|audio_)/.test(kunci)) {
        localStorage.removeItem(kunci);
      }
    }
  } catch (err) {
    console.warn("[pengguna] gagal membersihkan cache", err);
  }
}

function tulis(kunci, nilai) {
  try {
    localStorage.setItem(kunci, nilai);
    return;
  } catch (err) {
    if (err?.name === "QuotaExceededError") {
      bersihkanCacheData();
      try {
        localStorage.setItem(kunci, nilai);
        return;
      } catch (err2) {
        console.warn("[pengguna] storage penuh, gagal menyimpan", kunci, err2);
        return;
      }
    }
    console.warn("[pengguna] gagal menyimpan", kunci, err);
  }
}

export function simpanData(selisih) {
  const data = bacaData();
  const gabungan = { ...data, ...selisih };
  const adaLokasi = Object.prototype.hasOwnProperty.call(selisih, "lokasi");

  // Tulis lokasi lebih dulu: kuncinya kecil dan paling penting untuk jadwal shalat.
  if (adaLokasi) {
    if (selisih.lokasi === null || selisih.lokasi === undefined) {
      try {
        localStorage.removeItem(LOKASI_KEY);
      } catch (err) {
        console.warn("[pengguna] gagal menghapus lokasi", err);
      }
    } else {
      tulis(LOKASI_KEY, JSON.stringify(selisih.lokasi));
    }
  }

  tulis(STORAGE_KEY, JSON.stringify(gabungan));

  // Kembalikan nilai baru dari memori, bukan hasil baca ulang storage.
  // Jika storage gagal ditulis, UI tetap langsung menampilkan lokasi yang baru dipilih.
  return {
    ...gabungan,
    lokasi: adaLokasi ? selisih.lokasi ?? null : gabungan.lokasi ?? null,
  };
}

export function hapusDataPengguna() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LOKASI_KEY);
  } catch {}
}

export function usePengguna() {
  const [data, setKuat] = useState(() => baca());

  const perbarui = useCallback((selisih) => {
    const hasil = simpanData(selisih);
    setKuat(hasil);
  }, []);

  return { data, perbarui };
}

// hook untuk re-render saat storage eksternal berubah (opsional)
export function useStorageListener() {
  const [, setKuat] = useState(0);
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY || e.key === LOKASI_KEY) setKuat((n) => n + 1);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
}
