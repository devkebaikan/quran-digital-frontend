import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "public/icons/logo-utama.jpg");
const OUT = path.join(ROOT, "public/icons");

// 'symbol' = hanya kaligrafi dan buku (lebih besar dan jelas); 'full' = termasuk teks QUR'AN ALFILAHA
const ICON_CONTENT = "symbol";
const CORNER_RADIUS = 0.2237; // radius sudut sebagai rasio terhadap ukuran kanvas

// Ambang selisih warna terhadap BG agar noise JPEG tidak ikut terhitung.
const COLOR_THRESHOLD = 40;

function toHex({ r, g, b }) {
  return (
    "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")
  ).toUpperCase();
}

function colorDist(r, g, b, bg) {
  const dr = r - bg.r;
  const dg = g - bg.g;
  const db = b - bg.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

async function readRaw(imagePath) {
  // Pertahankan alpha: ikon "any" punya sudut transparan. Piksel transparan
  // tidak boleh dianggap konten (kalau di-removeAlpha, sudut jadi hitam).
  const { data, info } = await sharp(imagePath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
}

async function sampleCornerBg(imagePath) {
  // Rata-rata beberapa piksel di pojok (bukan satu piksel saja).
  const { data, width, height, channels } = await readRaw(imagePath);
  const patch = 12;
  const corners = [
    [0, 0],
    [width - patch, 0],
    [0, height - patch],
    [width - patch, height - patch],
  ];
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (const [sx, sy] of corners) {
    for (let y = sy; y < sy + patch; y++) {
      for (let x = sx; x < sx + patch; x++) {
        const i = (y * width + x) * channels;
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        n++;
      }
    }
  }
  return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) };
}

function isContentPixel(data, width, channels, x, y, bg, threshold = COLOR_THRESHOLD) {
  const i = (y * width + x) * channels;
  // Piksel transparan (alpha 0) bukan konten, misalnya sudut rounded ikon "any".
  if (channels === 4 && data[i + 3] === 0) return false;
  return colorDist(data[i], data[i + 1], data[i + 2], bg) > threshold;
}

/**
 * Bbox konten (piksel berbeda dari BG) dalam suatu region.
 * region: { left, top, width, height } dalam koordinat gambar sumber.
 */
