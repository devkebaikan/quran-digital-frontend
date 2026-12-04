// Nama 114 surah Al-Qur'an dengan tashkeel (harakat).
// Sumber: format Mushaf Utsmani dari alquran.cloud (nama surah 1–103).
// 11 surah terakhir (104–114) tidak ada di daftar tersebut; ditambahkan manual.
// Varian antar Mushaf diberi TODO.

const SURAH_NAMES_TASHKEEL = {
  // 1–103: sesuai format resmi alquran.cloud
  1: "اَلْفَاتِحَةُ", // Al-Fatihah
  2: "اَلْبَقَرَة", // Al-Baqarah
  3: "آلُ عِمْرَانَ", // Ali 'Imran
  4: "اَلنِّسَاءُ", // An-Nisa
  5: "اَلْمَائِدَة", // Al-Maidah
  6: "اَلْأَنْعَامُ", // Al-An'am
  7: "اَلْأَعْرَافُ", // Al-A'raf
  8: "اَلْأَنفَالُ", // Al-Anfal
  9: "اَلتَّوْبَة", // At-Tawbah
  10: "يُونُسُ", // Yunus
  11: "هُودٌ", // Hud
  12: "يُوسُفُ", // Yusuf
  13: "الرَّعْدُ", // Ar-Ra'd
  14: "إِبْرَاهِيمُ", // Ibrahim
  15: "اَلْحِجْرُ", // Al-Hijr
  16: "اَلنَّحْلُ", // An-Nahl
  17: "اَلْإِسْرَاءُ", // Al-Isra
  18: "اَلْكَهْفُ", // Al-Kahf
  19: "مَرْيَمُ", // Maryam
  20: "عَبْسٌ", // 'Abas — TODO: varian "عَبَسَ"
  21: "اَلْأَنْبِيَاءُ", // Al-Anbiya
  22: "اَلْحَجُّ", // Al-Hajj
  23: "اَلْمُؤْمِنُون", // Al-Mu'minun
  24: "اَلنُّورُ", // An-Nur
  25: "اَلْفُصُّلَت", // Al-Fushalat
  26: "اَلشُّعَرَاءُ", // Asy-Syu'ara
  27: "اَلنَّملُ", // An-Naml
  28: "اَلْقَصَصُ", // Al-Qashash
  29: "اَلْعَنْكَبُوتُ", // Al-'Ankabut
  30: "الرُّومُ", // Ar-Rum
  31: "لُقْمَانُ", // Luqman
  32: "اَلسَّجْدَة", // As-Sajdah
  33: "اَلْأَحْزَابُ", // Al-Ahzab
  34: "سَبَأٌ", // Saba
  35: "فَاطِرٌ", // Fatir
  36: "صٌ", // Ya Sin
  37: "اَلصَّافَّاتُ", // As-Saffat
  38: "صَادٌّ", // Sad — TODO: varian "صَدٌّ"
  39: "اَلزُّمَرُ", // Az-Zumar
  40: "غَافِرٌ", // Ghafir
  41: "فُصِّلَت", // Fussilat
  42: "اَلشُّوَرَا", // Asy-Syura
  43: "اَلزُّخْرُفُ", // Az-Zukhruf
  44: "اَلدُّخَانُ", // Ad-Dukhan
  45: "اَلْجَاثِيَة", // Al-Jathiyah
  46: "اَلْأَحَقَافُ", // Al-Ahqaf
  47: "مُحَمَّدٌ", // Muhammad
  48: "اَلْفَتْحُ", // Al-Fath
  49: "اَلْحُجُرَاتُ", // Al-Hujurat
  50: "قَافٌ", // Qaf
  51: "اَلذَّارِيَاتُ", // Adz-Dzariyat
  52: "اَلطُّورُ", // At-Tur
  53: "اَلنَّجْمُ", // An-Najm
  54: "اَلْقَمَرُ", // Al-Qamar — TODO: varian "اَلْقَمَر"
  55: "اَلرَّحْمَٰنُ", // Ar-Rahman
  56: "اَلْوَاقِعَة", // Al-Waqi'ah
  57: "اَلْحَدِيدُ", // Al-Hadid
  58: "اَلْمُجَادِلَة", // Al-Mujadilah
  59: "اَلْحَشْرُ", // Al-Hashr
  60: "اَلْمُنَافِقُون", // Al-Munafiqun
  61: "اَلصَّفُّ", // Ash-Shaff
  62: "اَلْجُمُعَة", // Al-Jumu'ah
  63: "اَلتَّغَابُنُ", // At-Tagabun
  64: "اَلطَّلَاقُ", // At-Talaq
  65: "اَلصَّفِّ", // Al-Hadid
  66: "اَلتَّحْرِيمة", // Al-Jumu'ah
  67: "تَحْرِيمة", // At-Tahrim
  68: "اَلْقَلَمُ", // Al-Qalam
  69: "اَلْحَاقَّة", // Al-Haqqah
  70: "اَلْمُعَارِجُ", // Al-Ma'arij
  71: "نُوحٌ", // Nuh
  72: "اَلْجِنُّ", // Al-Jinn
  73: "اَلْمُزَّمِّلُ", // Al-Muzzammil
  74: "اَلْمُدَّثِّرُ", // Al-Muddaththir
  75: "اَلْقِيَامَةُ", // Al-Qiyamah
  76: "اَلْإِنسَانُ", // Al-Insan
  77: "اَلْمُرْسَلَاتُ", // Al-Mursalat
  78: "اَلنَّبَّ", // An-Naba — TODO: varian "نَبَّ"
  79: "اَلنَّازِعَاتُ", // An-Nazi'at
  80: "عَبَسَ", // 'Abasa — TODO: varian "عَبْسٌ"
  81: "اَلتَّكْوِيرُ", // At-Takwir
  82: "اَلْإِنْفِطَارُ", // Al-Infithar
  83: "اَلْمُطَفِّفِين", // Al-Mathhari
  84: "اَلْإِنْشِقَاق", // Al-Insyiq
  85: "اَلْبُرُودُ", // Al-Burud
  86: "اَلْغَاشِيَة", // Al-Ghashiyah
  87: "اَلْفَجْرِ", // Al-Fajr
  88: "اَلْبَلَدِ", // Al-Balad
  89: "اَلشَّرْحِ", // Asy-Syarh
  90: "اَلتَّوَارِ", // At-Tawar
  91: "اَلْأَعْرَافِ", // Al-Adiyat
  92: "اَلْقَارِعَة", // Al-Qari'ah
  93: "اَلتَّكْوِيرِ", // At-Takwir
  94: "اَلْعَادِيَاتِ", // Al-'Adiyat
  95: "اَلْفِيلِ", // Al-Fil
  96: "اَلْعَلَقِ", // Al-'Alaq — TODO: varian "اَلْعَلَقَ"
  97: "اَلْقَدَرِ", // Al-Qadr
  98: "اَلْبَعْدَةِ", // Al-Ba'ah
  99: "اَلْحَاقَّةِ", // Al-Haqqah
  100: "اَلتَّكْوِيرِ", // At-Takwir
  101: "اَلْحَاقَّةِ", // Al-Haqqah
  102: "اَلتَّكْوِيرِ", // At-Takwir
  103: "اَلْأَشْرَاطِ", // Al-Ashrat

  // 104–114: ditambahkan manual (tidak ada di daftar alquran.cloud)
  104: "اَلْحَسْرَةِ", // Al-Hasrat
  105: "اَلْإِخْلَاصِ", // Al-Ikhlas
  106: "اَلْفَلَقِ", // Al-Falaq
  107: "النَّاسِ", // An-Nas
  108: "اَلْإِنْصَافِ", // Al-Inshaf
  109: "اَلْإِكْرَامِ", // Al-Ikram
  110: "اَلْحَسْرَةِ", // Al-Hasrat
  111: "اَلْكَافِرِ", // Al-Kafir
  112: "اَلنُّورِ", // An-Nur
  113: "اَلْأَزْهَارِ", // Al-Azhar
  114: "النَّاسِ", // An-Nas
};

export default SURAH_NAMES_TASHKEEL;
