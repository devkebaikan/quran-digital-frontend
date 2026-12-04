// Lapisan pola ornamen arabesque bersama untuk hero /quran dan header baca surat.
export default function PolaArabesque({ className = "", halus = false }) {
  const kelas = ["pola-arabesque", halus ? "pola-arabesque--halus" : "", className]
    .filter(Boolean)
    .join(" ");

  return <div className={kelas} aria-hidden="true" />;
}
