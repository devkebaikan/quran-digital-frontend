import {
  createContext,
  useCallback,
  useContext,
  useMemo,
} from "react";
import { usePengguna } from "../hooks/gunakanPengguna";

const KonteksAplikasi = createContext(null);

export function PenyediaAplikasi({ children }) {
  const { data, perbarui } = usePengguna();

  const setPengaturan = useCallback(
    (selisih) => perbarui({ pengaturan: { ...(data.pengaturan || {}), ...selisih } }),
    [data.pengaturan, perbarui]
  );

  const setLokasi = useCallback((lokasi) => perbarui({ lokasi }), [perbarui]);
  const setTerakhirBaca = useCallback((terakhirBaca) => perbarui({ terakhirBaca }), [perbarui]);
  const setTersimpan = useCallback((tersimpan) => perbarui({ tersimpan }), [perbarui]);

  const nilai = useMemo(
    () => ({
      data,
      pengaturan: data.pengaturan || {},
      lokasi: data.lokasi || null,
      terakhirBaca: data.terakhirBaca || null,
      tersimpan: data.tersimpan || [],
      setPengaturan,
      setLokasi,
      setTerakhirBaca,
      setTersimpan,
    }),
    [data, setPengaturan, setLokasi, setTerakhirBaca, setTersimpan]
  );

  return <KonteksAplikasi.Provider value={nilai}>{children}</KonteksAplikasi.Provider>;
}

export function useAplikasi() {
  const ctx = useContext(KonteksAplikasi);
  if (!ctx) {
    throw new Error("useAplikasi harus dipakai di dalam PenyediaAplikasi");
  }
  return ctx;
}
