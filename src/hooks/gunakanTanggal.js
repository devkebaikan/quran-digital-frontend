import { useEffect, useState } from "react";

// Deteksi perubahan tanggal (jam) saat aplikasi terbuka:
// perbarui state `tanggal` setiap kali tanggal lokal berubah (atau tiap detik)
export function useTanggal() {
  const [tanggal, setTanggal] = useState(() => new Date());

  useEffect(() => {
    // cek setiap 1 menit apakah hari/tanggal sudah berganti
    const id = setInterval(() => {
      setTanggal(new Date());
    }, 60000);
    return () => clearInterval(id);
  }, []);

  return tanggal;
}
