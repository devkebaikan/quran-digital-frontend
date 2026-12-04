// Rub el hizb: dua persegi ditumpuk, satu diputar 45°. Angka ada di layer
// terpisah supaya tidak ikut berputar saat bintang beranimasi.
// Dipakai bersama oleh daftar surat/juz, header bacaan, dan toolbar ayat.
export default function NumberBadge({ number, tone = "teal", kecil = false }) {
  const emas = tone === "emas";
  const gradientId = `number-badge-gradient-${emas ? "emas" : "teal"}-${number}`;
  const kelas = [
    "number-badge",
    emas ? "number-badge--emas" : "",
    kecil ? "number-badge--kecil" : "",
    String(number).length > 2 ? "number-badge--tiga-digit" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <svg className={kelas} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={emas ? "#F5D99B" : "#14B8A6"} />
          <stop offset="100%" stopColor={emas ? "#C99A44" : "#0F766E"} />
        </linearGradient>
      </defs>
      <g className="number-badge__star">
        <rect x="9" y="9" width="46" height="46" rx="2" />
        <rect x="9" y="9" width="46" height="46" rx="2" transform="rotate(45 32 32)" />
      </g>
      <g className="number-badge__star number-badge__star--hover">
        <rect x="9" y="9" width="46" height="46" rx="2" fill={`url(#${gradientId})`} />
        <rect x="9" y="9" width="46" height="46" rx="2" transform="rotate(45 32 32)" fill={`url(#${gradientId})`} />
      </g>
      <circle className="number-badge__center" cx="32" cy="32" r="15" />
      <text className="number-badge__number" x="32" y="32" textAnchor="middle" dominantBaseline="central">
        {number}
      </text>
    </svg>
  );
}
