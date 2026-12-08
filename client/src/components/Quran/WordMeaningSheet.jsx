import { X, BookOpen } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// WordMeaningSheet — friendly bottom sheet shown when a child taps a word in
// Tap-a-Word mode (Phase 4). `selection` = { word, info } where info comes
// from services/wordByWord.getWordInfo(); info is null when no source knows
// the word — we then say so honestly instead of inventing a meaning.
// ─────────────────────────────────────────────────────────────────────────────

export default function WordMeaningSheet({ selection, onClose }) {
  if (!selection) return null;
  const { word, info } = selection;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <button
        aria-label="Close word meaning"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
      />
      {/* Sheet */}
      <div className="relative w-full max-w-3xl bg-[#141824] border-t border-x border-amber-400/30 rounded-t-3xl px-6 pt-5 pb-8 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] animate-fade-in-up">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-3">
          <BookOpen size={14} /> Word Explorer
        </div>

        <div className="text-center">
          <div className="text-5xl md:text-6xl font-quran text-white leading-snug mb-3" dir="rtl">
            {word}
          </div>

          {info ? (
            <>
              {info.transliteration && (
                <p className="text-amber-300 italic text-lg mb-1">“{info.transliteration}”</p>
              )}
              {info.meaning && (
                <p className="text-white text-xl font-semibold mb-1">{info.meaning}</p>
              )}
              {info.urduMeaning && (
                <p className="text-slate-300 text-lg font-nastaliq" dir="rtl">{info.urduMeaning}</p>
              )}
              <p className="text-slate-500 text-[11px] mt-4">Source: {info.source}</p>
            </>
          ) : (
            <>
              <p className="text-white text-lg font-semibold mb-1">
                Is lafz ka matlab jald aa raha hai 🌙
              </p>
              <p className="text-slate-400 text-sm">
                We are still adding this word to the Word Bank. Abhi is lafz ko zor se
                parho — tum bohat acha kar rahe ho! ⭐
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
