const TENGAH = 150;
const JARI_TEPI = 140;
const JARI_HURUF = 100;

const arahMataAngin = [
  { label: "U", derajat: 0, utara: true },
  { label: "T", derajat: 90 },
  { label: "S", derajat: 180 },
  { label: "B", derajat: 270 },
];

function titikLingkaran(derajat, jari) {
  const rad = ((derajat - 90) * Math.PI) / 180;
  return {
    x: TENGAH + jari * Math.cos(rad),
    y: TENGAH + jari * Math.sin(rad),
  };
}

function SkalaKompas() {
  // 180 tick: tiap 2°, lebih panjang tiap 10°, paling panjang tiap 30°
  return Array.from({ length: 180 }, (_, i) => i * 2).map((derajat) => {
    const panjang = derajat % 30 === 0 ? 14 : derajat % 10 === 0 ? 9 : 5;
    const tebal = derajat % 30 === 0 ? 2 : 1;
    const dalam = titikLingkaran(derajat, JARI_TEPI - panjang);
    const luar = titikLingkaran(derajat, JARI_TEPI);
    return (
      <line
        key={derajat}
        className="kb-tick"
        x1={dalam.x}
        y1={dalam.y}
        x2={luar.x}
        y2={luar.y}
        strokeWidth={tebal}
      />
    );
  });
}

export default function KompasKiblat({ arahKiblat, rotasi = 0, sensorAktif, sesuai }) {
  const putaran = Number.isFinite(rotasi) ? rotasi : 0;

  return (
    <svg
      className={`kb-kompas${sesuai ? " sesuai" : ""}`}
      viewBox="0 0 300 300"
      role="img"
      aria-label={
        sensorAktif
          ? `Kompas arah kiblat ${Math.round(arahKiblat)} derajat`
          : `Kompas statis arah kiblat ${Math.round(arahKiblat)} derajat`
      }
    >
      <circle
        className="kb-muka"
        cx={TENGAH}
        cy={TENGAH}
        r={147}
        strokeWidth="1.5"
      />

      <g className="kb-plat" style={{ transform: `rotate(${-putaran}deg)` }}>
        <SkalaKompas />

        {arahMataAngin.map(({ label, derajat, utara }) => {
          const posisi = titikLingkaran(derajat, JARI_HURUF);
          return (
            <text
              key={label}
              className={utara ? "kb-huruf kb-huruf-utara" : "kb-huruf"}
              x={posisi.x}
              y={posisi.y}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {label}
            </text>
          );
        })}

        {/* Jarum belah ketupat: merah ke utara, abu ke selatan */}
        <polygon className="kb-jarum-utara" points="150,56 142,150 158,150" />
        <polygon className="kb-jarum-selatan" points="142,150 158,150 150,244" />

        {/* Ikon Ka'bah mengikuti piringan, tetap tegak menghadap pembaca */}
        <g transform={`rotate(${arahKiblat} ${TENGAH} ${TENGAH})`}>
          <g transform={`translate(${TENGAH} 24)`}>
            <g transform={`rotate(${putaran - arahKiblat})`}>
              <circle
                className="kb-kabah-lingkar"
                r="19"
                strokeWidth={sesuai ? 2.5 : 1}
              />
              <g transform="translate(-11 -12)">
                <path className="kb-kabah-badan" d="M2 7 L11 2 L20 7 L20 19 L11 24 L2 19 Z" />
                <path
                  className="kb-kabah-garis"
                  d="M2 7 L11 12 L20 7 M11 12 L11 24 M4 15 L18 15"
                  fill="none"
                  strokeWidth="1.1"
                />
              </g>
            </g>
          </g>
        </g>

        <circle className="kb-pusat" cx={TENGAH} cy={TENGAH} r="8" />
      </g>

      {/* Penanda arah hadap HP: tetap di jam 12, tidak ikut berputar */}
      <polygon className="kb-penanda" points="150,6 142,21 158,21" />
    </svg>
  );
}
