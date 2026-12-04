import { useCallback, useEffect, useState } from "react";

/**
 * Menghitung posisi popup `position: fixed` (dirender via portal ke
 * document.body) agar selalu ter-clamp ke viewport. Menyesuaikan arah
 * buka ke atas bila ruang di bawah trigger sempit, dan menutup otomatis
 * bila trigger keluar dari viewport saat scroll/resize.
 *
 * Opsi (semua opsional):
 *  - triggerRef        ref elemen pemicu
 *  - buka              apakah popup sedang terbuka
 *  - onTutup           callback saat harus ditutup (trigger keluar layar)
 *  - lebarMin          lebar minimum popup, default 220
 *  - lebarMaks         lebar maksimum popup, default 280
 *  - margin            jarak minimum ke tepi viewport, default 12
 *  - tinggiEstimasi    estimasi tinggi popup untuk memutuskan arah, default 240
 *  - ikutiLebarTrigger bila true, lebar popup minimal sama dengan lebar trigger
 *
 * Mengembalikan { posisi, hitung } — `posisi` = { top|bottom, left, lebar,
 * arah: "bawah"|"atas" } dan `hitung` untuk memanggil ulang secara manual.
 */
export default function usePopoverPosition({
  triggerRef,
  buka,
  onTutup,
  lebarMin = 220,
  lebarMaks = 280,
  margin = 12,
  tinggiEstimasi = 240,
  ikutiLebarTrigger = false,
}) {
  const [posisi, setPosisi] = useState(null);

  const hitung = useCallback(() => {
    const t = triggerRef?.current;
    if (!t) return;
    const rect = t.getBoundingClientRect();
    const vv = window.visualViewport;
    const lebarVp = vv?.width || window.innerWidth;
    const tinggiVp = vv?.height || window.innerHeight;
    const offsetTop = vv?.offsetTop || 0;
    const offsetLeft = vv?.offsetLeft || 0;

    // Tutup bila trigger sudah keluar dari viewport.
    if (
      rect.bottom <= 0 ||
      rect.top >= tinggiVp ||
      rect.right <= 0 ||
      rect.left >= lebarVp
    ) {
      onTutup?.();
      return;
    }

    const batasLebar = Math.max(160, lebarVp - margin * 2);
    const targetLebar = ikutiLebarTrigger
      ? Math.max(rect.width, lebarMin)
      : lebarMaks;
    const lebar = Math.min(targetLebar, batasLebar);

    // Rata kanan bila trigger lebih dekat ke tepi kanan layar.
    const tengahTrigger = rect.left + rect.width / 2;
    let left = tengahTrigger <= lebarVp / 2 ? rect.left : rect.right - lebar;
    left = Math.max(margin, Math.min(left, lebarVp - margin - lebar)) + offsetLeft;

    const ruangBawah = tinggiVp - rect.bottom;
    const ruangAtas = rect.top;
    const bukaKeAtas = ruangBawah < tinggiEstimasi && ruangAtas > ruangBawah;

    if (bukaKeAtas) {
      const bottom = Math.max(margin, tinggiVp - rect.top + 8);
      setPosisi({ top: "auto", bottom, left, lebar, arah: "atas" });
    } else {
      const top = Math.max(margin, rect.bottom + 8 + offsetTop);
      setPosisi({ top, bottom: "auto", left, lebar, arah: "bawah" });
    }
  }, [triggerRef, onTutup, lebarMin, lebarMaks, margin, tinggiEstimasi, ikutiLebarTrigger]);

  useEffect(() => {
    if (!buka) return;
    const vv = window.visualViewport;
    const perbarui = () => hitung();
    perbarui();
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
  }, [buka, hitung]);

  return { posisi, hitung };
}
