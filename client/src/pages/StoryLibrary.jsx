import { useState, useEffect } from "react";
import API_BASE from '../services/api';
import { Link } from "react-router-dom";
import StoryCard from "../components/StoryCard";
import { Sparkles, ArrowRight, Loader2 } from "lucide-react";

function StoryLibrary() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch stories from API for the featured section
    fetch(`${API_BASE}/api/stories`)
      .then(res => res.json())
      .then(data => {
        const sortedData = [...data].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' }));
        const featured = [];
        const usedHues = new Set();
        
        for (const story of sortedData) {
          if (featured.length === 3) break;
          
          // Calculate the approximate hue used in StoryCard
          const hue = (story.title.length * 15) % 360;
          // Group hues into 6 bins (60 degrees each) to guarantee they look completely different
          const colorBin = Math.floor(hue / 60);
          
          if (!usedHues.has(colorBin)) {
            usedHues.add(colorBin);
            featured.push(story);
          }
        }
        
        // Fallback: fill the rest if we couldn't find 3 distinct ones
        if (featured.length < 3) {
           const remaining = sortedData.filter(d => !featured.some(f => f.id === d.id));
           featured.push(...remaining.slice(0, 3 - featured.length));
        }

        setStories(featured);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 md:py-20">

      <div className="flex flex-col md:flex-row items-center justify-between mb-12 gap-6">
        <div>
          <h2 className="text-3xl md:text-5xl font-black text-gradient-brand mb-4 tracking-tight flex items-center gap-3">
            <Sparkles className="text-gold-500" /> Featured Stories
          </h2>
          <p className="text-lg text-slate-500 dark:text-slate-400 font-medium">
            Begin your beautiful Islamic adventure today.
          </p>
        </div>

        <Link
          to="/stories"
          className="hidden md:flex items-center gap-2 card-surface text-palm-800 dark:text-white px-6 py-3 rounded-full font-bold btn-press"
        >
          View All Stories <ArrowRight size={18} />
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-20 text-gold-500">
          <Loader2 size={48} className="animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </div>
      )}

      <div className="mt-10 flex justify-center md:hidden">
        <Link
          to="/stories"
          className="flex items-center gap-2 bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 px-8 py-4 rounded-full font-black shadow-gold-glow btn-press"
        >
          View All Stories <ArrowRight size={18} />
        </Link>
      </div>

    </div>
  );
}

export default StoryLibrary;