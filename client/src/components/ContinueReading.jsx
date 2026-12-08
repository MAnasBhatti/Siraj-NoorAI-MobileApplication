import { Link } from "react-router-dom";
import { BookOpen, ArrowRight } from "lucide-react";
import { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';

function ContinueReading() {
  const { user } = useContext(AuthContext);
  const [lastOpened, setLastOpened] = useState(null);
  const [isQuizPending, setIsQuizPending] = useState(false);

  useEffect(() => {
    const checkStatus = () => {
      if (user) {
        const saved = localStorage.getItem(`lastOpenedStory_${user.id}`);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            
            const completedStories = JSON.parse(localStorage.getItem('completedStories') || '[]');
            const completedQuizzes = JSON.parse(localStorage.getItem('completedQuizzes') || '[]');
            
            if (completedQuizzes.includes(parsed.id)) {
              setLastOpened(null); // Fully completed
              return;
            }
            
            setLastOpened(parsed);
            setIsQuizPending(completedStories.includes(parsed.id));
          } catch (e) {
            console.error("Failed to parse last opened story");
          }
        }
      }
    };
    
    checkStatus();
    // Re-check when window regains focus to update in real-time
    window.addEventListener('focus', checkStatus);
    return () => window.removeEventListener('focus', checkStatus);
  }, [user]);

  if (!lastOpened) {
    return null; // Don't show if there's no story in progress
  }

  return (
    <div className="max-w-7xl mx-auto px-4 mt-12">
      
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-gold-400/20 p-2.5 rounded-2xl text-gold-600 dark:text-gold-400 border border-gold-400/30">
          <BookOpen size={24} />
        </div>
        <h2 className="text-2xl text-palm-950 dark:text-white font-bold tracking-wide">
          Continue Reading
        </h2>
      </div>

      <div className="glass-panel card-pop p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 group rounded-[2rem]">

        {/* Book Cover Placeholder */}
        <div className="w-full md:w-32 h-40 bg-gradient-to-br from-palm-500 to-palm-700 rounded-3xl flex items-center justify-center text-4xl shadow-inner border border-white/20 relative overflow-hidden">
          <div className="absolute inset-0 pattern-islamic-white" />
          <span className="relative">🕌</span>
        </div>

        <div className="flex-1 text-center md:text-left">
          <h3 className="text-2xl md:text-3xl text-gold-600 dark:text-gold-300 font-bold mb-2">
            {lastOpened.title}
          </h3>
          <p className="text-slate-600 dark:text-slate-300 font-medium mb-3">
            {isQuizPending
              ? "You've read the story, now test your knowledge!"
              : "You have an unfinished adventure waiting for you!"}
          </p>

          <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase border ${isQuizPending ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' : 'bg-gold-400/20 text-gold-700 dark:text-gold-300 border-gold-400/40'}`}>
            {isQuizPending ? "Quiz Pending" : "In Progress"}
          </div>
        </div>

        <Link
          to={isQuizPending ? `/quiz/${lastOpened.id}` : `/story/${lastOpened.id}`}
          className={`w-full md:w-auto mt-4 md:mt-0 flex items-center justify-center gap-2 px-8 py-4 rounded-full font-black btn-press ${isQuizPending ? 'bg-gradient-to-r from-palm-500 to-palm-600 text-white shadow-palm-glow' : 'bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 shadow-gold-glow'}`}
        >
          {isQuizPending ? "Take Quiz" : "Continue"} <ArrowRight size={20} />
        </Link>
      </div>
    </div>
  );
}

export default ContinueReading;