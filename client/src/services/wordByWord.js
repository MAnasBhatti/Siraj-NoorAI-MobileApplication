// ─────────────────────────────────────────────────────────────────────────────
// wordByWord.js — word-by-word meanings for Tap-a-Word mode (Phase 4).
//
// Primary source: Quran.com API v4 (the same API the server's buildQuranData
// script uses) with words=true — each word carries text_uthmani, a
// transliteration and an English translation. Results are cached in memory
// and localStorage so a surah only downloads once.
//
// Fallback source: the app's own QURAN_VOCAB list (16 curated words).
// If neither source knows a word, callers show an honest "coming soon"
// message — meanings are NEVER invented here.
// ─────────────────────────────────────────────────────────────────────────────

import { QURAN_VOCAB } from '../data/quranVocab';

const memoryCache = new Map();

/** Strip Arabic diacritics for loose matching. */
export function normalizeArabic(str) {
  if (!str) return '';
  return str
    .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .trim();
}

function stripAl(word) {
  return word.startsWith('ال') ? word.slice(2) : word;
}

/** Look a word up in the local QURAN_VOCAB list. Returns the entry or null. */
export function findVocabMeaning(word) {
  const target = normalizeArabic(word);
  if (!target) return null;
  const candidates = new Set([target, stripAl(target)]);
  // Common conjunction prefixes on Quranic words: وَ / فَ
  if (target.startsWith('و') || target.startsWith('ف')) {
    candidates.add(target.slice(1));
    candidates.add(stripAl(target.slice(1)));
  }
  for (const entry of QURAN_VOCAB) {
    const vocabWord = normalizeArabic(entry.arabic);
    if (candidates.has(vocabWord) || candidates.has(stripAl(vocabWord))) return entry;
  }
  return null;
}

/**
 * Fetch word-by-word data for a whole surah from Quran.com API v4.
 * Returns { [verseNumber]: [{ text, transliteration, meaning }] } or null on
 * any failure (offline etc.) — callers must fail soft.
 */
export async function fetchSurahWords(surahNumber) {
  if (memoryCache.has(surahNumber)) return memoryCache.get(surahNumber);

  const cacheKey = `wbw_surah_${surahNumber}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      memoryCache.set(surahNumber, parsed);
      return parsed;
    }
  } catch {
    /* cache is best-effort */
  }

  try {
    const url =
      `https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}` +
      `?words=true&word_fields=text_uthmani,transliteration&word_translation_language=en&per_page=150`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const byAyah = {};
    for (const verse of data.verses || []) {
      byAyah[verse.verse_number] = (verse.words || [])
        .filter((w) => w.char_type_name === 'word')
        .map((w) => ({
          text: w.text_uthmani || '',
          transliteration: w.transliteration?.text || null,
          meaning: w.translation?.text || null,
        }));
    }
    memoryCache.set(surahNumber, byAyah);
    try {
      localStorage.setItem(cacheKey, JSON.stringify(byAyah));
    } catch {
      /* storage full/blocked — memory cache still works */
    }
    return byAyah;
  } catch {
    return null;
  }
}

/**
 * Combine sources for one tapped word.
 * `quranWord` is the aligned Quran.com word (or null). Returns an info object
 * or null when no source knows this word.
 */
export function getWordInfo(displayWord, quranWord) {
  if (quranWord && (quranWord.meaning || quranWord.transliteration)) {
    return {
      word: displayWord,
      transliteration: quranWord.transliteration || null,
      meaning: quranWord.meaning || null,
      urduMeaning: null,
      source: 'Quran.com word-by-word',
    };
  }
  const vocab = findVocabMeaning(displayWord);
  if (vocab) {
    return {
      word: displayWord,
      transliteration: vocab.transliteration || null,
      meaning: vocab.englishMeaning || null,
      urduMeaning: vocab.urduMeaning || null,
      source: 'NoorKids Word Bank',
    };
  }
  return null;
}