function bboxInRegion(raw, region, bg, threshold = COLOR_THRESHOLD) {
  const { data, width, channels } = raw;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  const xEnd = region.left + region.width;
  const yEnd = region.top + region.height;
  for (let y = region.top; y < yEnd; y++) {
    for (let x = region.left; x < xEnd; x++) {
      if (isContentPixel(data, width, channels, x, y, bg, threshold)) {
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < x0 || y1 < y0) {
    throw new Error(`bbox kosong pada region ${JSON.stringify(region)}`);
  }
  return { x0, y0, x1, y1, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

/**
 * Cari batas bawah lambang (kaligrafi+buku) secara otomatis.
 * Cari baris kosong (semua piksel = BG) pertama setelah konten lambang
 * di area atas (~72% tinggi).
 */
function findEmblemBottom(raw, bg, threshold = COLOR_THRESHOLD) {
  const { data, width, height, channels } = raw;
  const maxScanY = Math.floor(height * 0.72);
  const minGap = 6;

  let seenContent = false;
  let gapStart = -1;
  let firstGapAfterContent = -1;

  for (let y = 0; y < maxScanY; y++) {
    let rowHasContent = false;
    for (let x = 0; x < width; x++) {
      if (isContentPixel(data, width, channels, x, y, bg, threshold)) {
        rowHasContent = true;
        break;
      }
    }
    if (rowHasContent) {
      seenContent = true;
      gapStart = -1;
    } else if (seenContent) {
      if (gapStart === -1) gapStart = y;
      const gapLen = y - gapStart + 1;
      if (gapLen >= minGap) {
        firstGapAfterContent = gapStart;
        break;
      }
    }
  }
  return firstGapAfterContent === -1 ? maxScanY : firstGapAfterContent;
}

function clampRegion(region, width, height) {
  const left = Math.max(0, Math.min(region.left, width - 1));
  const top = Math.max(0, Math.min(region.top, height - 1));
  const right = Math.max(left + 1, Math.min(region.left + region.width, width));
  const bottom = Math.max(top + 1, Math.min(region.top + region.height, height));
  return { left, top, width: right - left, height: bottom - top };
}

function centerOffset(canvas, content) {
  return Math.round((canvas - content) / 2);
}

function contentRatioFor(kind) {
  // any/apple: symbol 76%, full 88%. favicon: 84% (selalu lambang). maskable dihitung dinamis.
  if (kind === "favicon") return 0.84;
  if (kind === "any" || kind === "apple") return ICON_CONTENT === "symbol" ? 0.76 : 0.88;
  return 0.88;
}

async function renderIcon(sourcePath, box, canvasSize, contentRatio, bg, outName) {
  const scale = (canvasSize * contentRatio) / Math.max(box.width, box.height);
  const contentW = Math.max(1, Math.round(box.width * scale));
  const contentH = Math.max(1, Math.round(box.height * scale));
  const resized = await sharp(sourcePath)
    .extract({ left: box.x0, top: box.y0, width: box.width, height: box.height })
    .resize(contentW, contentH, { fit: "fill" })
    .png()
    .toBuffer();

  const left = centerOffset(canvasSize, contentW);
  const top = centerOffset(canvasSize, contentH);
  const buf = await sharp({
    create: { width: canvasSize, height: canvasSize, channels: 3, background: bg },
  })
    .composite([{ input: resized, left, top }])
    .png()
    .toBuffer();

  await fs.writeFile(path.join(OUT, outName), buf);
  return { outName, canvasSize, contentW, contentH, left, top, box };
}

async function applyRoundedCorners(fileName, size, bg) {
  const r = Math.round(size * CORNER_RADIUS);
  const svg = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${size}" height="${size}" rx="${r}" ry="${r}" fill="#fff"/></svg>`
  );
  const input = await fs.readFile(path.join(OUT, fileName));
  const out = await sharp(input)
    .ensureAlpha()
    .composite([{ input: svg, blend: "dest-in" }])
    .png()
    .toBuffer();
  await fs.writeFile(path.join(OUT, fileName), out);
  return r;
}

function pointInsideRoundedRect(x, y, size, r) {
  // x,y dalam koordinat piksel (0-based), uji terhadap persegi rounded.
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  const inLeft = x < r;
  const inRight = x >= size - r;
  const inTop = y < r;
  const inBottom = y >= size - r;
  if (!(inLeft || inRight) || !(inTop || inBottom)) return true; // bukan di pojok
  const cx = inLeft ? r - 0.5 : size - r - 0.5;
  const cy = inTop ? r - 0.5 : size - r - 0.5;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function maxContentDistanceForMaskable(raw, box, bg, threshold = COLOR_THRESHOLD) {
  const { data, width, channels } = raw;
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  let maxDist = 0;
  for (let y = box.y0; y <= box.y1; y++) {
    for (let x = box.x0; x <= box.x1; x++) {
      if (isContentPixel(data, width, channels, x, y, bg, threshold)) {
        const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
        if (d > maxDist) maxDist = d;
      }
    }
  }
  return { maxDist, cx, cy };
}

async function renderMaskable(sourcePath, raw, box, canvasSize, bg, outName) {
  const safeR = canvasSize * 0.4;
  const { maxDist } = maxContentDistanceForMaskable(raw, box, bg, COLOR_THRESHOLD);
  if (maxDist <= 0) throw new Error(`Tidak ada konten terdeteksi untuk maskable ${outName}`);

  const scaleMax = safeR / maxDist;
  const scale = scaleMax * 0.97;
  const contentW = Math.max(1, Math.round(box.width * scale));
  const contentH = Math.max(1, Math.round(box.height * scale));

  const resized = await sharp(sourcePath)
    .extract({ left: box.x0, top: box.y0, width: box.width, height: box.height })
    .resize(contentW, contentH, { fit: "fill" })
    .png()
    .toBuffer();

  const left = centerOffset(canvasSize, contentW);
  const top = centerOffset(canvasSize, contentH);

  const buf = await sharp({
    create: { width: canvasSize, height: canvasSize, channels: 3, background: bg },
  })
    .composite([{ input: resized, left, top }])
    .png()
    .toBuffer();

  await fs.writeFile(path.join(OUT, outName), buf);
  return { outName, canvasSize, contentW, contentH, left, top, scale, scaleMax, safeR, box };
}
async function analyzeIcon(fileName, bg, threshold = COLOR_THRESHOLD) {
  const file = path.join(OUT, fileName);
  const raw = await readRaw(file);
  const { data, width, height, channels } = raw;

  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  let maxDist = 0;
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (isContentPixel(data, width, channels, x, y, bg, threshold)) {
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
        const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
        if (d > maxDist) maxDist = d;
      }
    }
  }
  if (x1 < x0) throw new Error(`Ikon ${fileName} tidak memiliki konten terdeteksi`);
  return {
    fileName,
    canvas: width,
    bbox: { x0, y0, x1, y1, width: x1 - x0 + 1, height: y1 - y0 + 1 },
    marginLeft: x0,
    marginRight: width - 1 - x1,
    marginTop: y0,
    marginBottom: height - 1 - y1,
    diffH: Math.abs(x0 - (width - 1 - x1)),
    diffV: Math.abs(y0 - (height - 1 - y1)),
    maxDistFromCenter: maxDist,
  };
}

async function getAlphaAt(fileName, x, y) {
  const { data, info } = await sharp(path.join(OUT, fileName))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const i = (y * info.width + x) * info.channels;
  return data[i + 3];
}

async function verifyRoundedCorners(fileName) {
  const meta = await sharp(path.join(OUT, fileName)).metadata();
  const w = meta.width;
  const h = meta.height;
  const corners = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
  ];
  const center = [Math.floor(w / 2), Math.floor(h / 2)];
  const cornerAlphas = [];
  for (const [x, y] of corners) cornerAlphas.push(await getAlphaAt(fileName, x, y));
  const centerAlpha = await getAlphaAt(fileName, center[0], center[1]);
  return { corners, cornerAlphas, center, centerAlpha };
}

async function verifyContentInsideRoundedRect(fileName, bg, threshold = COLOR_THRESHOLD) {
  const { data, info } = await sharp(path.join(OUT, fileName)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const r = Math.round(width * CORNER_RADIUS);
  let outside = 0;
  let first = null;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      const alpha = data[i + 3];
      if (alpha === 0) continue;
      // Hanya piksel konten (logo, berbeda dari BG) yang wajib di dalam rounded-rect.
      // Piksel tepi mask berwarna BG (anti-alias) sengaja dibiarkan.
      const isContent = colorDist(data[i], data[i + 1], data[i + 2], bg) > threshold;
      if (isContent && !pointInsideRoundedRect(x, y, width, r)) {
        outside++;
        if (!first) first = { x, y, alpha, content: true };
      }
    }
  }
  return { ok: outside === 0, outside, first, radius: r };
}

