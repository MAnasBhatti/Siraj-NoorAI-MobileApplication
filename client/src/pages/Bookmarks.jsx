import { useState, useEffect } from "react";
import API_BASE from '../services/api';
import StoryCard from "../components/StoryCard";
import SearchBar from "../components/SearchBar";
import CategoryFilter from "../components/CategoryFilter";
import { Bookmark, Loader2, AlertCircle, Trash2, ArrowRight, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { getAyahBookmarks, removeAyahBookmark, AYAH_BOOKMARKS_EVENT } from "../services/ayahBookmarks";

function Bookmarks() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ayahBookmarks, setAyahBookmarks] = useState([]);

  // Ayah bookmarks are local (Phase 4) — load instantly, keep in sync.
  useEffect(() => {
    const load = () => setAyahBookmarks(getAyahBookmarks());
    load();
    window.addEventListener(AYAH_BOOKMARKS_EVENT, load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener(AYAH_BOOKMARKS_EVENT, load);
      window.removeEventListener('storage', load);
    };
  }, []);
  
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("All");

  useEffect(() => {
    fetch(`${API_BASE}/api/stories`)
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch stories");
        return res.json();
      })
      .then(data => {
        const bookmarkedIds = JSON.parse(localStorage.getItem('bookmarks') || '[]');
        const bookmarkedStories = data.filter(s => bookmarkedIds.includes(s.id));
        setStories(bookmarkedStories);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError("Could not load stories. Please try again later.");
        setLoading(false);
      });
  }, []);

  const filteredStories = stories.filter((story) => {
    const matchesSearch = story.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      selected === "All" || story.category === selected;

    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col justify-center items-center text-white">
        <Loader2 size={64} className="text-amber-400 animate-spin mb-6" />
        <h2 className="text-2xl font-bold text-amber-300">Loading your bookmarks...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[70vh] flex flex-col justify-center items-center text-white text-center px-4">
        <AlertCircle size={80} className="text-rose-400 mb-6" />
        <h2 className="text-3xl font-bold text-amber-300 mb-8">{error}</h2>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 md:py-20 min-h-screen">

      <div className="flex flex-col items-center justify-center text-center mb-12">
        <div className="bg-amber-400/20 p-4 rounded-full text-amber-400 mb-6 border border-amber-400/20 shadow-[0_0_30px_rgba(251,191,36,0.15)]">
          <Bookmark size={40} />
        </div>
        <h1 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500 mb-4 tracking-tight drop-shadow-sm">
          Bookmarked Stories
        </h1>
        <p className="text-lg text-slate-400 font-medium bg-white/5 px-6 py-2 rounded-full border border-white/10 shadow-inner">
          {filteredStories.length} Stories Available
        </p>
      </div>

      {/* ── Phase 4: Ayah Bookmarks ─────────────────────────────────── */}
      {ayahBookmarks.length > 0 && (
        <div className="mb-14">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-amber-400/20 p-2.5 rounded-full text-amber-400 border border-amber-400/20">
              <BookOpen size={22} />
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white">
              My Ayah Bookmarks
              <span className="ml-3 text-sm align-middle bg-amber-500/20 text-amber-300 px-3 py-1 rounded-full border border-amber-400/30 font-bold">
                {ayahBookmarks.length} saved
              </span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ayahBookmarks.map((b) => (
              <div
                key={`${b.surahNumber}:${b.ayahNumber}`}
                className="glass-panel p-5 rounded-3xl border border-white/5 hover:border-amber-400/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/25 px-3 py-1 rounded-full">
                    Surah {b.englishName} • Ayah {b.ayahNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAyahBookmark(b.surahNumber, b.ayahNumber)}
                    aria-label={`Remove bookmark for Surah ${b.englishName} ayah ${b.ayahNumber}`}
                    title="Remove bookmark"
                    className="w-9 h-9 shrink-0 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-rose-400 hover:border-rose-400/40 transition-colors cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <p className="text-right font-quran text-2xl leading-[2] text-white line-clamp-3 mb-4" dir="rtl">
                  {b.text}
                </p>
                <Link
                  to={`/quran/${b.surahNumber}?ayah=${b.ayahNumber}`}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-amber-500 text-slate-900 font-bold text-sm hover:bg-amber-400 transition-colors"
                >
                  Go to this Ayah <ArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass-panel p-6 rounded-3xl mb-12 flex flex-col md:flex-row gap-6 items-center">
        <div className="w-full md:w-1/2">
          <SearchBar search={search} setSearch={setSearch} />
        </div>
        <div className="w-full md:w-1/2 overflow-x-auto pb-2 md:pb-0 hide-scrollbar">
          <CategoryFilter selected={selected} setSelected={setSelected} />
        </div>
      </div>

      {filteredStories.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
          {filteredStories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 glass-panel rounded-3xl mt-8">
          <div className="text-6xl mb-4 opacity-50">🔍</div>
          <h3 className="text-2xl font-bold text-white mb-2">No bookmarks found</h3>
          <p className="text-slate-400 mb-6">You haven't bookmarked any stories matching this filter.</p>
          <Link to="/stories" className="bg-amber-500 text-slate-900 px-6 py-3 rounded-full font-bold">
             Browse Stories
          </Link>
        </div>
      )}

    </div>
  );
}

export default Bookmarks;
