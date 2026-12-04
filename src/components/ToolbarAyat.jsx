import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Copy,
  FilePenLine,
  Link2,
  MoreHorizontal,
  Pause,
  Play,
  Share2,
} from "lucide-react";
import { salinTeks } from "../utils/clipboard";
import DialogBagikanAyat from "./DialogBagikanAyat";
import DialogCatatanAyat from "./DialogCatatanAyat";
import NumberBadge from "./NumberBadge";

const ITEM = "role=menuitem";

export default function ToolbarAyat({
  surahId,
  ayahNumber,
  surahName,
  arab,
  terjemahan,
  diputar = false,
  penghitung = null,
  bisaPutar = false,
  bookmarked = false,
  adaCatatan = false,
  catatanAwal = "",
  bisaPutarDariAyat = false,
  onPlay,
  onToggleBookmark,
  onPlaySampaiAkhir,
  onSimpanCatatan,
  onHapusCatatan,
  onTafsir,
  onToast,
}) {
  const [menuBuka, setMenuBuka] = useState(false);
  const [dialogCatatan, setDialogCatatan] = useState(false);
  const [dialogBagikan, setDialogBagikan] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const bagikanRef = useRef(null);
  const [posisiMenu, setPosisiMenu] = useState(null);

  const judul = `QS. ${surahName}: ${ayahNumber}`;
  const isiAyat = `${arab || ""}\n${terjemahan || ""}\n(${judul})`;
  const urlAyat = new URL(`/quran/${surahId}?ayat=${ayahNumber}`, window.location.origin).toString();

  // Hitung posisi menu (fixed, clamp ke viewport) dari trigger.
  const hitungPosisiMenu = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const margin = 8;
    const lebar = 240;
    let left = Math.min(Math.max(margin, r.left), Math.max(margin, window.innerWidth - margin - lebar));
    const tinggiEstimasi = 260;
    let top;
    let keAtas = false;
    if (window.innerHeight - r.bottom < tinggiEstimasi && r.top > tinggiEstimasi) {
      keAtas = true;
    }
    if (keAtas) {
      const bottom = Math.max(margin, window.innerHeight - r.top + 6);
      setPosisiMenu({ top: "auto", bottom, left, keAtas });
    } else {
      top = Math.max(margin, r.bottom + 6);
      setPosisiMenu({ top, bottom: "auto", left, keAtas });
    }
  }, []);

  const tutupMenu = (kembalikanFokus = true) => {
    setMenuBuka(false);
    if (kembalikanFokus) triggerRef.current?.focus();
  };

  const bukaMenu = () => {
    hitungPosisiMenu();
    setMenuBuka((buka) => !buka);
  };

  // Re-posisi saat scroll/resize/rotasi; tutup bila trigger keluar viewport.
  useEffect(() => {
    if (!menuBuka) return;
    const perbarui = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (r && (r.bottom <= 0 || r.top >= window.innerHeight)) {
        setMenuBuka(false);
        return;
      }
      hitungPosisiMenu();
    };
    const vv = window.visualViewport;
    window.addEventListener("scroll", perbarui, true);
    window.addEventListener("resize", perbarui);
    vv?.addEventListener?.("resize", perbarui);
    vv?.addEventListener?.("scroll", perbarui);
    return () => {
      window.removeEventListener("scroll", perbarui, true);
      window.removeEventListener("resize", perbarui);
      vv?.removeEventListener?.("resize", perbarui);
      vv?.removeEventListener?.("scroll", perbarui);
    };
  }, [menuBuka, hitungPosisiMenu]);

  useEffect(() => {
    if (!menuBuka) return;
    menuRef.current?.querySelector(`[${ITEM}]`)?.focus();
    const diLuar = (e) => {
      if (menuRef.current?.contains(e.target) || triggerRef.current?.contains(e.target)) return;
      tutupMenu(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        tutupMenu();
        return;
      }
      if (e.key === "Tab") {
        tutupMenu(false);
        return;
      }
      const item = [...(menuRef.current?.querySelectorAll(`[${ITEM}]`) || [])];
      if (item.length === 0) return;
      const posisi = item.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const langkah = e.key === "ArrowDown" ? 1 : -1;
        item[(posisi + langkah + item.length) % item.length].focus();
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        item[e.key === "Home" ? 0 : item.length - 1].focus();
      }
    };
    document.addEventListener("pointerdown", diLuar);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", diLuar);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [menuBuka]);

  const salinDanLapor = async (teks, pesan) => {
    const berhasil = await salinTeks(teks);
    onToast?.(berhasil ? pesan : "Gagal menyalin");
  };

  const jalankan = (fn) => (e) => {
    e.stopPropagation();
    tutupMenu(false);
    fn();
  };

  const bukaBagikan = () => setDialogBagikan(true);
  const tutupBagikan = () => {
    setDialogBagikan(false);
    window.requestAnimationFrame(() => bagikanRef.current?.focus());
  };

  const tombolKelas = "ayat-tool-btn";

  const menuPortal =
    menuBuka &&
    posisiMenu &&
    createPortal(
      <div
        ref={menuRef}
        className={`ayat-menu${posisiMenu.keAtas ? " ke-atas" : ""}`}
        role="menu"
        aria-label="Opsi lainnya"
        style={{
          top: posisiMenu.top,
          bottom: posisiMenu.bottom,
          left: posisiMenu.left,
          width: 240,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          role="menuitem"
          className="ayat-menu-compact"
          onClick={jalankan(() => salinDanLapor(isiAyat, "Ayat disalin"))}
        >
          <Copy size={15} aria-hidden="true" /> Salin ayat
        </button>
        <button
          type="button"
          role="menuitem"
          className="ayat-menu-compact"
          onClick={jalankan(bukaBagikan)}
        >
          <Share2 size={15} aria-hidden="true" /> Bagikan
        </button>
        <button
          type="button"
          role="menuitem"
          className="ayat-menu-compact"
          onClick={jalankan(() => setDialogCatatan(true))}
        >
          <FilePenLine size={15} aria-hidden="true" /> Tulis catatan
        </button>
        {onTafsir && (
          <button
            type="button"
            role="menuitem"
            onClick={jalankan(onTafsir)}
          >
            <BookOpen size={15} aria-hidden="true" /> Tafsir
          </button>
        )}
        <button
          type="button"
          role="menuitem"
          onClick={jalankan(() => salinDanLapor(arab || "", "Ayat disalin"))}
        >
          <Copy size={15} aria-hidden="true" /> Salin teks Arab saja
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={jalankan(() => salinDanLapor(terjemahan || "", "Ayat disalin"))}
        >
          <Copy size={15} aria-hidden="true" /> Salin terjemahan saja
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={jalankan(() => salinDanLapor(urlAyat, "Tautan disalin"))}
        >
          <Link2 size={15} aria-hidden="true" /> Salin tautan ayat
        </button>
        {bisaPutarDariAyat && (
          <button
            type="button"
            role="menuitem"
            onClick={jalankan(() => onPlaySampaiAkhir?.())}
          >
            <Play size={15} aria-hidden="true" /> Putar dari ayat ini sampai akhir surat
          </button>
        )}
      </div>,
      document.body
    );

  return (
    <div className="ayat-toolbar" onClick={(e) => e.stopPropagation()}>
      <div className="ayat-toolbar-kiri">
        <NumberBadge number={ayahNumber} kecil />
        <span className="ayat-ref" aria-label={`Surat ${surahId}, ayat ${ayahNumber}`}>
          {surahId}:{ayahNumber}
        </span>
        {penghitung && (
          <span className="ayat-ulang" title="Pengulangan ayat" aria-label={`Pengulangan ${penghitung}`}>
            {penghitung}
          </span>
        )}
        <button
          type="button"
          className={`${tombolKelas}${diputar ? " diputar" : ""}`}
          aria-label={diputar ? "Jeda" : "Putar"}
          title={diputar ? "Jeda" : "Putar"}
          aria-disabled={!bisaPutar || undefined}
          disabled={!bisaPutar}
          onClick={(e) => {
            e.stopPropagation();
            onPlay?.();
          }}
        >
          {diputar ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>
        <button
          type="button"
          className={`${tombolKelas}${bookmarked ? " bookmarked" : ""}`}
          aria-label={bookmarked ? "Hapus bookmark" : "Simpan bookmark"}
          title={bookmarked ? "Hapus bookmark" : "Simpan bookmark"}
          aria-pressed={bookmarked}
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark?.();
          }}
        >
          {bookmarked ? (
            <BookmarkCheck size={18} aria-hidden="true" />
          ) : (
            <BookmarkPlus size={18} aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="ayat-toolbar-kanan">
        <button
          type="button"
          className={`${tombolKelas} ayat-aksi-lengkap`}
          aria-label="Salin ayat"
          title="Salin ayat"
          onClick={(e) => {
            e.stopPropagation();
            salinDanLapor(isiAyat, "Ayat disalin");
          }}
        >
          <Copy size={18} aria-hidden="true" />
        </button>
        <button
          ref={bagikanRef}
          type="button"
          className={`${tombolKelas} ayat-aksi-lengkap`}
          aria-label="Bagikan"
          title="Bagikan"
          onClick={(e) => {
            e.stopPropagation();
            bukaBagikan();
          }}
        >
          <Share2 size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`${tombolKelas} ayat-aksi-lengkap${adaCatatan ? " bercatatan" : ""}`}
          aria-label="Tulis catatan"
          title="Tulis catatan"
          onClick={(e) => {
            e.stopPropagation();
            setDialogCatatan(true);
          }}
        >
          <FilePenLine size={18} aria-hidden="true" />
          {adaCatatan && <span className="ayat-titik-catatan" aria-hidden="true" />}
        </button>
        {onTafsir && (
          <button
            type="button"
            className={`${tombolKelas} ayat-aksi-lengkap`}
            aria-label="Tafsir"
            title="Tafsir"
            onClick={(e) => {
              e.stopPropagation();
              onTafsir();
            }}
          >
            <BookOpen size={18} aria-hidden="true" />
          </button>
        )}

        <div className="ayat-menu-wadah">
          <button
            ref={triggerRef}
            type="button"
            className={`${tombolKelas}${menuBuka ? " menu-buka" : ""}`}
            aria-label="Lainnya"
            title="Lainnya"
            aria-haspopup="menu"
            aria-expanded={menuBuka}
            onClick={(e) => {
              e.stopPropagation();
              bukaMenu();
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && !menuBuka) {
                e.preventDefault();
                bukaMenu();
              }
            }}
          >
            <MoreHorizontal size={19} aria-hidden="true" />
          </button>
        </div>
        {menuPortal}
      </div>

      {dialogBagikan && (
        <DialogBagikanAyat
          surahId={surahId}
          ayahNumber={ayahNumber}
          surahName={surahName}
          arab={arab}
          terjemahan={terjemahan}
          onToast={onToast}
          tutup={tutupBagikan}
        />
      )}

      {dialogCatatan && (
        <DialogCatatanAyat
          surahId={surahId}
          ayahNumber={ayahNumber}
          surahName={surahName}
          nilaiAwal={catatanAwal}
          onSimpan={onSimpanCatatan}
          onHapus={onHapusCatatan}
          onToast={onToast}
          tutup={() => setDialogCatatan(false)}
        />
      )}
    </div>
  );
}
