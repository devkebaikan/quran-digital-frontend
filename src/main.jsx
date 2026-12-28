import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";
import "./index.css";
import { PenyediaAplikasi } from "./contexts/Aplikasi";
import { ErrorBoundary } from "./components/ErrorBoundary";
// Impor di awal agar event `beforeinstallprompt` tidak terlewat sebelum
// halaman Pengaturan dibuka.
import "./hooks/useInstallPrompt";
import App from "./App.jsx";

// registerType 'autoUpdate': versi baru langsung aktif dan halaman dimuat ulang.
registerSW({ immediate: true });

// Tangkap uncaught error dan tampilkan di layar jika React gagal start
if (typeof window !== "undefined") {
  const tulisKeLayar = (judul, pesan) => {
    const el = document.getElementById("root");
    if (!el) return;
    el.innerHTML = `
      <div style="padding:24px;font-family:sans-serif;background:#fee2e2;color:#991b1b;min-height:100vh;box-sizing:border-box;">
        <h2 style="margin:0 0 8px 0;">Terjadi Kesalahan (${judul})</h2>
        <pre style="white-space:pre-wrap;word-break:break-word;background:#fff;padding:12px;border-radius:8px;border:1px solid #f87171;">${pesan}</pre>
        <button onclick="location.reload()" style="padding:10px 18px;background:#991b1b;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;">Muat Ulang</button>
      </div>
    `;
  };

  window.addEventListener("error", (e) => {
    console.error("Global window.onerror:", e.error || e.message);
    // Jangan overwrite jika React sudah render child
    const rootEl = document.getElementById("root");
    if (rootEl && rootEl.childElementCount === 0) {
      tulisKeLayar("Script Error", e.error?.stack || e.message);
    }
  });

  window.addEventListener("unhandledrejection", (e) => {
    console.error("Global unhandledrejection:", e.reason);
    const rootEl = document.getElementById("root");
    if (rootEl && rootEl.childElementCount === 0) {
      tulisKeLayar(
        "Promise Ditolak",
        e.reason?.stack || String(e.reason?.message || e.reason)
      );
    }
  });
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <PenyediaAplikasi>
            <App />
          </PenyediaAplikasi>
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>
  );
}
