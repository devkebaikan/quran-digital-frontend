import { apiGet } from "./api";

// Deteksi lokasi via navigator.geolocation -> /api/lokasi/reverse
export function deteksiLokasi() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Perangkat tidak mendukung geolokasi"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        try {
          const data = await apiGet("/api/lokasi/reverse", { lat, lon });
          resolve({
            nama: data.city || "Lokasi tidak diketahui",
            provinsi: data.province || "",
            lat,
            lon,
            zonaWaktu: data.timezone || "Asia/Jakarta",
            sumber: "otomatis",
          });
        } catch (e) {
          reject(e);
        }
      },
      (err) => {
        const pesan =
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Silakan pilih lokasi secara manual."
            : "Gagal mendeteksi lokasi: " + err.message;
        const e = new Error(pesan);
        e.code = err.code;
        reject(e);
      },
      { timeout: 15000, maximumAge: 600000 }
    );
  });
}

// Cari kota manual -> /api/lokasi/cari
export function cariLokasi(q) {
  return apiGet("/api/lokasi/cari", { q });
}
