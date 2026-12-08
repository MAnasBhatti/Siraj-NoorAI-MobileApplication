import { useState, useEffect } from 'react';
import API_BASE from '../services/api';
import { Link } from 'react-router-dom';
import { BookOpen, Search, Loader2, Sparkles, CheckCircle2, Star, History } from 'lucide-react';
import useAuth from '../hooks/useAuth';

export default function Quran() {
  const { user } = useAuth();
  const [surahs, setSurahs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [masteredAyahs, setMasteredAyahs] = useState([]);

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

  useEffect(() => {
    fetch(`${API_BASE}/api/quran/surahs`)
      .then(res => res.json())
      .then(data => {
        setSurahs(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load surahs:", err);
        setLoading(false);
      });
  }, []);

  const filteredSurahs = surahs.filter(s => 
    s.englishName.toLowerCase().includes(search.toLowerCase()) || 
    s.name.includes(search) || 
    s.number.toString() === search
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-palm-950 dark:text-white mb-2 flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-palm-500 to-palm-700 text-white flex items-center justify-center shadow-palm-glow rotate-3">
              <BookOpen size={22} />
            </span>
            Juz' Amma — Para 30
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Read, listen, and practice your recitation of the last Juz of the Quran.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/recitation-history"
            className="flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-full card-surface text-slate-700 dark:text-slate-200 font-bold text-sm btn-press"
          >
            <History size={16} className="text-gold-500" /> My Recitation History
          </Link>
          <Link
            to="/vocab"
            className="flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 font-black text-sm shadow-gold-glow btn-press"
          >
            <Sparkles size={16} /> Explore Word Magic 🔮
          </Link>
        </div>
      </div>

      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          placeholder="Search by Surah name or number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white dark:bg-night-900 border border-palm-900/15 dark:border-white/10 rounded-full py-4 pl-12 pr-4 text-palm-950 dark:text-white placeholder-slate-400 focus:outline-none focus:border-palm-500 focus:ring-2 focus:ring-palm-500/30 transition-all shadow-soft dark:shadow-none"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSurahs.map(surah => {
            const countMastered = masteredAyahs.filter(a => a.startsWith(`${surah.number}:`)).length;
            const isFullyMastered = countMastered > 0 && countMastered === surah.numberOfAyahs;

            return (
              <Link
                key={surah.number}
                to={`/quran/${surah.number}`}
                className={`card-surface p-4 flex items-center gap-4 transition-all group rounded-3xl relative overflow-hidden card-pop ${
                  isFullyMastered ? 'ring-2 ring-gold-400 shadow-gold-glow' : ''
                }`}
              >
                {/* Surah number medallion — rotated diamond with gold ring */}
                <div className="relative w-12 h-12 shrink-0">
                  <div className="absolute inset-0 rotate-45 rounded-[14px] bg-gradient-to-br from-palm-500 to-palm-700 border-2 border-gold-400/70 shadow-palm-glow group-hover:rotate-[135deg] transition-transform duration-500" />
                  <div className="absolute inset-0 flex items-center justify-center text-white font-black text-sm">
                    {surah.number}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-palm-950 dark:text-white group-hover:text-palm-600 dark:group-hover:text-gold-300 transition-colors truncate">
                    {surah.englishName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-medium">
                    {surah.englishNameTranslation} • {surah.numberOfAyahs} Ayahs
                  </p>

                  {countMastered > 0 && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-gold-600 dark:text-gold-400">
                      <Star size={10} className="fill-gold-400 text-gold-400" />
                      <span>{countMastered}/{surah.numberOfAyahs} Mastered</span>
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <h3 className="font-nastaliq text-xl text-palm-800 dark:text-white opacity-90">{surah.name}</h3>
                </div>
                {isFullyMastered && (
                  <CheckCircle2 size={18} className="absolute top-2.5 right-2.5 text-gold-500 fill-gold-100 dark:fill-transparent" />
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
