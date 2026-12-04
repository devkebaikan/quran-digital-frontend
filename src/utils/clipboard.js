// Salin teks dengan navigator.clipboard, fallback execCommand untuk browser lama.
export async function salinTeks(teks) {
  const isi = String(teks ?? "");
  if (!isi) return false;

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(isi);
      return true;
    } catch {
      // lanjut ke fallback
    }
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = isi;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, isi.length);
    const berhasil = document.execCommand("copy");
    document.body.removeChild(ta);
    return berhasil;
  } catch {
    return false;
  }
}
