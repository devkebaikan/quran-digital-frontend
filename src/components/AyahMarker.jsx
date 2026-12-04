import React from "react";
import "./AyahMarker.css";

const toArabicIndic = (n) =>
  String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

export default function AyahMarker({ number }) {
  const text = toArabicIndic(number);
  const len = text.length; // 1, 2, atau 3 digit
  return (
    <span className="ayah-marker" role="img" aria-label={`Ayat ${number}`}>
      <svg viewBox="0 0 48 48" className="ayah-marker__ring" aria-hidden="true">
        {/* bunga 8 kelopak */}
        <g fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="24" cy="24" r="17.5" />
          <circle cx="24" cy="24" r="13.5" strokeWidth="1" opacity="0.7" />
        </g>
        <g fill="currentColor">
          {Array.from({ length: 8 }).map((_, i) => (
            <circle
              key={i}
              cx={24 + 20.5 * Math.cos((i * Math.PI) / 4)}
              cy={24 + 20.5 * Math.sin((i * Math.PI) / 4)}
              r="2.4"
            />
          ))}
        </g>
      </svg>
      <span className={`ayah-marker__num ayah-marker__num--${len}`}>{text}</span>
    </span>
  );
}
