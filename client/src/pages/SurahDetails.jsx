import { useState, useEffect, useRef, Fragment } from 'react';
import API_BASE from '../services/api';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Info, DownloadCloud, CheckCircle2, Star, Bookmark } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import AudioPlayer from '../components/AudioPlayer';
import PracticeRecitation from '../components/Quran/PracticeRecitation';
import WordMeaningSheet from '../components/Quran/WordMeaningSheet';
import { colorizeTajweed, splitAyahWords, firstArabicLetter, TAJWEED_KID_LEGEND } from '../utils/tajweedColors';
import { fetchSurahWords, getWordInfo } from '../services/wordByWord';
import { getAyahBookmarks, toggleAyahBookmark, AYAH_BOOKMARKS_EVENT } from '../services/ayahBookmarks';

// Helper to convert Al Quran Cloud's custom bracket syntax to HTML spans
const parseTajweed = (text) => {
  if (!text) return "";
  let parsedText = text.replace(/\[([^\[\]]+)\[([^\]]+)\]/g, (match, rule, content) => {
    let className = "";
    if (rule.startsWith('n') || rule.startsWith('p') || rule.startsWith('m') || rule.startsWith('o')) {
      className = "madd";
    } else if (rule.startsWith('q')) {
      className = "qalaqah";
    } else if (rule.startsWith('c')) {
      className = "ghunnah";
    } else if (rule.startsWith('s')) {
      className = "ikhafa";
    } else if (rule.startsWith('f')) {
      className = "idgham_wo_ghunnah";
    } else if (rule.startsWith('a')) {
      className = "idgham_ghunnah";
    } else if (rule.startsWith('i')) {
      className = "iqlab";
    } else if (rule.startsWith('l')) {
      className = "lam_shamsiyyah";
    } else if (rule.startsWith('h')) {
      className = "hamzat_wasl";
    }
    if (!className) return content;
    return `<span class="tajweed ${className}">${content}</span>`;
  });

  parsedText = parsedText.replace(/([\u06D6-\u06DC])/g, (match) => {
    let title = "";
    let className = "";
    if (match === '\u06D8') {
      title = "مـ - Compulsory Stop (Waqf e Lazim)";
      className = "waqf-lazim";
    } else if (match === '\u06DA') {
      title = "ج - Permissible Stop (Waqf e Jaaiz)";
      className = "waqf-jaaiz";
    } else if (match === '\u06D9') {
      title = "لا - No need of stopping (Laa)";
      className = "waqf-laa";
    } else if (match === '\u06D6') {
      title = "صلي - Preference for continuation (Al-Wasl Awlaa)";
      className = "waqf-wasl";
    } else if (match === '\u06D7') {
      title = "قلى - Preference for stopping (Al-Waqf Awlaa)";
      className = "waqf-qif";
    } else if (match === '\u06DB') {
      title = "∴ - Embracing Stop (Mu'anaqah)";
      className = "waqf-muanaqah";
    } else if (match === '\u06DC') {
      title = "س - Silence Symbol (Saktah)";
      className = "waqf-saktah";
    }
    return `<span class="waqf-symbol ${className}" title="${title}">${match}</span>`;
  });

  return parsedText;
};