function printReport(report, extra = "") {
  const ok = report.diffH <= 1 && report.diffV <= 1;
  console.log(
    `${ok ? "OK" : "TIDAK SIMETRIS"} ${report.fileName} (${report.canvas}x${report.canvas})` +
      ` | margin L=${report.marginLeft} R=${report.marginRight} T=${report.marginTop} B=${report.marginBottom}` +
      ` | selisih H=${report.diffH} V=${report.diffV}` +
      (extra ? ` | ${extra}` : "")
  );
  return ok;
}
function makeIco(images) {
  const count = images.length;
  const headerSize = 6;
  const dirSize = 16;
  let offset = headerSize + dirSize * count;
  const parts = [];
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  parts.push(header);
  const entries = [];
  for (const img of images) {
    const entry = Buffer.alloc(dirSize);
    entry.writeUInt8(img.size === 256 ? 0 : img.size, 0);
    entry.writeUInt8(img.size === 256 ? 0 : img.size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(img.png.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += img.png.length;
  }
  parts.push(...entries);
  for (const img of images) parts.push(img.png);
  return Buffer.concat(parts);
}

async function renderFaviconSet(sourcePath, emblemBox, bg) {
  // Favicon: TIDAK DIUBAH perilakunya (lambang saja, 84%, persegi, tanpa rounding).
  const sizes = [16, 32, 48];
  const results = [];
  for (const size of sizes) {
    const r = await renderIcon(sourcePath, emblemBox, size, 0.84, bg, `favicon-v2-${size}.png`);
    results.push(r);
  }
  const pngs = [];
  for (const size of [16, 32, 48]) {
    const buf = await fs.readFile(path.join(OUT, `favicon-v2-${size}.png`));
    pngs.push({ size, png: buf });
  }
  const ico = makeIco(pngs);
  await fs.writeFile(path.join(OUT, "favicon-v2.ico"), ico);
  console.log("tulis favicon-v2.ico (16,32,48)");
  return results;
}

async function makePreview(files) {
  // Pratinjau: semua ikon berderet di atas latar abu-abu gelap, supaya sudut transparan terlihat.
  const entries = [];
  for (const name of files) {
    const p = path.join(OUT, name);
    try {
      const meta = await sharp(p).metadata();
      entries.push({ name, path: p, width: meta.width, height: meta.height });
    } catch {
      // skip
    }
  }
  if (entries.length === 0) return;

  const pad = 24;
  const labelH = 22;
  const maxH = Math.max(...entries.map((e) => e.height));
  const totalW = entries.reduce((s, e) => s + e.width, 0) + pad * (entries.length + 1);
  const totalH = pad + maxH + labelH + pad;

  const composites = [];
  let x = pad;
  for (const e of entries) {
    const top = pad + (maxH - e.height);
    composites.push({ input: e.path, left: x, top });
    const label = Buffer.from(
      `<svg width="${e.width}" height="${labelH}" xmlns="http://www.w3.org/2000/svg"><text x="${Math.floor(e.width / 2)}" y="15" font-size="10" text-anchor="middle" fill="#f3f4f6" font-family="sans-serif">${e.name.replace("favicon-v2-", "fav-").replace("icon-", "i-").replace("apple-touch-icon", "apple")}</text></svg>`
    );
    composites.push({ input: label, left: x, top: pad + maxH + 2 });
    x += e.width + pad;
  }

  const out = await sharp({
    create: { width: totalW, height: totalH, channels: 4, background: { r: 55, g: 65, b: 81, alpha: 1 } },
  })
    .composite(composites)
    .png()
    .toBuffer();
  await fs.writeFile(path.join(OUT, "_preview.png"), out);
  console.log("tulis _preview.png (latar abu-abu gelap)");
}

async function main() {
  const meta = await sharp(SRC).metadata();
  if (!meta.width || !meta.height) throw new Error("Metadata sumber tidak terbaca");
  const sourceMeta = { width: meta.width, height: meta.height };
  console.log("sumber:", SRC);
  console.log("ukuran sumber:", sourceMeta.width, "x", sourceMeta.height, "format:", meta.format);
  console.log("ICON_CONTENT:", ICON_CONTENT, "| CORNER_RADIUS:", CORNER_RADIUS);

  const bg = await sampleCornerBg(SRC);
  const bgHex = toHex(bg);
  console.log("warna BG (rata-rata pojok):", bg, "=>", bgHex);

  const raw = await readRaw(SRC);

  // LOGO PENUH: bbox seluruh gambar.
  const fullBox = bboxInRegion(raw, { left: 0, top: 0, width: sourceMeta.width, height: sourceMeta.height }, bg, COLOR_THRESHOLD);
  console.log("bbox LOGO PENUH:", fullBox);

  // LAMBANG SAJA: atas ~72%, potong di baris kosong pertama setelah buku.
  const emblemBottom = findEmblemBottom(raw, bg, COLOR_THRESHOLD);
  const emblemRegion = clampRegion(
    { left: 0, top: 0, width: sourceMeta.width, height: emblemBottom },
    sourceMeta.width,
    sourceMeta.height
  );
  const emblemBox = bboxInRegion(raw, emblemRegion, bg, COLOR_THRESHOLD);
  console.log("batas bawah lambang (baris kosong): y =", emblemBottom);
  console.log("bbox LAMBANG SAJA:", emblemBox);

  const contentBox = ICON_CONTENT === "full" ? fullBox : emblemBox;
  console.log("konten dipakai:", ICON_CONTENT, contentBox);

  // favicon (16,32,48,ico): TIDAK DIUBAH (lambang saja, 84%).
  console.log("\n-- favicon (lambang saja, 84%, tidak diubah) --");
  await renderFaviconSet(SRC, emblemBox, bg);

  // icon any (192,512): rounded corners, transparan di sudut.
  console.log("\n-- icon any (rounded, transparan sudut) --");
  const anyRatio = contentRatioFor("any");
  for (const size of [192, 512]) {
    const name = `icon-${size}.png`;
    const r = await renderIcon(SRC, contentBox, size, anyRatio, bg, name);
    const radiusPx = await applyRoundedCorners(name, size, bg);
    console.log(`tulis ${name} (${size}x${size}) konten=${r.contentW}x${r.contentH} ratio=${anyRatio} cornerR=${radiusPx}px`);
  }

  // apple-touch 180: persegi, tanpa transparansi.
  console.log("\n-- apple-touch (persegi, tanpa transparansi) --");
  const appleRatio = contentRatioFor("apple");
  const apple = await renderIcon(SRC, contentBox, 180, appleRatio, bg, "apple-touch-icon.png");
  console.log(`tulis apple-touch-icon.png (180x180) konten=${apple.contentW}x${apple.contentH} ratio=${appleRatio}`);

  // maskable: persegi penuh, tanpa rounding, tanpa transparansi, safe zone 40%.
  console.log("\n-- icon maskable (persegi penuh, safe zone 40%, x0.97) --");
  for (const size of [192, 512]) {
    const name = `icon-maskable-${size}.png`;
    const m = await renderMaskable(SRC, raw, contentBox, size, bg, name);
    console.log(`tulis ${name} konten=${m.contentW}x${m.contentH} scale=${m.scale.toFixed(6)} (max=${m.scaleMax.toFixed(6)}) safeR=${m.safeR}px`);
  }

  // Verifikasi otomatis.
  console.log("\n-- verifikasi --");
  let failed = false;

  // any icons: alpha pojok/center + margin + inside rounded rect
  for (const name of ["icon-192.png", "icon-512.png"]) {
    const alpha = await verifyRoundedCorners(name);
    console.log(
      `${name} alpha pojok=[${alpha.cornerAlphas.join(",")}] (harus 0) | alpha tengah=${alpha.centerAlpha} (harus 255)`
    );
    if (alpha.cornerAlphas.some((a) => a !== 0)) {
      failed = true;
      console.error(`ERROR: ${name} pojok tidak transparan.`);
    }
    if (alpha.centerAlpha !== 255) {
      failed = true;
      console.error(`ERROR: ${name} titik tengah tidak 255.`);
    }
    const inside = await verifyContentInsideRoundedRect(name, bg, COLOR_THRESHOLD);
    console.log(`  rounded-rect check: radius=${inside.radius}px outsidePixels=${inside.outside}${inside.first ? ` first=${JSON.stringify(inside.first)}` : ""}`);
    if (!inside.ok) {
      failed = true;
      console.error(`ERROR: ${name} ada piksel konten/terlihat di luar rounded-rect.`);
    }

    const report = await analyzeIcon(name, bg, COLOR_THRESHOLD);
    const ok = printReport(report, "margin simetris");
    if (!ok) {
      failed = true;
      console.error(`ERROR: ${name} margin tidak simetris (selisih > 1 px).`);
    }
    const minMarginPct = Math.min(report.marginLeft, report.marginRight, report.marginTop, report.marginBottom) / report.canvas;
    console.log(`  margin minimum=${(minMarginPct * 100).toFixed(2)}% (harus >= 8%)`);
    if (minMarginPct < 0.08 - 0.001) {
      failed = true;
      console.error(`ERROR: ${name} margin kurang dari 8%.`);
    }
  }

  // apple-touch: margin simetris
  {
    const name = "apple-touch-icon.png";
    const report = await analyzeIcon(name, bg, COLOR_THRESHOLD);
    const ok = printReport(report, "margin simetris");
    if (!ok) { failed = true; console.error(`ERROR: ${name} margin tidak simetris.`); }
  }

  // maskable: margin + safe zone circle
  for (const name of ["icon-maskable-192.png", "icon-maskable-512.png"]) {
    const report = await analyzeIcon(name, bg, COLOR_THRESHOLD);
    const safeR = report.canvas * 0.4;
    const ok = printReport(report, `maxDist=${report.maxDistFromCenter.toFixed(2)}px safeR=${safeR.toFixed(2)}px`);
    if (!ok) { failed = true; console.error(`ERROR: ${name} margin tidak simetris.`); }
    if (report.maxDistFromCenter > safeR) {
      failed = true;
      console.error(`ERROR: ${name} keluar safe zone maskable (${report.maxDistFromCenter.toFixed(2)}px > ${safeR.toFixed(2)}px).`);
    }
  }

  // favicon sanity (tidak diubah perilaku, tetap dicek margin)
  for (const name of ["favicon-v2-16.png", "favicon-v2-32.png", "favicon-v2-48.png"]) {
    const report = await analyzeIcon(name, bg, COLOR_THRESHOLD);
    const ok = printReport(report, "favicon");
    if (!ok) { failed = true; console.error(`ERROR: ${name} margin tidak simetris.`); }
  }

  await makePreview([
    "favicon-v2-16.png",
    "favicon-v2-32.png",
    "favicon-v2-48.png",
    "apple-touch-icon.png",
    "icon-192.png",
    "icon-512.png",
    "icon-maskable-192.png",
    "icon-maskable-512.png",
  ]);

  if (failed) throw new Error("Verifikasi ikon gagal. Lihat ringkasan di atas.");

  console.log("\nSelesai. BG =", bgHex);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
