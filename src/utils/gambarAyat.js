// Kartu ayat PNG dibuat dengan Canvas API — tanpa library gambar tambahan.
const FONT_ARAB = '"LPMQ Isep Misbah", "Amiri", serif';
const EMAS = "#e5b25d";

const PALET = {
  gelap: {
    latar: "#0f201d",
    panel: "#16332e",
    teks: "#f8fafc",
    redup: "#b6d3cc",
    garis: "#2b544c",
  },
  terang: {
    latar: "#ffffff",
    panel: "#f5f8f7",
    teks: "#0f172a",
    redup: "#475569",
    garis: "#d7e3df",
  },
  teal: {
    latar: "#0f766e",
    panel: "#115e59",
    teks: "#f0fdfa",
    redup: "#ccfbf1",
    garis: "#5eead4",
  },
};

function persegiBulat(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function potongBaris(ctx, teks, lebarMaks) {
  const kata = String(teks || "")
    .split(/\s+/)
    .filter(Boolean);
  if (kata.length === 0) return [];
  const baris = [];
  let saat = "";
  for (const w of kata) {
    const calon = saat ? `${saat} ${w}` : w;
    if (ctx.measureText(calon).width <= lebarMaks || saat === "") {
      saat = calon;
    } else {
      baris.push(saat);
      saat = w;
    }
  }
  if (saat) baris.push(saat);
  return baris;
}

function susunParagraf(ctx, teks, lebarMaks, tinggiMaks, ukuranAwal, ukuranMin, keluarga, berat) {
  let ukuran = ukuranAwal;
  while (ukuran >= ukuranMin) {
    ctx.font = `${berat} ${ukuran}px ${keluarga}`;
    const baris = potongBaris(ctx, teks, lebarMaks);
    if (baris.length * ukuran * 1.75 <= tinggiMaks) return { ukuran, baris };
    ukuran -= 2;
  }
  ctx.font = `${berat} ${ukuranMin}px ${keluarga}`;
  return { ukuran: ukuranMin, baris: potongBaris(ctx, teks, lebarMaks) };
}

export async function gambarKartuAyat({
  arab = "",
  terjemahan = "",
  referensi = "",
  lebar = 1080,
  tinggi = 1080,
  tema = "gelap",
}) {
  // Font Arab harus siap supaya measureText dan fillText memakai metrik yang sama.
  if (document.fonts?.load) {
    try {
      await document.fonts.load(`48px ${FONT_ARAB}`, arab || "ا");
      await document.fonts.ready;
    } catch {
      // Font gagal dimuat: canvas memakai fallback serif.
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = lebar;
  canvas.height = tinggi;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia");

  const w = PALET[tema] || PALET.gelap;
  const pad = tinggi > lebar ? 96 : 84;
  const x = pad;
  const y = pad;
  const lebarDalam = lebar - pad * 2;
  const tinggiDalam = tinggi - pad * 2;
  const tepi = 40;

  ctx.fillStyle = w.latar;
  ctx.fillRect(0, 0, lebar, tinggi);
  ctx.fillStyle = w.panel;
  persegiBulat(ctx, x, y, lebarDalam, tinggiDalam, 36);
  ctx.fill();

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = EMAS;
  ctx.fillRect(x + tepi, y + 44, 72, 6);
  ctx.fillStyle = w.redup;
  ctx.font = "600 26px system-ui, sans-serif";
  ctx.direction = "ltr";
  ctx.textAlign = "left";
  ctx.fillText("AL-QUR'AN", x + tepi, y + 92);
  ctx.textAlign = "right";
  ctx.fillText(referensi, x + lebarDalam - tepi, y + 92);

  const yArab = y + 148;
  const ruangArab = Math.max(200, tinggiDalam * 0.42);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillStyle = w.teks;
  const arabSusun = susunParagraf(
    ctx,
    arab,
    lebarDalam - tepi * 2,
    ruangArab,
    66,
    36,
    FONT_ARAB,
    "400"
  );
  arabSusun.baris.forEach((baris, i) => {
    ctx.fillText(baris, x + lebarDalam - tepi, yArab + i * arabSusun.ukuran * 1.75);
  });

  const yArti = yArab + Math.max(arabSusun.baris.length, 1) * arabSusun.ukuran * 1.75 + 44;
  const ruangArti = Math.max(120, tinggi - pad - yArti - 150);
  ctx.direction = "ltr";
  ctx.textAlign = "left";
  ctx.fillStyle = w.teks;
  const artiSusun = susunParagraf(
    ctx,
    terjemahan,
    lebarDalam - tepi * 2,
    ruangArti,
    32,
    20,
    "system-ui, sans-serif",
    "400"
  );
  artiSusun.baris.forEach((baris, i) => {
    ctx.fillText(baris, x + tepi, yArti + i * artiSusun.ukuran * 1.65);
  });

  const yKaki = tinggi - pad - 64;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = EMAS;
  ctx.fillRect(x + tepi, yKaki - 34, 72, 4);
  ctx.fillStyle = w.redup;
  ctx.font = "600 24px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(referensi, x + tepi, yKaki);
  ctx.textAlign = "right";
  ctx.fillText("quran", x + lebarDalam - tepi, yKaki);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Gagal membuat PNG");
  return blob;
}

export function unduhGambar(blob, nama) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function salinGambar(blob) {
  if (!window.ClipboardItem || !navigator.clipboard?.write) return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    // Clipboard image tidak didukung/ditolak — caller akan mengunduh.
    return false;
  }
}

// Mengembalikan "tersalin" atau "diunduh" supaya caller bisa memilih toast.
export async function salinAtauUnduh(blob, nama) {
  if (await salinGambar(blob)) return "tersalin";
  unduhGambar(blob, nama);
  return "diunduh";
}
