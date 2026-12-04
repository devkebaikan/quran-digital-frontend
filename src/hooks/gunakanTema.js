import { useEffect, useState } from "react";

// Hook reaktif: mengembalikan nilai boolean yang mengikuti preferensi warna sistem
export function useTemaSistem() {
  const [gelap, setGelap] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onGanti = (e) => setGelap(e.matches);
    mq.addEventListener("change", onGanti);
    return () => mq.removeEventListener("change", onGanti);
  }, []);

  return gelap;
}

// Terapkan tema ke document.documentElement (data-tema="gelap"|"terang")
// dipanggil dari layout paling atas
export function useTerapkanTema(pilihan, gelapSistem) {
  useEffect(() => {
    let aktif;
    if (pilihan === "ikuti") aktif = gelapSistem ? "gelap" : "terang";
    else aktif = pilihan;
    document.documentElement.setAttribute("data-tema", aktif);
    return () => {};
  }, [pilihan, gelapSistem]);
}
