// Penyimpanan localStorage kecil yang reaktif di tab saat ini dan antar tab.
const EVENT = "quran:storage-sinkron";

export function bacaJson(kunci, fallback) {
  try {
    const mentah = localStorage.getItem(kunci);
    if (mentah === null) return fallback;
    const hasil = JSON.parse(mentah);
    return hasil ?? fallback;
  } catch {
    return fallback;
  }
}

export function tulisJson(kunci, nilai) {
  try {
    localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    /* mode privat / storage penuh: state tetap berjalan di memori */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { kunci } }));
  return nilai;
}

export function pasangSinkron(kunci, terima) {
  const dariTabLain = (e) => {
    if (e.key === kunci) terima();
  };
  const dariTabIni = (e) => {
    if (e.detail?.kunci === kunci) terima();
  };
  window.addEventListener("storage", dariTabLain);
  window.addEventListener(EVENT, dariTabIni);
  return () => {
    window.removeEventListener("storage", dariTabLain);
    window.removeEventListener(EVENT, dariTabIni);
  };
}
