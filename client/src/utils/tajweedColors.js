// ─────────────────────────────────────────────────────────────────────────────
// tajweedColors.js — client-side Tajweed colour-coding for plain Uthmani text.
//
// The app's surah text comes from Quran.com API v4 `text_uthmani` (plain text,
// NO tajweed markup), so colours are detected here from the letters and
// diacritics themselves. Only well-defined, letter-based rules are coloured —
// anything that cannot be detected reliably from the text is left plain.
//
// Rules implemented (class names match the existing .tajweed CSS palette):
//   • Qalqalah        — ق ط ب ج د sakinah (sukoon shown, or vowelless) → .qalaqah
//   • Ghunnah         — ن or م carrying shaddah              → .ghunnah
//   • Noon Sakinah & Tanween (نْ or ً ٍ ٌ), by the NEXT letter.
//     NOTE on Uthmani spelling: the sukoon sign is often OMITTED on a noon
//     sakinah that will be hidden/merged (ikhfa/idgham/iqlab), so a noon
//     carrying no vowel mark at all is also treated as noon sakinah:
//       throat letters (ء أ إ آ ا ه ع ح غ خ)                  → .izhar
//       ب                                                    → .iqlab
//       ي ن م و (idgham with ghunnah)                        → .idgham_ghunnah
//       ل ر   (idgham without ghunnah)                       → .idgham_wo_ghunnah
//       any other letter                                     → .ikhafa
//   • Madd (natural)  — ا after fatha / و after damma / ي after kasra when the
//     madd letter itself carries no vowel; also superscript alif (ٰ U+0670),
//     maddah (ٓ U+0653) and آ.                              → .madd
//
// Deliberately NOT coloured (cannot be detected reliably from plain text):
//   • Madd lengths beyond natural madd (2/4/5/6 counts need recitation context)
//   • Lam Shamsiyyah / Hamzat Wasl silences, Waqf stop symbols (left as-is)
// ─────────────────────────────────────────────────────────────────────────────

const FATHA = '\u064E';
const DAMMA = '\u064F';
const KASRA = '\u0650';
const FATHATAN = '\u064B';
const DAMMATAN = '\u064C';
const KASRATAN = '\u064D';
const SHADDAH = '\u0651';
const SUKOON = '\u0652';
const MADDAH = '\u0653';
const SUPERSCRIPT_ALIF = '\u0670';

const QALQALAH = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const THROAT = new Set(['ء', 'أ', 'إ', 'آ', 'ا', 'ه', 'ع', 'ح', 'غ', 'خ']);
const IDGHAM_GHUNNAH = new Set(['ي', 'ن', 'م', 'و']);
const IDGHAM_PLAIN = new Set(['ل', 'ر']);
const MADD_FOR_VOWEL = { 'ا': 'fatha', 'و': 'damma', 'ي': 'kasra' };

const isArabicLetter = (ch) => {
  const c = ch.codePointAt(0);
  return (c >= 0x0621 && c <= 0x064a) || (c >= 0x066e && c <= 0x06fc && c !== 0x06dd && c !== 0x06de);
};

const isMark = (ch) => {
  const c = ch.codePointAt(0);
  return (
    (c >= 0x064b && c <= 0x065f) || // tanween, harakat, shaddah, sukoon, maddah…
    c === 0x0670 || // superscript alif
    (c >= 0x06d6 && c <= 0x06dc) || // waqf / small-high marks
    c === 0x0640 // tatweel
  );
};

const isWaqfMark = (ch) => {
  const c = ch.codePointAt(0);
  return c >= 0x06d6 && c <= 0x06dc;
};

// Split the raw string into tokens: spaces, and letter clusters (base + marks).
function tokenize(text) {
  const tokens = [];
  for (const ch of [...text]) {
    if (ch === ' ' || ch === '\u00A0') {
      tokens.push({ space: true, text: ch });
    } else if (isMark(ch) && tokens.length && !tokens[tokens.length - 1].space) {
      tokens[tokens.length - 1].marks.push(ch);
    } else {
      tokens.push({ space: false, base: ch, marks: [] });
    }
  }
  return tokens;
}

function vowelOf(token) {
  if (!token || token.space) return null;
  if (token.marks.includes(FATHA)) return 'fatha';
  if (token.marks.includes(DAMMA)) return 'damma';
  if (token.marks.includes(KASRA)) return 'kasra';
  return null;
}

function hasTanween(token) {
  return token.marks.includes(FATHATAN) || token.marks.includes(DAMMATAN) || token.marks.includes(KASRATAN);
}

