// ─────────────────────────────────────────────────────────────────────────────
// dailyAyahs.js — "Aaj ki Ayah" rotation (Phase 4).
//
// A small curated list of short, famous, kid-appropriate ayahs. Every entry
// is inside the app's own Quran scope (Surah 1 + Juz' Amma, Surahs 78–114),
// so the Arabic text and the English translation are always fetched from the
// app's own Quran API (server data built from Quran.com, Sahih International)
// — translations are NEVER written by hand here. Only the one-line
// `reflection` is original kid-friendly commentary (not a translation).
// ─────────────────────────────────────────────────────────────────────────────

export const DAILY_AYAHS = [
  { surah: 1, ayah: 1, surahName: 'Al-Fatiha', reflection: 'The very first words of the Quran teach us to start everything with Allah’s name — Bismillah!' },
  { surah: 1, ayah: 2, surahName: 'Al-Fatiha', reflection: 'Alhamdulillah! We thank Allah, who takes care of the whole wide world.' },
  { surah: 1, ayah: 5, surahName: 'Al-Fatiha', reflection: 'We only pray to Allah, and we only ask Him for help.' },
  { surah: 112, ayah: 1, surahName: 'Al-Ikhlas', reflection: 'Allah is One — there is nobody like Him, ever.' },
  { surah: 112, ayah: 2, surahName: 'Al-Ikhlas', reflection: 'Everybody needs Allah — but Allah needs nobody.' },
  { surah: 103, ayah: 2, surahName: 'Al-Asr', reflection: 'Our time is like melting ice cream — let’s spend it on good things before it melts!' },
  { surah: 103, ayah: 3, surahName: 'Al-Asr', reflection: 'Believe in Allah, do good deeds, and be patient — that is the winning team!' },
  { surah: 108, ayah: 1, surahName: 'Al-Kawthar', reflection: 'Allah gave our Prophet Muhammad ﷺ a special river in Jannah called Al-Kawthar.' },
  { surah: 108, ayah: 2, surahName: 'Al-Kawthar', reflection: 'When Allah gives us gifts, we pray and say a big thank you.' },
  { surah: 97, ayah: 1, surahName: 'Al-Qadr', reflection: 'The Quran came down on Laylatul Qadr — the most special night of the whole year!' },
  { surah: 113, ayah: 1, surahName: 'Al-Falaq', reflection: 'When we feel scared, we ask Allah — the Lord of the morning light — to keep us safe.' },
  { surah: 114, ayah: 1, surahName: 'An-Nas', reflection: 'Allah is our King and our Protector, always and forever.' },
  { surah: 110, ayah: 1, surahName: 'An-Nasr', reflection: 'When good things happen and we win, we thank Allah and praise Him.' },
  { surah: 105, ayah: 1, surahName: 'Al-Fil', reflection: 'Allah protected His House, the Kaaba, with His amazing power.' },
];

/** Deterministic pick for a given date — same ayah all day, rotates daily. */
export function getDailyAyah(date = new Date()) {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - startOfYear) / 86400000);
  return DAILY_AYAHS[dayOfYear % DAILY_AYAHS.length];
}
