// Fetch daftar & detail doa dari EQuran.id.
const EQURAN_BASE = "https://equran.id/api";

let doaListCache = null; // cache in-memory selama satu session

export async function getDoaList() {
  if (doaListCache) return Promise.resolve(doaListCache);

  const res = await fetch(`${EQURAN_BASE}/doa`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.status !== "success") throw new Error("Respons tidak valid");
  doaListCache = json.data;
  return json.data;
}

export async function getDoaById(id) {
  const res = await fetch(`${EQURAN_BASE}/doa/${id}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.status !== "success") throw new Error("Respons tidak valid");
  return json.data;
}

