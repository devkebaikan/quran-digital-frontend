const BULAN_HIJRIAH = [
  "Muharram",
  "Safar",
  "Rabiul Awal",
  "Rabiul Akhir",
  "Jumadil Awal",
  "Jumadil Akhir",
  "Rajab",
  "Sya'ban",
  "Ramadhan",
  "Syawal",
  "Dzulqa'dah",
  "Dzulhijjah",
];

export function formatHijriah(date = new Date()) {
  try {
    const formatter = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
    const parts = formatter.formatToParts(date);
    const day = parts.find((p) => p.type === "day")?.value || "1";
    const month = parseInt(parts.find((p) => p.type === "month")?.value || "1", 10);
    const year = parts.find((p) => p.type === "year")?.value || "1446";
    const namaBulan = BULAN_HIJRIAH[month - 1] || "Muharram";
    return `${day} ${namaBulan} ${year} H`;
  } catch {
    return "1 Muharram 1446 H";
  }
}

export function formatMasehi(date = new Date()) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toLocaleDateString("id-ID");
  }
}
