// Daftar qari yang sengaja diaktifkan untuk sementara.
// Data qari lain tetap ada di API/cache; cukup tambahkan id di sini untuk
// mengaktifkannya kembali tanpa menghapus/menulis ulang kode pemutar.
export const ENABLED_QARI = [
  { id: 7, nama: "Misyari Rasyid Al-Afasi" },
  { id: 3, nama: "Abdurrahman as-Sudais" },
  { id: 9, nama: "Muhammad Siddiq al-Minshawi" },
  { id: 10, nama: "Sa'ud ash-Shuraym" },
  { id: 174, nama: "Yasser Al-Dosari" },
];

export const QARI_DEFAULT_ID = 7;

export function filterQariTersedia(daftar) {
  const list = Array.isArray(daftar) ? daftar : [];
  return ENABLED_QARI.map((aktif) => {
    const qari = list.find((r) => Number(r.id) === Number(aktif.id));
    return qari
      ? { ...qari, name: aktif.nama }
      : { id: aktif.id, name: aktif.nama };
  });
}
