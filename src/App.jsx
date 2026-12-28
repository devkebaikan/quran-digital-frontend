import { Routes, Route } from "react-router-dom";
import "./App.css";
import { useAplikasi } from "./contexts/Aplikasi";
import Beranda from "./pages/Beranda";
import Quran from "./pages/Quran";
import TersimpanPage from "./pages/TersimpanPage";
import BacaAyatPage from "./pages/BacaAyatPage";
import BacaSuratPage from "./pages/BacaSuratPage";
import JadwalShalat from "./pages/JadwalShalat";
import Kiblat from "./pages/Kiblat";
import Tasbih from "./pages/Tasbih";
import Toko from "./pages/Toko";
import Bersedekah from "./pages/Bersedekah";
import Pengaturan from "./pages/Pengaturan";
import NotFound from "./pages/NotFound";
import Doa from "./pages/Doa";
import InstallPrompt from "./components/InstallPrompt";

export default function App() {
  useAplikasi();

  return (
    <>
    <Routes>
      <Route path="/" element={<Beranda />} />
      <Route path="/quran" element={<Quran />} />
      <Route path="/quran/tersimpan" element={<TersimpanPage />} />
      <Route path="/quran/:surahId/:ayahNumber" element={<BacaAyatPage />} />
      <Route path="/quran/:id" element={<BacaSuratPage />} />
      <Route path="/quran/juz/:id" element={<BacaSuratPage />} />
      <Route path="/jadwal-shalat" element={<JadwalShalat />} />
      <Route path="/kiblat" element={<Kiblat />} />
      <Route path="/tasbih" element={<Tasbih />} />
      <Route path="/toko" element={<Toko />} />
      <Route path="/toko/:kategori" element={<Toko />} />
      <Route path="/bersedekah" element={<Bersedekah />} />
      <Route path="/pengaturan" element={<Pengaturan />} />
      <Route path="/doa" element={<Doa />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    <InstallPrompt />
    </>
  );
}
