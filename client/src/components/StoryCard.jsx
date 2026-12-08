import { Link } from "react-router-dom";
import { Bookmark, ArrowRight, Film, Clock, Baby } from "lucide-react";
import { useState, useEffect } from "react";
import { getStoryVideoUrl } from "../utils/storyVideos";

function StoryCard({ story }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  const videoUrl = getStoryVideoUrl(story);

  useEffect(() => {
    if (story?.id) {
      const bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
      setIsBookmarked(bookmarks.includes(story.id));
    }
  }, [story?.id]);

  const toggleBookmark = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
    let newBookmarks;
    if (bookmarks.includes(story.id)) {
      newBookmarks = bookmarks.filter(b => b !== story.id);
      setIsBookmarked(false);
    } else {
      newBookmarks = [...bookmarks, story.id];
      setIsBookmarked(true);
    }
    localStorage.setItem('bookmarks', JSON.stringify(newBookmarks));
  };

  const hue = story.title.length * 15 % 360;
  const gradient = story.color || `linear-gradient(135deg, hsl(${hue}, 80%, 40%), hsl(${hue + 30}, 90%, 30%))`;
  // Optional metadata — badges render only when the story data provides them
  const ageLabel = story.ageGroup || story.ageRange || (story.age ? `Age ${story.age}` : null);
  const durationLabel = story.duration || story.readingTime || story.durationLabel || null;

  return (
    <div
      className="rounded-[2rem] p-6 md:p-8 shadow-lift transition-all duration-500 relative group overflow-hidden flex flex-col h-full hover:-translate-y-2 active:scale-[0.98] border border-white/25"
      style={{ background: `linear-gradient(160deg, rgba(0,0,0,0.02), rgba(0,0,0,0.32)), ${gradient}` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Islamic pattern + decorative glow */}
      <div className="absolute inset-0 pattern-islamic-white pointer-events-none"></div>
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-white/10 rounded-full blur-2xl group-hover:bg-white/20 transition duration-700 pointer-events-none"></div>

      <button
        onClick={toggleBookmark}
        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this story'}
        className={`absolute top-5 right-5 z-10 w-11 h-11 rounded-full bg-black/15 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all active:scale-90 ${isBookmarked ? 'text-gold-300 hover:text-gold-200' : 'text-white/60 hover:text-white'}`}
      >
        <Bookmark fill={isBookmarked ? "currentColor" : "none"} size={20} />
      </button>

      <div className="relative w-24 h-24 bg-white/15 backdrop-blur-md rounded-3xl flex items-center justify-center text-6xl mb-6 shadow-inner border border-white/25 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-500">
        🕌
      </div>

      <h2 className="relative text-2xl font-black text-white leading-tight mb-2 drop-shadow-sm">
        {story.title}
      </h2>

      <p className="relative text-white/85 font-medium mb-6 line-clamp-3 flex-grow">
        {story.description || "Join this beautiful Islamic adventure and learn valuable lessons along the way."}
      </p>

      <div className="relative flex flex-wrap gap-2 mb-8">
        <span className="bg-black/25 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full text-xs font-bold text-white tracking-wide">
          {story.category}
        </span>
        <span className="bg-white/20 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-full text-xs font-bold text-white tracking-wide">
          {story.difficulty}
        </span>
        {ageLabel && (
          <span className="bg-black/25 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full text-xs font-bold text-white tracking-wide flex items-center gap-1">
            <Baby size={12} /> {ageLabel}
          </span>
        )}
        {durationLabel && (
          <span className="bg-black/25 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full text-xs font-bold text-white tracking-wide flex items-center gap-1">
            <Clock size={12} /> {durationLabel}
          </span>
        )}
        {videoUrl && (
          <span className="bg-gold-400/30 border border-gold-400/50 px-3 py-1.5 rounded-full text-xs font-bold text-gold-200 tracking-wide flex items-center gap-1">
            <Film size={12} /> Video
          </span>
        )}
      </div>

      <Link
        to={`/story/${story.id}`}
        className="relative mt-auto w-full flex items-center justify-center gap-2 bg-white text-palm-950 px-6 py-4 rounded-full font-black transition-all duration-300 hover:bg-gold-400 shadow-lift btn-press"
      >
        Read & Watch
        <ArrowRight size={18} className={`transition-transform duration-300 ${isHovered ? 'translate-x-1' : ''}`} />
      </Link>
    </div>
  );
}

export default StoryCard;