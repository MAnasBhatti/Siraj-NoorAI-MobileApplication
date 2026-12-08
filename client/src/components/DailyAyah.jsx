import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MoonStar, ArrowRight, Lightbulb } from 'lucide-react';
import API_BASE from '../services/api';
import { getDailyAyah } from '../data/dailyAyahs';

// ─────────────────────────────────────────────────────────────────────────────
// DailyAyah — "Aaj ki Ayah" card for Home (Phase 4). The Arabic text and the
// English translation come from the app's own Quran API (same data as the
// Surah page); only the one-line reflection is written for kids. Fails
// silently (renders nothing) if the surah can't be loaded, so Home never
// breaks because of this card.
// ─────────────────────────────────────────────────────────────────────────────

export default function DailyAyah() {
  const entry = getDailyAyah();
  const [ayah, setAyah] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/quran/surah/${entry.surah}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const found = data?.ayahs?.find((a) => a.numberInSurah === entry.ayah);
        if (found) setAyah(found);
      })
      .catch(() => {
        /* offline / not built yet — card simply doesn't appear */
      });
    return () => {
      cancelled = true;
    };
  }, [entry.surah, entry.ayah]);

  if (!ayah) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 mt-6">
      <div className="card-surface rounded-[2rem] p-6 md:p-8 relative overflow-hidden">
        {/* Gold hairline + pattern corner */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="absolute -top-6 -right-6 w-44 h-44 pattern-islamic opacity-70 pointer-events-none" />
        <MoonStar size={150} className="absolute -bottom-8 -left-8 text-palm-600/5 dark:text-gold-400/5 pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2 text-palm-700 dark:text-gold-300 font-black uppercase tracking-wider text-sm">
              <span className="w-9 h-9 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center">
                <MoonStar size={18} className="text-gold-600 dark:text-gold-400" />
              </span>
              Aaj ki Ayah
              <span className="text-[10px] bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-2.5 py-0.5 rounded-full border border-palm-600/20 dark:border-palm-400/30 normal-case tracking-normal font-bold">
                Verse of the Day
              </span>
            </div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Surah {entry.surahName} • Ayah {entry.ayah}
            </span>
          </div>

          <p className="text-3xl md:text-4xl font-quran text-palm-950 dark:text-white text-right leading-[2.2] mb-4" dir="rtl">
            {ayah.text}
          </p>

          {ayah.translation?.en && (
            <p className="text-slate-600 dark:text-slate-300 text-base md:text-lg leading-relaxed mb-4" dir="ltr">
              {ayah.translation.en}
            </p>
          )}

          <p className="flex items-start gap-2 text-gold-700 dark:text-gold-300 text-sm md:text-base font-semibold mb-6 bg-gold-100/70 dark:bg-gold-400/10 border border-gold-400/30 rounded-2xl px-4 py-3">
            <Lightbulb size={18} className="shrink-0 mt-0.5" />
            <span>{entry.reflection}</span>
          </p>

          <Link
            to={`/quran/${entry.surah}?ayah=${entry.ayah}`}
            className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
          >
            Read the full Surah <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
