import { Trophy, Medal, Flame, BookHeart, MoonStar, Lock, Brain, Sparkles, Star, CheckCircle2 } from "lucide-react";
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

function Achievements() {
  const { user, profile } = useContext(AuthContext);
  
  // Calculate real activity counts from profile & local storage fallback
  const completedStories = JSON.parse(localStorage.getItem('completedStories') || '[]');
  const completedQuizzes = JSON.parse(localStorage.getItem('completedQuizzes') || '[]');
  const puzzleRecords = JSON.parse(localStorage.getItem('puzzleRecords') || '[]');
  
  const storiesCount = Math.max(profile?.storiesRead || 0, completedStories.length);
  const quizzesCount = completedQuizzes.length;
  const puzzlesCount = puzzleRecords.length;

  const storedLocalXp = user?.id ? Number(localStorage.getItem(`userXp_${user.id}`) || 0) : 0;
  const totalXp = Math.max(profile?.xp || 0, storedLocalXp);

  const storedLocalStreak = user?.id ? Number(localStorage.getItem(`userStreak_${user.id}`) || 1) : 1;
  const streakCount = Math.max(profile?.streak || 0, storedLocalStreak);

  const badges = [
    { 
      id: "first-story",
      text: "First Steps", 
      urduText: "پہلا قدم",
      icon: Medal, 
      color: "from-blue-500 to-indigo-500",
      current: storiesCount,
      target: 1,
      unlocked: storiesCount >= 1,
      description: "Read 1 Islamic story"
    },
    { 
      id: "streak-3",
      text: "3-Day Streak", 
      urduText: "مستقل مزاج",
      icon: Flame, 
      color: "from-orange-500 to-red-500",
      current: streakCount,
      target: 3,
      unlocked: streakCount >= 3,
      description: "Maintain a 3-day streak"
    },
    { 
      id: "quiz-1",
      text: "Quiz Explorer", 
      urduText: "ذہین بچہ",
      icon: Brain, 
      color: "from-purple-500 to-indigo-600",
      current: quizzesCount,
      target: 1,
      unlocked: quizzesCount >= 1,
      description: "Complete 1 story quiz"
    },
    { 
      id: "puzzle-1",
      text: "Word Magic", 
      urduText: "الفاظ کا جادوگر",
      icon: Sparkles, 
      color: "from-amber-400 to-yellow-500",
      current: puzzlesCount,
      target: 1,
      unlocked: puzzlesCount >= 1,
      description: "Win 1 Word Magic game"
    },
    { 
      id: "stories-5",
      text: "Avid Reader", 
      urduText: "کتابوں کا دوست",
      icon: BookHeart, 
      color: "from-pink-500 to-rose-500",
      current: storiesCount,
      target: 5,
      unlocked: storiesCount >= 5,
      description: "Read 5 Islamic stories"
    },
    { 
      id: "quizzes-5",
      text: "Quiz Master", 
      urduText: "کوئز ماسٹر",
      icon: Trophy, 
      color: "from-emerald-400 to-teal-500",
      current: quizzesCount,
      target: 5,
      unlocked: quizzesCount >= 5,
      description: "Complete 5 story quizzes"
    },
    { 
      id: "xp-300",
      text: "Star Scholar", 
      urduText: "روشن ستارہ",
      icon: Star, 
      color: "from-cyan-400 to-blue-600",
      current: totalXp,
      target: 300,
      unlocked: totalXp >= 300,
      description: "Earn 300 total XP"
    },
    { 
      id: "xp-1000",
      text: "Grand Scholar", 
      urduText: "فاتح",
      icon: MoonStar, 
      color: "from-amber-400 to-orange-600",
      current: totalXp,
      target: 1000,
      unlocked: totalXp >= 1000,
      description: "Earn 1000 total XP"
    }
  ];

  const unlockedCount = badges.filter(b => b.unlocked).length;
  const progressPercent = Math.round((unlockedCount / badges.length) * 100);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      
      {/* Header & Progress Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 card-surface rounded-[2rem] p-6">
        <div className="flex items-center gap-3">
          <div className="bg-gold-400/20 p-3 rounded-2xl text-gold-600 dark:text-gold-400 border border-gold-400/30">
            <Trophy size={28} />
          </div>
          <div>
            <h2 className="text-2xl text-palm-950 dark:text-white font-black tracking-tight">
              Achievements & Badges 🏆
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Complete stories, quizzes, and games to unlock all badges!
            </p>
          </div>
        </div>

        <div className="w-full md:w-64 bg-cream-100 dark:bg-white/5 rounded-2xl p-3 border border-palm-900/10 dark:border-white/10">
          <div className="flex items-center justify-between text-xs font-bold mb-1.5">
            <span className="text-slate-600 dark:text-slate-300">{unlockedCount} of {badges.length} Badges</span>
            <span className="text-gold-600 dark:text-gold-400">{progressPercent}%</span>
          </div>
          <div className="w-full bg-palm-900/10 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5 border border-palm-900/5 dark:border-white/5">
            <div
              className="bg-gradient-to-r from-gold-400 to-gold-500 h-full rounded-full transition-all duration-500 shadow-gold-glow"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {badges.map((badge) => {
          const Icon = badge.icon;
          const percent = Math.min(100, Math.round((badge.current / badge.target) * 100));

          return (
            <div
              key={badge.id}
              className={`relative rounded-[2rem] p-6 text-center transition-all duration-300 group flex flex-col items-center justify-between overflow-hidden border ${
                badge.unlocked
                  ? "bg-white dark:bg-white/[0.06] border-gold-400/50 shadow-soft text-palm-950 dark:text-white hover:-translate-y-2 hover:shadow-lift cursor-pointer"
                  : "card-surface text-slate-500 opacity-80"
              }`}
            >
              {/* Lock / Unlocked Status Badge */}
              <div className="absolute top-3.5 right-3.5 z-10">
                {badge.unlocked ? (
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-500 dark:text-emerald-400 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.4)] group-hover:scale-110 transition-transform duration-300" title="Unlocked!">
                    <CheckCircle2 size={16} className="stroke-[2.5]" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-cream-200 dark:bg-slate-900/90 border border-palm-900/10 dark:border-white/10 text-slate-500 flex items-center justify-center shadow-md" title="Locked">
                    <Lock size={14} className="stroke-[2.5]" />
                  </div>
                )}
              </div>

              {/* Icon Container */}
              <div className={`w-16 h-16 mx-auto mt-2 mb-3 rounded-2xl bg-gradient-to-br ${badge.color} flex items-center justify-center shadow-lg ${
                badge.unlocked ? "group-hover:scale-110 transition-transform duration-300" : "grayscale opacity-50"
              }`}>
                <Icon size={32} className="text-white drop-shadow-md" strokeWidth={2.5} />
              </div>
              
              {/* Badge Titles */}
              <div className="mb-3">
                <h3 className={`font-black text-sm md:text-base ${badge.unlocked ? "text-palm-950 dark:text-white" : "text-slate-500 dark:text-slate-400"}`}>
                  {badge.text}
                </h3>
                <span className="text-[11px] font-urdu font-bold text-gold-600/90 dark:text-amber-300/80 block">
                  {badge.urduText}
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium leading-tight">
                  {badge.description}
                </p>
              </div>

              {/* Progress Footer */}
              <div className="w-full pt-2 border-t border-palm-900/10 dark:border-white/5">
                {badge.unlocked ? (
                  <span className="inline-block text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                    Unlocked! 🎉
                  </span>
                ) : (
                  <div className="w-full">
                    <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 font-bold mb-1">
                      <span>Progress</span>
                      <span>{badge.current} / {badge.target}</span>
                    </div>
                    <div className="w-full bg-palm-900/10 dark:bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-gold-400 h-full rounded-full transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Achievements;