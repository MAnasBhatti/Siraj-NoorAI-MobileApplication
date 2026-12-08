import { useState, useEffect } from 'react';
import { QURAN_VOCAB, VOCAB_CATEGORIES } from '../data/quranVocab';
import Flashcard from '../components/Vocab/Flashcard';
import MatchingGame from '../components/Vocab/MatchingGame';
import { Search, Sparkles, Gamepad2, BookOpen, Bookmark, Trophy, RotateCcw } from 'lucide-react';

function Vocab() {
  const [mode, setMode] = useState('explorer'); // 'explorer' | 'game'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);

  useEffect(() => {
    const storedFavs = JSON.parse(localStorage.getItem('vocabFavorites') || '[]');
    setFavorites(storedFavs);
  }, []);

  const toggleFavorite = (id) => {
    let newFavs;
    if (favorites.includes(id)) {
      newFavs = favorites.filter(f => f !== id);
    } else {
      newFavs = [...favorites, id];
    }
    setFavorites(newFavs);
    localStorage.setItem('vocabFavorites', JSON.stringify(newFavs));
  };

  // Filter Vocabulary
  const filteredVocab = QURAN_VOCAB.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = 
      item.englishMeaning.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.transliteration.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.arabic.includes(searchQuery);
    const matchesFavorite = showOnlyFavorites ? favorites.includes(item.id) : true;

    return matchesCategory && matchesSearch && matchesFavorite;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 text-white pb-32">
      
      {/* HERO BANNER */}
      <div className="relative rounded-[2.5rem] bg-gradient-to-r from-amber-500/10 via-[#191e2e] to-indigo-600/10 border border-white/10 p-8 md:p-12 mb-10 overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="text-center md:text-left max-w-2xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400 font-bold text-xs uppercase tracking-widest mb-4">
              <Sparkles size={14} /> Quranic Vocabulary Magic
            </div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white tracking-tight mb-4 drop-shadow-md">
              Word Magic <span className="text-amber-400">🔮</span>
            </h1>
            
            <p className="text-slate-300 text-base md:text-lg leading-relaxed">
              Explore beautiful words from the Holy Quran with interactive 3D flip cards, audio pronunciations, and fun matching games!
            </p>
          </div>

          {/* Mode Selector Tabs */}
          <div className="flex bg-[#111420]/80 p-2 rounded-3xl border border-white/10 shrink-0 shadow-inner">
            <button
              onClick={() => setMode('explorer')}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all duration-300 ${
                mode === 'explorer'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 shadow-[0_0_20px_rgba(245,158,11,0.4)] scale-105'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen size={18} /> Flashcards
            </button>
            <button
              onClick={() => setMode('game')}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all duration-300 ${
                mode === 'game'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 shadow-[0_0_20px_rgba(245,158,11,0.4)] scale-105'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Gamepad2 size={18} /> Matching Game
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: FLASHCARD EXPLORER */}
      {mode === 'explorer' && (
        <>
          {/* Controls Bar: Search & Categories */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
            
            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search word in English or Arabic..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#131722] border border-white/10 rounded-full pl-12 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400/50 transition-colors shadow-inner"
              />
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 no-scrollbar">
              {VOCAB_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-5 py-2 rounded-full font-bold text-xs transition-all whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-amber-500 text-slate-900 shadow-md'
                      : 'bg-[#131722] text-slate-400 hover:text-white border border-white/5'
                  }`}
                >
                  {cat}
                </button>
              ))}

              <button
                onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                className={`flex items-center gap-1.5 px-5 py-2 rounded-full font-bold text-xs transition-all whitespace-nowrap border ${
                  showOnlyFavorites
                    ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                    : 'bg-[#131722] text-slate-400 hover:text-white border-white/5'
                }`}
              >
                <Bookmark size={14} fill={showOnlyFavorites ? "currentColor" : "none"} />
                Favorites ({favorites.length})
              </button>
            </div>
          </div>

          {/* Flashcards Grid */}
          {filteredVocab.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVocab.map((item) => (
                <Flashcard
                  key={item.id}
                  item={item}
                  isFavorite={favorites.includes(item.id)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="bg-[#131722] border border-white/10 rounded-3xl p-12 text-center my-12">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 text-3xl">
                🔍
              </div>
              <h3 className="text-xl font-bold text-white mb-2">No Words Found</h3>
              <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
                Try searching for a different word or clear your category filter to explore all Quranic vocabulary.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setShowOnlyFavorites(false);
                }}
                className="px-6 py-2.5 rounded-full bg-amber-500 text-slate-900 font-bold text-xs hover:scale-105 transition-transform"
              >
                Reset Filters
              </button>
            </div>
          )}
        </>
      )}

      {/* MODE 2: MATCHING GAME */}
      {mode === 'game' && (
        <MatchingGame 
          vocabList={QURAN_VOCAB}
          onBackToExplorer={() => setMode('explorer')}
        />
      )}

    </div>
  );
}

export default Vocab;
