// ─────────────────────────────────────────────────────────────────────────────
// Recite & Reveal — pure word-matching logic (Phase 6)
//
// While a child recites in Reveal mode, the app periodically sends the audio
// recorded so far to the same grading endpoint and gets back a transcription.
// This util decides how many target words that transcription has "unlocked":
// it walks the target words from a saved pointer and advances while the
// transcribed words match, tolerating a small slip (the expected word may
// appear up to `tolerance` words later in the transcript — e.g. Whisper
// inserted a filler word).
//
// The state is { pointer, transcriptCursor }:
//  - pointer: how many target words are already revealed.
//  - transcriptCursor: how far into the (cumulative) transcript we have
//    consumed. Because each check sends ALL audio so far, the transcript only
//    grows — the cursor stays valid between calls and prevents a repeated
//    word earlier in the ayah from falsely unlocking a later identical word.
//
// Pure functions only — no DOM, no fetch — so the logic is unit-checkable
// with a plain node script (see client/scripts/check-reveal-match.mjs).
// ─────────────────────────────────────────────────────────────────────────────

// Arabic diacritics / Quranic annotation marks that must not affect matching:
//  U+0610–U+061A signs, U+064B–U+065F harakat, U+0670 superscript alef,
//  U+06D6–U+06ED Quranic marks, U+0640 tatweel (kashida).
const STRIP_RE = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

/**
 * Normalise one Arabic word for comparison: strip diacritics/tatweel and
 * Quranic marks, unify alef forms (أ إ آ ٱ → ا), ؤ→و, ئ/ى→ي, ة→ه,
 * drop a standalone hamza, and remove any non-Arabic-letter characters
 * (punctuation, digits, Latin). Returns '' for words with no Arabic letters.
 */
export function normalizeArabicWord(word) {
  if (!word) return '';
  return String(word)
    .replace(STRIP_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/[ئى]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ء/g, '')
    .replace(/[^\u0621-\u064A\u066E-\u06D3\u06FA-\u06FC\u06FF]/g, '')
    .trim();
}

/** Split a text into words on whitespace. */
export function splitWords(text) {
  return String(text || '').split(/\s+/).filter(Boolean);
}

/**
 * Advance the reveal pointer.
 *
 * @param {string[]} targetWords     the ayah's words, in order
 * @param {string[]} transcriptWords the transcribed words so far (cumulative)
 * @param {{pointer:number, transcriptCursor:number}} state  previous state
 * @param {number} [tolerance=2]     how far ahead in the transcript the
 *                                   expected word may appear and still count
 * @returns {{pointer:number, transcriptCursor:number}} new state (never moves backwards)
 */
export function advanceReveal(targetWords, transcriptWords, state, tolerance = 2) {
  const target = (targetWords || []).map(normalizeArabicWord);
  const heard = (transcriptWords || []).map(normalizeArabicWord);
  let pointer = Math.min(state?.pointer || 0, target.length);
  let cursor = Math.min(state?.transcriptCursor || 0, heard.length);

  while (pointer < target.length) {
    const expected = target[pointer];
    if (!expected) { pointer += 1; continue; }
    let foundAt = -1;
    for (let k = 0; k <= tolerance && cursor + k < heard.length; k += 1) {
      if (heard[cursor + k] === expected) { foundAt = cursor + k; break; }
    }
    if (foundAt === -1) break; // child hasn't reached this word (yet) — stop
    pointer += 1;
    cursor = foundAt + 1;
  }

  return { pointer, transcriptCursor: cursor };
}
