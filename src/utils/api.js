// Helper fetch API (tanpa cache, untuk endpoint yang tidak masuk cacheData)
// Pakai /api relatif agar request lewat proxy Vite (dev & preview) dan tidak kena
// CORS. VITE_API_URL tetap dipakai sebagai target proxy; sebagai base URL client
// hanya dipakai bila menunjuk ke backend lain (bukan default lokal).
const envApi = import.meta.env?.VITE_API_URL || "";
const apiLokal = /^https?:\/\/localhost:3000\/?$/.test(envApi);
const API = import.meta.env?.DEV === true || apiLokal ? "" : envApi;

export const BASE_API = API;

export async function apiGet(path, params) {
  const url = new URL(API + path, window.location.origin);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, v);
    }
  }
  const r = await fetch(url.toString());
  if (!r.ok) {
    let pesan = `HTTP ${r.status}`;
    try {
      const j = await r.json();
      if (j.error) pesan = j.error;
    } catch {}
    const e = new Error(pesan);
    e.status = r.status;
    throw e;
  }
  return r.json();
}
