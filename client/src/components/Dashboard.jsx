import { useContext, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Flame, Star, BookOpen, Trophy } from 'lucide-react';
import { syncLocalProgress } from '../services/progress';
import { updateUserProfile } from '../services/profile';
import { checkAndUpdateStreak } from '../utils/streak';

function Dashboard() {
  const { user, profile, refreshProfile } = useContext(AuthContext);

  useEffect(() => {
    if (user && profile) {
      const runSync = async () => {
        await checkAndUpdateStreak(user, profile, refreshProfile);
        const updateFn = async (uid, data) => {
          await updateUserProfile(uid, data);
          if (refreshProfile) refreshProfile();
        };
        await syncLocalProgress(user.id, profile.storiesRead || 0, updateFn);
      };
      runSync();
    }
  }, [user, profile?.storiesRead]);

  const displayStoriesRead = profile?.storiesRead || 0;
  const storedLocalXp = user?.id ? Number(localStorage.getItem(`userXp_${user.id}`) || 0) : 0;
  const displayXp = Math.max(profile?.xp || 0, storedLocalXp);

  const storedLocalStreak = user?.id ? Number(localStorage.getItem(`userStreak_${user.id}`) || 1) : 1;
  const displayStreak = Math.max(profile?.streak || 0, storedLocalStreak);
  
  return (
    <div className="max-w-7xl mx-auto px-4 pt-8 md:pt-12">
      <div className="relative overflow-hidden rounded-[2.5rem] p-8 md:p-12 shadow-lift bg-gradient-to-br from-palm-800 via-palm-600 to-teal-600 border border-gold-400/40">

        {/* Islamic geometric pattern + decorative glow */}
        <div className="absolute inset-0 pattern-islamic-gold pointer-events-none" />
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-gold-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-24 -mb-24 w-72 h-72 bg-white/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row gap-6 md:gap-8 justify-between items-center">

          <div className="text-center xl:text-left text-white flex-1">
            <span className="inline-block text-[11px] font-black uppercase tracking-[0.2em] text-gold-300 bg-white/10 border border-gold-400/30 px-3 py-1 rounded-full mb-3">
              🌙 Siraj NoorAI
            </span>
            <h2 className="text-4xl md:text-5xl font-black mb-2 tracking-tight drop-shadow-sm">
              Assalamu Alaikum, <span className="whitespace-nowrap text-gold-300">{profile?.displayName || 'Friend'} 👋</span>
            </h2>
            <p className="text-xl md:text-2xl font-medium text-palm-50/85 mb-5">
              Welcome back to your reading journey!
            </p>
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 font-black text-sm shadow-gold-glow btn-press"
            >
              <Trophy size={16} /> See My Journey
            </Link>
          </div>

          <div className="flex gap-3 md:gap-4 flex-wrap justify-center shrink-0 pb-2 xl:pb-0 w-full xl:w-auto">

            <div className="bg-white rounded-3xl px-4 md:px-6 py-4 shadow-lift flex flex-col items-center min-w-[100px] md:min-w-[120px] card-pop">
              <div className="text-orange-500 mb-2 bg-orange-100 p-2 md:p-3 rounded-full">
                <Flame size={24} strokeWidth={2.5} className="md:w-7 md:h-7" />
              </div>
              <div className="text-2xl md:text-3xl font-black text-palm-950">{displayStreak}</div>
              <div className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Day Streak</div>
            </div>

            <div className="bg-white rounded-3xl px-4 md:px-6 py-4 shadow-lift flex flex-col items-center min-w-[100px] md:min-w-[120px] card-pop">
              <div className="text-gold-500 mb-2 bg-gold-100 p-2 md:p-3 rounded-full">
                <Star size={24} strokeWidth={2.5} className="md:w-7 md:h-7" />
              </div>
              <div className="text-2xl md:text-3xl font-black text-palm-950">{displayXp}</div>
              <div className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Total XP</div>
            </div>

            <div className="bg-white rounded-3xl px-4 md:px-6 py-4 shadow-lift flex flex-col items-center min-w-[100px] md:min-w-[120px] card-pop">
              <div className="text-palm-600 mb-2 bg-palm-100 p-2 md:p-3 rounded-full">
                <BookOpen size={24} strokeWidth={2.5} className="md:w-7 md:h-7" />
              </div>
              <div className="text-2xl md:text-3xl font-black text-palm-950">{displayStoriesRead}</div>
              <div className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Story Reads</div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;