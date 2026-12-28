import { useCallback, useEffect, useState } from "react";

// Event `beforeinstallprompt` hanya bisa dipakai sekali dan bisa muncul
// sebelum halaman Pengaturan dibuka. Karena itu event disimpan di level modul
// agar tidak hilang, lalu hook cukup berlangganan perubahan.
let promptTersimpan = null;
let terpasangGlobal = false;
const pendengar = new Set();

function beriTahu() {
  pendengar.forEach((cb) => cb());
}

function deteksiIOS() {
  if (typeof navigator === "undefined") return false;
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function deteksiStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    // Tahan mini-infobar bawaan; dialog instalasi dibuka dari tombol Pengaturan.
    e.preventDefault();
    promptTersimpan = e;
    beriTahu();
  });

  window.addEventListener("appinstalled", () => {
    promptTersimpan = null;
    terpasangGlobal = true;
    beriTahu();
  });
}

/**
 * Kelola pemasangan PWA.
 * - Android/Chrome/Edge: memakai event `beforeinstallprompt`.
 * - iOS/Safari: tidak ada event tersebut, jadi tampilkan panduan manual.
 */
export function useInstallPrompt() {
  const [bisaPasang, setBisaPasang] = useState(Boolean(promptTersimpan));
  const [sudahTerpasang, setSudahTerpasang] = useState(
    () => terpasangGlobal || deteksiStandalone()
  );
  const [isIOS] = useState(deteksiIOS);

  useEffect(() => {
    const perbarui = () => {
      setBisaPasang(Boolean(promptTersimpan));
      setSudahTerpasang(terpasangGlobal || deteksiStandalone());
    };

    pendengar.add(perbarui);
    perbarui();

    const media = window.matchMedia?.("(display-mode: standalone)");
    media?.addEventListener?.("change", perbarui);

    return () => {
      pendengar.delete(perbarui);
      media?.removeEventListener?.("change", perbarui);
    };
  }, []);

  const pasang = useCallback(async () => {
    if (!promptTersimpan) return "tidak-tersedia";

    const prompt = promptTersimpan;
    promptTersimpan = null; // event hanya boleh dipakai sekali
    prompt.prompt();

    try {
      const pilihan = await prompt.userChoice;
      return pilihan?.outcome || "dismissed";
    } finally {
      beriTahu();
    }
  }, []);

  return { bisaPasang, sudahTerpasang, isIOS, pasang };
}
