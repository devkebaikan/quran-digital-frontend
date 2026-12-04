import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import cacheData from "../dataCache";
import { useAplikasi } from "../contexts/Aplikasi";
import SURAH_NAMES_TASHKEEL from "../data/surahNamesTashkeel";
import NumberBadge from "../components/NumberBadge";
import SurahNameArabic from "../components/SurahNameArabic";
import HeroQuran from "../components/HeroQuran";

const namaTashkeel = (id) => SURAH_NAMES_TASHKEEL[id] || "";

export default function Quran() {
  const { terakhirBaca } = useAplikasi();
  const [surahs, setSurahs] = useState(() => cacheData.suratSync() || []);
  const [q, setQ] = useState("");

  useEffect(() => {
    let batalkan = false;
    cacheData.surat().then(({ data }) => {
      if (!batalkan) setSurahs(data || []);
    });
    return () => {
      batalkan = true;
    };
  }, []);

  // Preload qari dan surat terakhir/Al-Fatihah saat idle agar buka surat langsung cepat
  useEffect(() => {
    const rIC = window.requestIdleCallback || ((cb) => setTimeout(cb, 250));
    const cIC = window.cancelIdleCallback || clearTimeout;
    const id = rIC(() => {
      cacheData.qari().catch(() => {});
      cacheData.prefetchAyat(terakhirBaca?.surahId || 1);
    });
    return () => cIC(id);
  }, [terakhirBaca?.surahId]);

  const filteredSurah = (surahs || []).filter(
    (s) =>
      s.name_simple.toLowerCase().includes(q.toLowerCase()) ||
      s.translated_name?.name?.toLowerCase().includes(q.toLowerCase()) ||
      String(s.id) === q.trim()
  );

  return (
    <main className="wrap quran-shell">
      <HeroQuran q={q} setQ={setQ} surahs={surahs} />
      
      <div className="grid list-grid">
        {filteredSurah.map((s) => {
          const arti = s.translated_name?.name;
          const tampilkanArti = arti && arti.toLowerCase() !== s.name_simple.toLowerCase();
          return (
            <Link
              to={`/quran/${s.id}`}
              className="card list-card"
              key={s.id}
              onMouseEnter={() => cacheData.prefetchAyat(s.id)}
              onFocus={() => cacheData.prefetchAyat(s.id)}
              onTouchStart={() => cacheData.prefetchAyat(s.id)}
            >
              <NumberBadge number={s.id} />
              <div className="info">
                <strong className="info-nama">{s.name_simple}</strong>
                {tampilkanArti ? (
                  <span className="info-arti">{arti}</span>
                ) : null}
                <small className="info-sub">
                  {s.verses_count} ayat · {s.revelation_place === "makkah" ? "Makkiyah" : "Madaniyah"}
                </small>
              </div>
              <SurahNameArabic
                number={s.id}
                fallback={namaTashkeel(s.id) || s.name_arabic}
                className="ar"
              />
            </Link>
          );
        })}
      </div>
    </main>
  );
}
