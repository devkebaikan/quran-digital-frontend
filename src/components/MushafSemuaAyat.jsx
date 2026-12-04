import { Fragment, useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { BookmarkCheck, BookmarkPlus, Copy, FilePenLine, Share2, X } from "lucide-react";
import { salinTeks } from "../utils/clipboard";
import { kataDariWords } from "../useSorotanKata.js";
import AyahMarker from "./AyahMarker";

// Hanya tanda waqaf kecil (U+06D6–U+06DC) yang boleh dibungkus terpisah.
// U+06DE (۞ rub el hizb) bukan waqf; harakat lain harus tetap menempel.
const POLA_WAQAF = /^[\u06D6-\u06DC]+$/;

function hanyaWaqaf(teks) {
  return POLA_WAQAF.test(teks);
}

// Buang nomor akhir ayat / simbol ۝ yang mungkin sudah ada di string backend,
// supaya tidak tampil dua kali bersama penanda ayat baru.
function bersihkanTeksAyat(teks) {
  return String(teks || "")
    .replace(/\u06DD[\u0660-\u0669\u06F0-\u06F9]*/g, "")
    .replace(/[\u0660-\u0669\u06F0-\u06F9]+\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Pecah hanya pada spasi. Harakat dan tanda waqaf yang menempel pada huruf
// dasarnya tidak pernah dipisahkan.
function potonganKata(teks) {
  return bersihkanTeksAyat(teks)
    .split(" ")
    .filter(Boolean)
    .map((bagian, i) => (
      <Fragment key={i}>
        {i > 0 ? " " : null}
        {hanyaWaqaf(bagian) ? <span className="waqf">{bagian}</span> : bagian}
      </Fragment>
    ));
}

export default function MushafSemuaAyat({
  surahId,
  _juzId,
  verses,
  suratInfo,
  gayaArabLokal,
  aktifAyat,
  pengaturan,
  isBookmarked,
  dapatCatatan,
  toggleBookmark,
  simpanCatatan,
  hapusCatatan,
  onToast,
  sorotKata,
}) {
  const [aktifVersi, setAktifVersi] = useState(null);
  const [dialogTutup, setDialogTutup] = useState(false);
  const [dialogTafsir, setDialogTafsir] = useState(false);
  // Model Arab mengikuti sumber yang sama dengan mode Per Ayat.
  // Kelas di wadah men-set --font-quran agar bismillah, teks mushaf, dan
  // penanda akhir ayat ikut berubah tanpa font-family terpisah.
  const gayaArab = gayaArabLokal || pengaturan?.gayaArab || "lpmq";
  const kelasModel = gayaArab === "utsmani" ? "arab-utsmani" : "arab-lpmq";
  const containerRef = useRef(null);
  const verseRefs = useRef(new Map());

  const ayatkunci = useCallback(
    (no) => (surahId ? `${surahId}:${no}` : `juz:${no}`),
    [surahId]
  );

  const info = verses.length > 0
    ? { surahId: Number(surahId), surahName: suratInfo?.name_simple || `Surat ${surahId}`, ayatNumber: 1 }
    : null;

  // Sorot ayat aktif saat audio berjalan
  useEffect(() => {
    if (!aktifAyat) return;
    const el = verseRefs.current.get(aktifAyat);
    for (const [, e] of verseRefs.current) e?.classList.remove("mushaf-ayat-sorot");
    if (el) {
      el.classList.add("mushaf-ayat-sorot");
      el.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
  }, [aktifAyat]);

  const aksiRingkas = useCallback(
    (_v) => (e) => {
      e.stopPropagation();
      setAktifVersi(aktifVersi === v.verse_number ? null : v.verse_number);
    },
    [aktifVersi]
  );

  const tutupAksi = useCallback(() => setAktifVersi(null), []);

  const handleCopy = async (teks, label) => {
    const ok = await salinTeks(teks);
    onToast?.(ok ? label : "Gagal menyalin");
    setAktifVersi(null);
  };

  const handleBookmark = () => {
    if (!info) return;
    toggleBookmark?.({ ...info, ayahNumber: aktifVersi ?? 1 });
  };

  const handleNote = () => {
    if (!info) return;
    setDialogTutup(true);
  };

  const handleTafsir = () => {
    if (!info) return;
    setDialogTafsir(true);
  };

  const menuPortal = aktifVersi != null && createPortal(
    <div className="mushaf-aksi-menu" onClick={tutupAksi}>
      <div className="mushaf-aksi-popup" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="mushaf-aksi-item" onClick={() => handleCopy(
          `${verses.find(v => v.verse_number === aktifVersi)?.text_uthmani || ""}\n${
            (verses.find(v => v.verse_number === aktifVersi)?.translations?.[0]?.text || "").replace(/<[^>]*>/g, "")
          }`,
          "Ayat disalin"
        )}>
          <Copy size={15} /> Salin ayat
        </button>
        <button type="button" className="mushaf-aksi-item" onClick={handleTafsir}>
          <FilePenLine size={15} /> Tafsir
        </button>
        <button type="button" className="mushaf-aksi-item" onClick={() => onToast?.("Fitur bagikan segera hadir")}>
          <Share2 size={15} /> Bagikan
        </button>
        <button type="button" className="mushaf-aksi-item" onClick={handleNote}>
          <FilePenLine size={15} /> Catatan
        </button>
        <button type="button" className="mushaf-aksi-item" onClick={handleBookmark}>
          {isBookmarked(info.surahId, aktifVersi ?? 1)
            ? <><BookmarkCheck size={15} /> Hapus bookmark</>
            : <><BookmarkPlus size={15} /> Simpan bookmark</>}
        </button>
      </div>
    </div>,
    document.body
  );

  const tafsirPortal = dialogTafsir && createPortal(
    <div className="mushaf-tafsir-overlay" onClick={() => setDialogTafsir(false)}>
      <div className="mushaf-tafsir-sheet" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="mushaf-tafsir-tutup" onClick={() => setDialogTafsir(false)} aria-label="Tutup">
          <X size={18} />
        </button>
        <h3 className="mushaf-tafsir-judul">
          Tafsir {suratInfo?.name_simple} : {(aktifVersi ?? 1)}
        </h3>
        <p className="mushaf-tafsir-body">Tafsir untuk ayat ini belum tersedia.</p>
      </div>
    </div>,
    document.body
  );

  const teksArab = (t) => t?.replace(/<[^>]*>/g, "") || "";

  const bolehBismillah = !suratInfo
    ? false
    : Number(surahId) !== 1 && Number(surahId) !== 9;

  return (
    <>
      <div ref={containerRef} className={`mushaf-wadah ${kelasModel}`}>
        {/* Header halaman/juz */}
        {(suratInfo?.page_no || suratInfo?.juz_number) && (
          <div className="mushaf-halaman-info">
            {suratInfo?.page_no && <span>Halaman {suratInfo.page_no}</span>}
            {suratInfo?.juz_number && <span>Juz {suratInfo.juz_number}</span>}
            {suratInfo?.hizb && <span>Hizb {suratInfo.hizb}</span>}
          </div>
        )}

        {/* Basmalah */}
        {bolehBismillah && (
          <p className="bismillah" dir="rtl" lang="ar">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
        )}

        {/* Teks Arab menyambung — rendering natural flow, bukan per-baris manual */}
        <p className="mushaf-arab" dir="rtl" lang="ar">
          {verses.map((v) => {
            const k = ayatkunci(v.verse_number);
            const sorot = aktifAyat === k;
            const aktifMenu = aktifVersi === v.verse_number;
            // Per-kata: sorotan audio mengikuti qari (sama seperti mode Per Ayat).
            // Token "end" dari backend tidak dipakai sebagai teks; nomor ayat
            // dirender terpisah sebagai penanda lingkaran.
            const kataList = kataDariWords(v.words);
            return (
              <span
                key={k}
                ref={(el) => { if (el) verseRefs.current.set(k, el); }}
                className={`mushaf-ayat${sorot ? " mushaf-ayat-sorot" : ""}`}
                onClick={aksiRingkas(v)}
                role="button"
                tabIndex={0}
                aria-label={`Ayat ${v.verse_number}`}
              >
                {kataList.length > 0
                  ? kataList.map((w, i) => (
                      <Fragment key={w.position}>
                        <span
                          className={`mushaf-kata${(sorotKata?.kunci === k && sorotKata?.pos === i) ? " mushaf-kata-aktif" : ""}`}
                          data-pos={w.position}
                        >
                          {potonganKata(w.text)}
                        </span>{" "}
                      </Fragment>
                    ))
                  : potonganKata(v.text_uthmani)}
                <AyahMarker number={v.verse_number} />
                {aktifMenu && (
                  <span className="mushaf-aktif-indicator" aria-hidden="true">●</span>
                )}
              </span>
            );
          })}
        </p>

        {/* Terjemahan opsional */}
        {pengaturan?.tampilkanTerjemahan !== false && verses.length > 0 && (
          <div className="mushaf-arti-wrap">
            {verses.map((v) => (
              <p key={ayatkunci(v.verse_number)} className="mushaf-arti-ayat">
                <span className="mushaf-arti-no">{v.verse_number}</span>
                <span className="mushaf-arti-teks">
                  {teksArab(v.translations?.[0]?.text)}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>

      {menuPortal}
      {tafsirPortal}
      {dialogTutup && (
        <DialogCatatanMushaf
          surahId={info?.surahId}
          ayahNumber={aktifVersi ?? 1}
          surahName={info?.surahName}
          nilaiAwal={(dapatCatatan?.(info?.surahId, aktifVersi ?? 1))?.text || ""}
          onSimpan={simpanCatatan}
          onHapus={hapusCatatan}
          onToast={onToast}
          tutup={() => { setDialogTutup(false); setAktifVersi(null); }}
        />
      )}
    </>
  );
}

function DialogCatatanMushaf({ surahId, ayahNumber, surahName, nilaiAwal, onSimpan, onHapus, onToast, tutup }) {
  const [teks, setTeks] = useState(nilaiAwal);
  const [konfirm, setKonfirm] = useState(false);

  const judul = `QS. ${surahName} : ${ayahNumber}`;

  const simpan = () => {
    if (!teks.trim()) { setKonfirm(true); return; }
    onSimpan?.({ surahId, ayahNumber, text: teks });
    onToast?.("Catatan disimpan");
    tutup();
  };

  const hapus = () => {
    onHapus?.({ surahId, ayahNumber });
    onToast?.("Catatan dihapus");
    tutup();
  };

  return createPortal(
    <div className="mushaf-catatan-overlay" onClick={tutup}>
      <div className="mushaf-catatan-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="mushaf-catatan-kepala">
          <div>
            <h2>Catat Ayat</h2>
            <p>{judul}</p>
          </div>
          <button type="button" className="mushaf-ikon-tutup" onClick={tutup} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        <label className="mushaf-catatan-label">Catatan</label>
        <textarea
          className="mushaf-catatan-textarea"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder="Tulis catatan..."
          rows={5}
        />
        <div className="mushaf-catatan-aksi">
          {nilaiAwal && (
            <button type="button" className="mushaf-btn-hapus" onClick={konfirm ? hapus : () => setKonfirm(true)}>
              Hapus
            </button>
          )}
          <button type="button" className="mushaf-btn-simpan" onClick={simpan}>
            Simpan
          </button>
        </div>
        {konfirm && (
          <div className="mushaf-catatan-konfirm">
            <p>Hapus catatan ini?</p>
            <div className="mushaf-catatan-konfirm-aksi">
              <button type="button" onClick={() => setKonfirm(false)}>Batal</button>
              <button type="button" onClick={hapus}>Hapus</button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
