// Self-check for the Recite & Reveal matching util (Phase 6).
// Run:  node scripts/check-reveal-match.mjs
// Prints one line per case and a final PASS/FAIL; exit code 1 on any failure.
import { normalizeArabicWord, advanceReveal, splitWords } from '../src/utils/revealMatch.js';

let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ` — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`}`);
}

// ── Normalisation ────────────────────────────────────────────────────────────
check('diacritics stripped', normalizeArabicWord('بِسْمِ'), 'بسم');
check('alef forms unified', normalizeArabicWord('ٱقْرَأْ'), 'اقرا');
check('superscript alef stripped', normalizeArabicWord('ٱلرَّحْمَٰنِ'), 'الرحمن');
check('taa marbuta → haa', normalizeArabicWord('رَحْمَة'), 'رحمه');
check('tatweel stripped', normalizeArabicWord('بــسـم'), 'بسم');
check('punctuation dropped', normalizeArabicWord('ٱلنَّاسِ،'), 'الناس');

// ── Pointer advancement ──────────────────────────────────────────────────────
const basmalah = splitWords('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ');

let s = advanceReveal(basmalah, splitWords('بسم الله الرحمن الرحيم'), { pointer: 0, transcriptCursor: 0 });
check('full match (plain transcript vs vocalised target) reveals all', s.pointer, 4);

s = advanceReveal(basmalah, splitWords('بسم الله'), { pointer: 0, transcriptCursor: 0 });
check('partial transcript reveals prefix only', s.pointer, 2);

// Tolerance: an inserted filler word in the transcript still advances.
s = advanceReveal(basmalah, splitWords('بسم يا الله الرحمن الرحيم'), { pointer: 0, transcriptCursor: 0 });
check('inserted filler word tolerated', s.pointer, 4);

// A wrong word blocks advancement at that point.
s = advanceReveal(basmalah, splitWords('بسم كتاب الرحمن الرحيم'), { pointer: 0, transcriptCursor: 0 });
check('wrong word stops the pointer', s.pointer, 1);

// Cumulative growth across ticks: state carries over, pointer never regresses.
let st = { pointer: 0, transcriptCursor: 0 };
st = advanceReveal(basmalah, splitWords('بسم'), st);
check('tick 1 reveals 1', st.pointer, 1);
st = advanceReveal(basmalah, splitWords('بسم الله الرحمن'), st);
check('tick 2 reveals 3', st.pointer, 3);
st = advanceReveal(basmalah, splitWords('بسم الله'), st); // shorter re-transcript
check('shorter re-transcript never moves pointer back', st.pointer, 3);

// Repeated-word safety: target A B A — a transcript of just "A B" must NOT
// unlock the final A by re-consuming the first one.
const repeated = splitWords('قُلْ هُوَ قُلْ');
let rs = advanceReveal(repeated, splitWords('قل هو'), { pointer: 0, transcriptCursor: 0 });
check('repeated word not double-counted', rs.pointer, 2);
rs = advanceReveal(repeated, splitWords('قل هو قل'), rs);
check('repeated word unlocks when actually recited', rs.pointer, 3);

// Empty/garbage inputs are safe.
check('empty transcript advances nothing', advanceReveal(basmalah, [], { pointer: 0, transcriptCursor: 0 }).pointer, 0);
check('empty target is a no-op', advanceReveal([], splitWords('بسم'), { pointer: 0, transcriptCursor: 0 }).pointer, 0);

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