export default function SurahDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [surah, setSurah] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLegend, setShowLegend] = useState(true);
  const [legendTab, setLegendTab] = useState('tajweed');
  
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [masteredAyahs, setMasteredAyahs] = useState([]);

  // Hide & Recite state, per ayah number: { [ayahNumber]: { hidden, peeking } }
  const [hideState, setHideState] = useState({});
  const peekTimersRef = useRef({});

  // Phase 6 — Recite & Reveal state, per ayah number:
  // { [ayahNumber]: { active, revealed } } — PracticeRecitation advances
  // `revealed` live while the child recites; words before it render clear.
  const [revealState, setRevealState] = useState({});

  const handleToggleReveal = (ayahNumber, enabled) => {
    setRevealState(prev => ({
      ...prev,
      [ayahNumber]: { active: enabled, revealed: 0 }
    }));
  };

  const handleRevealProgress = (ayahNumber, revealed) => {
    setRevealState(prev => {
      const cur = prev[ayahNumber];
      if (!cur?.active || (cur.revealed || 0) === revealed) return prev;
      return { ...prev, [ayahNumber]: { ...cur, revealed } };
    });
  };

  // ── Phase 4 (Furqan-inspired): Tajweed Colours, Tap-a-Word, Ayah Bookmarks ──
  const [searchParams] = useSearchParams();
  const [tajweedOn, setTajweedOn] = useState(false);
  const [wordMode, setWordMode] = useState(false);
  const [surahWords, setSurahWords] = useState(null); // { [ayahNumber]: [{text, transliteration, meaning}] }
  const wordsRequestedRef = useRef(false);
  const [selectedWord, setSelectedWord] = useState(null); // { word, info }
  const [ayahBookmarkKeys, setAyahBookmarkKeys] = useState([]); // ["surah:ayah", …]
  const [highlightAyah, setHighlightAyah] = useState(null);

  const handleToggleHide = (ayahNumber, enabled) => {
    setHideState(prev => ({
      ...prev,
      [ayahNumber]: { hidden: enabled, peeking: false }
    }));
  };

  const handlePeek = (ayahNumber) => {
    setHideState(prev => ({
      ...prev,
      [ayahNumber]: { hidden: true, peeking: true }
    }));
    if (peekTimersRef.current[ayahNumber]) {
      clearTimeout(peekTimersRef.current[ayahNumber]);
    }
    // Reveal for 3 seconds, then hide again
    peekTimersRef.current[ayahNumber] = setTimeout(() => {
      setHideState(prev => ({
        ...prev,
        [ayahNumber]: { hidden: true, peeking: false }
      }));
    }, 3000);
  };

  useEffect(() => {
    const loadMastered = () => {
      const key = user?.id ? `masteredAyahs_${user.id}` : 'masteredAyahs_guest';
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      setMasteredAyahs(data);
    };

    loadMastered();
    window.addEventListener('quranProgressUpdated', loadMastered);
    window.addEventListener('storage', loadMastered);
    return () => {
      window.removeEventListener('quranProgressUpdated', loadMastered);
      window.removeEventListener('storage', loadMastered);
    };
  }, [user]);

  // Load ayah bookmarks (localStorage, same pattern as story bookmarks)
  useEffect(() => {
    const loadBookmarks = () => {
      setAyahBookmarkKeys(getAyahBookmarks().map(b => `${b.surahNumber}:${b.ayahNumber}`));
    };
    loadBookmarks();
    window.addEventListener(AYAH_BOOKMARKS_EVENT, loadBookmarks);
    window.addEventListener('storage', loadBookmarks);
    return () => {
      window.removeEventListener(AYAH_BOOKMARKS_EVENT, loadBookmarks);
      window.removeEventListener('storage', loadBookmarks);
    };
  }, []);

  // Lazily fetch Quran.com word-by-word data the first time Tap-a-Word opens.
  useEffect(() => {
    if (wordMode && !wordsRequestedRef.current) {
      wordsRequestedRef.current = true;
      fetchSurahWords(id).then(data => setSurahWords(data || {}));
    }
  }, [wordMode, id]);

  // Deep-link support: /quran/:id?ayah=N scrolls to and highlights that ayah
  // (used by Ayah Bookmarks and the Daily Ayah card).
  useEffect(() => {
    const target = parseInt(searchParams.get('ayah') || '', 10);
    if (!surah || !target) return;
    const scrollTimer = setTimeout(() => {
      document.getElementById(`ayah-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightAyah(target);
      setTimeout(() => setHighlightAyah(null), 3000);
    }, 350);
    return () => clearTimeout(scrollTimer);
  }, [surah, searchParams]);

  const handleToggleAyahBookmark = (ayah) => {
    toggleAyahBookmark({
      surahNumber: surah.number,
      surahName: surah.name,
      englishName: surah.englishName,
      ayahNumber: ayah.numberInSurah,
      text: ayah.text,
    });
  };

  // Words of an ayah aligned with the displayed text, or null when the
  // Quran.com word list doesn't line up with the ayah's tokens (then tapping
  // falls back to the local Word Bank / "coming soon" message).
  const alignedWordsFor = (ayah) => {
    const words = surahWords?.[ayah.numberInSurah];
    if (!words || words.length === 0) return null;
    const wordTokens = splitAyahWords(ayah.text).filter(t => !t.isMarker);
    return wordTokens.length === words.length ? words : null;
  };

  const handleWordTap = (displayWord, quranWord) => {
    setSelectedWord({ word: displayWord, info: getWordInfo(displayWord, quranWord) });
  };

  useEffect(() => {
    fetch(`${API_BASE}/api/quran/surah/${id}`)
      .then(res => res.json())
      .then(data => {
        setSurah(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load surah:", err);
        setLoading(false);
      });
      
    if ('caches' in window) {
      caches.open('quran-data').then(cache => {
        cache.match(`${API_BASE}/api/quran/surah/${id}`).then(response => {
          if (response) setIsDownloaded(true);
        });
      });
    }
  }, [id]);

  const handleDownload = async () => {
    if (!surah || isDownloading) return;
    try {
      setIsDownloading(true);
      setDownloadProgress(0);
      
      const totalAyahs = surah.ayahs.length;
      let completed = 0;

      // Ensure JSON data is cached (usually Workbox NetworkFirst does this, but we explicitly cache it to be safe)
      if ('caches' in window) {
        const dataCache = await caches.open('quran-data');
        await dataCache.add(`${API_BASE}/api/quran/surah/${id}`);
      }

      // Download all audio files in parallel batches (e.g. 5 at a time) to avoid browser limitations
      const audioUrls = surah.ayahs.map(a => `${API_BASE}/api/quran/audio?url=${encodeURIComponent(a.audio)}`);
      
      const batchSize = 5;
      for (let i = 0; i < audioUrls.length; i += batchSize) {
        const batch = audioUrls.slice(i, i + batchSize);
        await Promise.all(batch.map(async (url) => {
          try {
            // Making a normal fetch request allows Workbox CacheFirst runtime rule to intercept and cache it
            // We no longer need no-cors because the proxy adds CORS headers
            await fetch(url);
          } catch (e) {
            console.error("Failed to fetch audio for cache", url, e);
          }
          completed++;
          setDownloadProgress(Math.round((completed / totalAyahs) * 100));
        }));
      }

      setIsDownloaded(true);
    } catch (err) {
      console.error("Download failed", err);
    } finally {
      setIsDownloading(false);
      setTimeout(() => setDownloadProgress(0), 2000);
    }
  };

  // Phase 6 — Recite & Reveal rendering: words before the reveal pointer are
  // clear with a soft green highlight; the rest stay blurred until recited.
  const renderRevealText = (ayah, revealed) => {
    const words = ayah.text.split(/\s+/).filter(Boolean);
    return words.map((word, i) => (
      <span
        key={i}
        className={
          i < revealed
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 rounded-lg px-1 transition-all duration-500'
            : 'blur-md select-none transition-all duration-500'
        }
      >
        {word}{' '}
      </span>
    ));
  };

  // Renders the inside of the ayah text area for the active Phase 4 modes.
  const renderAyahText = (ayah) => {
    if (wordMode) {
      const tokens = splitAyahWords(ayah.text);
      const aligned = alignedWordsFor(ayah);
      let wordIndex = 0;
      return tokens.map((tok, i) => {
        if (tok.isMarker) {
          return (
            <Fragment key={i}>
              <span>{tok.text}</span>{' '}
            </Fragment>
          );
        }
        const quranWord = aligned ? aligned[wordIndex] : null;
        wordIndex++;
        const nextToken = tokens.slice(i + 1).find(t => !t.isMarker);
        const followingLetter = nextToken ? firstArabicLetter(nextToken.text) : null;
        return (
          <Fragment key={i}>
            <button
              type="button"
              onClick={() => handleWordTap(tok.text, quranWord)}
              className="inline cursor-pointer rounded-lg px-1 -mx-0.5 hover:bg-palm-500/15 active:bg-palm-500/30 transition-colors"
              aria-label={`Word meaning: ${tok.text}`}
            >
              {tajweedOn
                ? colorizeTajweed(tok.text, { followingLetter }).map((seg, j) => (
                    <span key={j} className={seg.className ? `tajweed ${seg.className}` : undefined}>
                      {seg.text}
                    </span>
                  ))
                : tok.text}
            </button>{' '}
          </Fragment>
        );
      });
    }
    if (tajweedOn) {
      return colorizeTajweed(ayah.text).map((seg, i) => (
        <span key={i} className={seg.className ? `tajweed ${seg.className}` : undefined}>
          {seg.text}
        </span>
      ));
    }
    return <span dangerouslySetInnerHTML={{ __html: parseTajweed(ayah.text) }} />;
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
      </div>
    );
  }

  const totalAyahsCount = surah?.ayahs?.length || 0;
  const surahMasteredCount = surah?.ayahs?.filter(a => masteredAyahs.includes(`${surah.number}:${a.numberInSurah}`)).length || 0;
  const masteryPercent = totalAyahsCount > 0 ? Math.round((surahMasteredCount / totalAyahsCount) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <Link to="/quran" className="inline-flex items-center gap-2 min-h-[44px] text-slate-500 dark:text-slate-400 hover:text-palm-600 dark:hover:text-gold-400 font-semibold transition-colors mb-2">
          <ArrowLeft size={16} /> Back to Index
        </Link>
        <div className="p-6 md:p-8 rounded-[2rem] text-center relative overflow-hidden bg-gradient-to-br from-palm-800 via-palm-600 to-teal-600 border border-gold-400/40 shadow-lift">
          <div className="absolute inset-0 pattern-islamic-gold pointer-events-none"></div>
          <div className="absolute -top-16 -right-16 w-56 h-56 bg-gold-400/20 rounded-full blur-3xl pointer-events-none"></div>
          <span className="relative z-10 inline-block text-[10px] font-black uppercase tracking-[0.25em] text-gold-300 bg-white/10 border border-gold-400/30 px-3 py-1 rounded-full mb-3">
            Surah {surah.number}
          </span>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 relative z-10">{surah.englishName}</h1>
          <p className="text-gold-300 font-semibold mb-4 relative z-10">{surah.englishNameTranslation} • {surah.revelationType}</p>
          <h2 className="text-4xl md:text-5xl font-nastaliq text-white opacity-95 relative z-10 leading-relaxed">{surah.name}</h2>

          <div className="flex items-center justify-center gap-4 mt-6 relative z-10 flex-wrap">
            <button
              onClick={handleDownload}
              disabled={isDownloaded || isDownloading}
              className={`flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-full text-sm font-bold transition-all ${
                isDownloaded ? 'bg-white/20 text-emerald-200 cursor-default border border-white/25' :
                isDownloading ? 'bg-white/15 text-gold-300 cursor-wait border border-white/25' :
                'bg-white/15 text-white hover:bg-white/25 border border-white/25 active:scale-95'
              }`}
            >
              {isDownloaded ? (
                <><CheckCircle2 size={16} /> Saved Offline</>
              ) : isDownloading ? (
                <><Loader2 size={16} className="animate-spin" /> {downloadProgress}% Downloading...</>
              ) : (
                <><DownloadCloud size={16} /> Download Offline</>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Recitation Mastery Banner */}
      <div className="card-surface p-5 rounded-[2rem] mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gold-400/15 border border-gold-400/40 flex items-center justify-center text-gold-500 font-bold shadow-soft">
            <Star className="fill-gold-400 text-gold-500" size={24} />
          </div>
          <div>
            <h3 className="text-palm-950 dark:text-white font-bold text-base flex items-center gap-2">
              Surah Recitation Mastery
              {masteryPercent === 100 && <span className="text-xs bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-500/30 font-bold">Complete! 🌟</span>}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {surahMasteredCount} of {totalAyahsCount} Ayahs Mastered with 100% Recitation Accuracy
            </p>
          </div>
        </div>

        <div className="w-full md:w-48">
          <div className="flex justify-between text-xs font-bold text-gold-600 dark:text-gold-400 mb-1">
            <span>Mastery Progress</span>
            <span>{masteryPercent}%</span>
          </div>
          <div className="w-full bg-palm-900/10 dark:bg-slate-900 h-3 rounded-full overflow-hidden p-0.5 border border-palm-900/10 dark:border-white/10">
            <div
              className="bg-gradient-to-r from-gold-400 to-gold-500 h-full rounded-full transition-all duration-500 shadow-gold-glow"
              style={{ width: `${masteryPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Rules Legend */}
      <div className="mb-8">
        <button
          onClick={() => setShowLegend(!showLegend)}
          className="flex items-center gap-2 min-h-[44px] text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-palm-600 dark:hover:text-white transition-colors mx-auto"
        >
          <Info size={16} /> {showLegend ? 'Hide' : 'Show'} Quran Rules Legend
        </button>
        {showLegend && (
          <div className="card-surface p-5 rounded-[2rem] mt-4 animate-fade-in-up">
            <div className="flex border-b border-palm-900/10 dark:border-white/5 pb-2 mb-4 justify-center gap-6">
              <button
                onClick={() => setLegendTab('tajweed')}
                className={`pb-2 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${legendTab === 'tajweed' ? 'text-gold-600 dark:text-gold-400 border-gold-500' : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-palm-700 dark:hover:text-white'}`}
              >
                Tajweed Rules
              </button>
              <button
                onClick={() => setLegendTab('stopping')}
                className={`pb-2 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${legendTab === 'stopping' ? 'text-gold-600 dark:text-gold-400 border-gold-500' : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-palm-700 dark:hover:text-white'}`}
              >
                Quran Stopping Rules (Waqf)
              </button>
            </div>
            
            {legendTab === 'tajweed' ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#22c55e]"></span><span className="text-slate-600 dark:text-slate-300">Ghunnah (Nasalization)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#3b82f6]"></span><span className="text-slate-600 dark:text-slate-300">Ikhfa (Hidden)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#94a3b8]"></span><span className="text-slate-600 dark:text-slate-300">Idgham (Merge)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#06b6d4]"></span><span className="text-slate-600 dark:text-slate-300">Iqlab (Conversion)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#f59e0b]"></span><span className="text-slate-600 dark:text-slate-300">Qalqalah (Echoing)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#ef4444]"></span><span className="text-slate-600 dark:text-slate-300">Madd (Prolongation)</span></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[#f43f5e] font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    مـ
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">مـ (Waqf e Lazim)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Compulsory Stop: You must stop to avoid changing the meaning.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[#3b82f6] font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    ج
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">ج (Waqf e Jaaiz)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Permissible Stop: You can pause or continue. Stopping is preferred.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-[#dc2626] font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    لا
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">لا (Laa)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">No Stopping: Do not stop at this mark to preserve flow/meaning.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] font-bold text-sm flex items-center justify-center shrink-0 font-urdu">
                    صلی
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">صلی (Al-Wasl Awlaa)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Preference for Continuation: Better to continue without pausing.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[#f59e0b] font-bold text-sm flex items-center justify-center shrink-0 font-urdu">
                    قلی
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">قلی (Al-Waqf Awlaa)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Preference for Stopping: Stopping here is better.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[#a855f7] font-bold text-base flex items-center justify-center shrink-0">
                    ∴
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">∴ (Mu'anaqah)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Embracing Stop: You must pause at one of the two symbols, but not both.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-[#eab308] font-bold text-base flex items-center justify-center shrink-0 font-urdu">
                    س
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">س / ؀ (Saktah)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Silence Symbol: Pause briefly without breaking/taking breath.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-[#eab308] font-bold text-xs flex items-center justify-center shrink-0 font-urdu">
                    وقفہ
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">وقفہ (Waqfah)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Longer Pause: Pause for longer without breaking/taking breath.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    ط
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">ط (Waqf e Mutlaq)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Absolute Pause: Pause, take a breath, and then continue.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    ۝
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-palm-950 dark:text-white font-semibold text-sm block mb-0.5">۝ (Waqf e Taam)</span>
                    <span className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed block">Conclusion of Verse: Standard recommendation to pause at the end of an Ayah.</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Phase 4: Learning Tools (Furqan-inspired) — Phase 5 segmented pill control.
          (Hide & Recite lives in each ayah's PracticeRecitation card, same pill language.) */}
      <div className="mb-8">
        <div className="flex items-center justify-center">
          <div className="segmented" role="group" aria-label="Surah learning tools">
            <button
              onClick={() => setTajweedOn(v => !v)}
              aria-pressed={tajweedOn}
              className={`segmented-btn ${tajweedOn ? 'segmented-btn-active' : ''}`}
            >
              🎨 Tajweed Colours {tajweedOn && <span className="text-[10px] font-black bg-white/25 px-2 py-0.5 rounded-full">ON</span>}
            </button>
            <button
              onClick={() => setWordMode(v => !v)}
              aria-pressed={wordMode}
              className={`segmented-btn ${wordMode ? 'segmented-btn-active-gold' : ''}`}
            >
              🔤 Tap-a-Word {wordMode && <span className="text-[10px] font-black bg-black/15 px-2 py-0.5 rounded-full">ON</span>}
            </button>
          </div>
        </div>

        {tajweedOn && (
          <div className="card-surface p-5 rounded-[2rem] mt-4 animate-fade-in-up">
            <p className="text-center text-gold-600 dark:text-gold-300 font-bold text-sm mb-1">
              🎨 Tajweed Colours — har rang ek awaaz sikhata hai!
            </p>
            <p className="text-center text-slate-500 dark:text-slate-400 text-xs mb-4">
              Every colour teaches a sound. This is a learning aid to help you read beautifully.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TAJWEED_KID_LEGEND.map(item => (
                <div key={item.className} className="flex items-center gap-2.5 text-sm">
                  <span className="w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-black/5 dark:ring-white/10" style={{ backgroundColor: item.color }}></span>
                  <span className="text-palm-950 dark:text-white font-semibold">{item.name}:</span>
                  <span className="text-slate-500 dark:text-slate-400">{item.kidText}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {wordMode && (
          <p className="text-center text-slate-600 dark:text-slate-300 font-medium text-sm mt-4 animate-fade-in-up">
            👆 Kisi bhi Arabic lafz ko tap karo — us ka matlab neeche khul jayega!
          </p>
        )}
      </div>

      {/* Ayahs */}
      <div className="space-y-8">
        {surah.ayahs.map(ayah => (
          <div
            key={ayah.numberInSurah}
            id={`ayah-${ayah.numberInSurah}`}
            className={`card-surface p-6 rounded-[2rem] group relative transition-shadow duration-500 ${
              highlightAyah === ayah.numberInSurah
                ? 'ring-2 ring-gold-400 shadow-gold-glow'
                : ''
            }`}
          >
            <div className="flex justify-between items-start mb-6 gap-6">
              <div className="flex items-center gap-2">
                <div className="relative w-11 h-11 shrink-0">
                  <div className="absolute inset-0 rotate-45 rounded-[12px] bg-gradient-to-br from-palm-500 to-palm-700 border-2 border-gold-400/70" />
                  <div className="absolute inset-0 flex items-center justify-center text-white font-black text-sm">
                    {ayah.numberInSurah}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleAyahBookmark(ayah)}
                  aria-pressed={ayahBookmarkKeys.includes(`${surah.number}:${ayah.numberInSurah}`)}
                  aria-label={ayahBookmarkKeys.includes(`${surah.number}:${ayah.numberInSurah}`) ? 'Remove ayah bookmark' : 'Bookmark this ayah'}
                  title={ayahBookmarkKeys.includes(`${surah.number}:${ayah.numberInSurah}`) ? 'Bookmarked! Tap to remove' : 'Bookmark this ayah'}
                  className="w-11 h-11 shrink-0 rounded-full bg-cream-100 dark:bg-night-800 flex items-center justify-center border border-palm-900/10 dark:border-white/10 hover:border-gold-400/60 active:scale-90 transition-all cursor-pointer"
                >
                  <Bookmark
                    size={17}
                    className={ayahBookmarkKeys.includes(`${surah.number}:${ayah.numberInSurah}`) ? 'fill-gold-400 text-gold-500' : 'text-slate-400'}
                  />
                </button>
                {masteredAyahs.includes(`${surah.number}:${ayah.numberInSurah}`) && (
                  <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
                    <CheckCircle2 size={14} /> Mastered (100%)
                  </span>
                )}
              </div>

              {/* The Uthmani Text (blurred in Hide & Recite mode). Phase 4 modes:
                  Tap-a-Word buttons, Tajweed Colours, or the classic rendering. */}
              <div
                className={`text-right text-3xl md:text-4xl font-quran leading-[2.5] md:leading-[3] text-palm-950 dark:text-white flex-1 transition-all duration-300 ${
                  hideState[ayah.numberInSurah]?.hidden && !hideState[ayah.numberInSurah]?.peeking
                    ? 'blur-lg select-none pointer-events-none'
                    : ''
                }`}
                dir="rtl"
                aria-hidden={!!(hideState[ayah.numberInSurah]?.hidden && !hideState[ayah.numberInSurah]?.peeking)}
              >
                {revealState[ayah.numberInSurah]?.active
                  ? renderRevealText(ayah, revealState[ayah.numberInSurah]?.revealed || 0)
                  : renderAyahText(ayah)}
              </div>
            </div>

            {/* Translations */}
            <div className="space-y-4">
              {/* Urdu Translation */}
              <p className="text-slate-600 dark:text-slate-300 text-lg font-nastaliq text-right leading-loose text-xl" dir="rtl">
                {ayah.translation?.ur}
              </p>

              {/* English Translation */}
              <p className="text-slate-500 dark:text-slate-400 text-lg leading-relaxed text-left" dir="ltr">
                {ayah.translation?.en}
              </p>
            </div>

            {/* Listen and Practice */}
            <div className="mt-6 pt-6 border-t border-palm-900/10 dark:border-white/5">
              <AudioPlayer audioUrl={`${API_BASE}/api/quran/audio?url=${encodeURIComponent(ayah.audio)}`} storyId={null} />
              <PracticeRecitation
                surahNumber={surah.number}
                ayahNumber={ayah.numberInSurah}
                targetText={ayah.text}
                hideMode={!!hideState[ayah.numberInSurah]?.hidden}
                onToggleHideMode={(enabled) => handleToggleHide(ayah.numberInSurah, enabled)}
                onPeek={() => handlePeek(ayah.numberInSurah)}
                revealMode={!!revealState[ayah.numberInSurah]?.active}
                onToggleRevealMode={(enabled) => handleToggleReveal(ayah.numberInSurah, enabled)}
                onRevealProgress={(count) => handleRevealProgress(ayah.numberInSurah, count)}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Tap-a-Word bottom sheet */}
      <WordMeaningSheet selection={selectedWord} onClose={() => setSelectedWord(null)} />
    </div>
  );
}