// Decide the tajweed class for one letter token.
// `tokens`/`idx` give context; `followingLetter` is a fallback next-letter for
// when the text ends (used when colouring one word at a time).
function classify(tokens, idx, followingLetter) {
  const tok = tokens[idx];
  if (tok.space || !isArabicLetter(tok.base)) return null;
  const marks = tok.marks;
  const hasShaddah = marks.includes(SHADDAH);
  const hasSukoon = marks.includes(SUKOON);

  // Ghunnah: noon or meem with shaddah.
  if ((tok.base === 'ن' || tok.base === 'م') && hasShaddah) return 'ghunnah';

  // Noon Sakinah & Tanween rules — depend on the next letter.
  // A noon with shaddah is ghunnah (handled above); a noon with a vowel is
  // moving, not sakinah; any other noon (sukoon shown OR vowelless, per the
  // Uthmani spelling convention) is noon sakinah.
  const hasVowel =
    marks.includes(FATHA) || marks.includes(DAMMA) || marks.includes(KASRA) || hasTanween(tok);
  const isNoonSakinah = tok.base === 'ن' && !hasShaddah && !hasVowel;
  if (isNoonSakinah || hasTanween(tok)) {
    let nextBase = null;
    for (let j = idx + 1; j < tokens.length; j++) {
      if (!tokens[j].space && isArabicLetter(tokens[j].base)) {
        nextBase = tokens[j].base;
        break;
      }
    }
    if (!nextBase && followingLetter) nextBase = followingLetter;
    if (nextBase) {
      if (THROAT.has(nextBase)) return 'izhar';
      if (nextBase === 'ب') return 'iqlab';
      if (IDGHAM_GHUNNAH.has(nextBase)) return 'idgham_ghunnah';
      if (IDGHAM_PLAIN.has(nextBase)) return 'idgham_wo_ghunnah';
      return 'ikhafa';
    }
    // No next letter (end of ayah / pause): leave uncoloured.
    return null;
  }

  // Qalqalah: qalqalah letter that is sakinah (sukoon shown, or vowelless —
  // in fully-vowelled Uthmani text a letter with no vowel mark is sakinah).
  if (QALQALAH.has(tok.base) && (hasSukoon || !hasVowel)) return 'qalaqah';

  // Madd: alif-maddah, maddah sign, or superscript alif always mark a stretch.
  if (tok.base === 'آ' || marks.includes(MADDAH) || marks.includes(SUPERSCRIPT_ALIF)) return 'madd';

  // Natural madd: the madd letter carries no vowel of its own (sukoon or bare)
  // and the previous letter carries the matching short vowel.
  const maddVowel = MADD_FOR_VOWEL[tok.base];
  if (maddVowel) {
    const ownVowel =
      marks.includes(FATHA) || marks.includes(DAMMA) || marks.includes(KASRA) || hasTanween(tok);
    if (!ownVowel) {
      let prev = null;
      for (let j = idx - 1; j >= 0; j--) {
        if (tokens[j].space) break; // madd letter must follow within the same word
        if (isArabicLetter(tokens[j].base)) {
          prev = tokens[j];
          break;
        }
      }
      if (prev && vowelOf(prev) === maddVowel) return 'madd';
    }
  }

  return null;
}

/**
 * Colour-code a plain Uthmani string.
 * Returns an array of segments: { text, className|null } covering the whole
 * string, ready to render as <span className={className && `tajweed ${className}`}>.
 * `options.followingLetter` — the base letter that comes after this text
 * (for colouring a single word whose noon-sakinah rule depends on the
 * next word's first letter).
 */
export function colorizeTajweed(text, options = {}) {
  if (!text) return [];
  const tokens = tokenize(text);
  const segments = [];
  const push = (segText, className) => {
    if (!segText) return;
    const last = segments[segments.length - 1];
    if (last && last.className === className) last.text += segText;
    else segments.push({ text: segText, className });
  };

  tokens.forEach((tok, idx) => {
    if (tok.space) {
      push(tok.text, null);
      return;
    }
    const className = classify(tokens, idx, options.followingLetter || null);
    // Waqf marks (ۖ ۗ …) are emitted uncoloured so they never inherit a rule colour.
    const normalMarks = tok.marks.filter((m) => !isWaqfMark(m)).join('');
    const waqfMarks = tok.marks.filter((m) => isWaqfMark(m)).join('');
    push(tok.base + normalMarks, className);
    push(waqfMarks, null);
  });

  return segments;
}

/** Split plain ayah text into word tokens for Tap-a-Word mode. */
export function splitAyahWords(text) {
  if (!text) return [];
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({
      text: word,
      // The trailing ayah-end token (۝ / Arabic-Indic digits) has no letters.
      isMarker: ![...word].some((ch) => isArabicLetter(ch)),
    }));
}

/** First Arabic base letter of a string (used for cross-word rule context). */
export function firstArabicLetter(text) {
  if (!text) return null;
  for (const ch of [...text]) {
    if (isArabicLetter(ch)) return ch;
  }
  return null;
}

// Kid-friendly legend — colours match the .tajweed classes in global.css.
export const TAJWEED_KID_LEGEND = [
  { className: 'qalaqah', color: '#f59e0b', name: 'Qalqalah', kidText: 'Bounce! The letter echoes a little 🔊' },
  { className: 'ghunnah', color: '#22c55e', name: 'Ghunnah', kidText: 'Hum through your nose for 2 beats 🎵' },
  { className: 'ikhafa', color: '#3b82f6', name: 'Ikhfa', kidText: 'Hide the noon — say it softly 🤫' },
  { className: 'idgham_ghunnah', color: '#10b981', name: 'Idgham', kidText: 'Melt the two letters together 🤝' },
  { className: 'iqlab', color: '#06b6d4', name: 'Iqlab', kidText: 'Flip! The noon turns into a meem 🔄' },
  { className: 'izhar', color: '#a78bfa', name: 'Izhar', kidText: 'Say the noon loud and clear 📣' },
  { className: 'madd', color: '#ef4444', name: 'Madd', kidText: 'Stretch the sound — make it loooong 🐍' },
];
