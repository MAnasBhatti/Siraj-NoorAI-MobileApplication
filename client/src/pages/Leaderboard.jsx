import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy, Loader2, Flame, Star, BookOpen, BookHeart, Medal, Brain,
  Sparkles, MoonStar, Lock, CheckCircle2, Target, Mic, ArrowRight,
  ShieldCheck, History,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { supabase } from '../supabase/supabaseClient';
import { getRecitationAttempts, getMistakeStats } from '../services/recitationHistory';

/**
 * "Your Journey" — the personal leaderboard (Phase 3).
 *
 * A GLOBAL leaderboard is deliberately NOT built here: Supabase RLS only
 * lets admins list public.users, so other children's XP/streaks are not
 * readable for a child account. Instead this page celebrates the signed-in
 * child's own milestones, using data the app already reads for them:
 * profile XP/streak/stories, local quiz/puzzle records, and the Phase 2
 * recitation_attempts / recitation_mistakes tables.
 */

const readLocalList = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
};

function MilestoneCard({ milestone }) {
  const Icon = milestone.icon;
  const percent = Math.min(100, Math.round((milestone.current / milestone.target) * 100));
  return (
    <div
      className={`relative rounded-3xl p-5 text-center border flex flex-col items-center transition-all duration-300 ${
        milestone.unlocked
          ? 'bg-white dark:bg-white/[0.06] border-gold-400/50 shadow-soft text-palm-950 dark:text-white'
          : 'card-surface text-slate-500'
      }`}
    >
      <div className="absolute top-3 right-3">
        {milestone.unlocked ? (
          <span className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 size={14} className="stroke-[2.5]" />
          </span>
        ) : (
          <span className="w-7 h-7 rounded-full bg-cream-200 dark:bg-slate-900/90 border border-palm-900/10 dark:border-white/10 text-slate-500 flex items-center justify-center">
            <Lock size={12} className="stroke-[2.5]" />
          </span>
        )}
      </div>
      <div
        className={`w-14 h-14 mx-auto mt-1 mb-3 rounded-2xl bg-gradient-to-br ${milestone.color} flex items-center justify-center shadow-lg ${
          milestone.unlocked ? '' : 'grayscale opacity-50'
        }`}
      >
        <Icon size={28} className="text-white drop-shadow-md" strokeWidth={2.5} />
      </div>
      <h3 className={`font-black text-sm ${milestone.unlocked ? 'text-palm-950 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
        {milestone.text}
      </h3>
      <span className="text-[11px] font-bold text-gold-600/90 dark:text-amber-300/80 block font-urdu">{milestone.urduText}</span>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium leading-tight">{milestone.description}</p>
      <div className="w-full pt-3 mt-3 border-t border-palm-900/10 dark:border-white/5">
        {milestone.unlocked ? (
          <span className="inline-block text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
            Unlocked! 🎉
          </span>
        ) : (
          <div className="w-full">
            <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 font-bold mb-1">
              <span>Progress</span>
              <span>{milestone.current} / {milestone.target}</span>
            </div>
            <div className="w-full bg-palm-900/10 dark:bg-slate-900 h-1.5 rounded-full overflow-hidden">
              <div className="bg-gold-400 h-full rounded-full transition-all duration-300" style={{ width: `${percent}%` }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Leaderboard() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState([]);
  const [mistakeStats, setMistakeStats] = useState({ totalMistakes: 0, byIssue: [], byLetter: [] });
  const [storiesCompleted, setStoriesCompleted] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      const [attemptRows, stats] = await Promise.all([
        getRecitationAttempts(user.id, 50),
        getMistakeStats(user.id),
      ]);
      // Reading progress: count of distinct stories marked read (own rows only).
      let readCount = 0;
      try {
        const { count, error } = await supabase
          .from('reading_progress')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id);
        if (!error && typeof count === 'number') readCount = count;
      } catch {
        readCount = 0;
      }
      if (!cancelled) {
        setAttempts(attemptRows);
        setMistakeStats(stats);
        setStoriesCompleted(readCount);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  if (loading || !profile) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-amber-500" size={40} />
      </div>
    );
  }

  // ── Core numbers (same sources as Profile / Achievements) ──
  const completedStoriesLocal = readLocalList('completedStories');
  const completedQuizzes = readLocalList('completedQuizzes');
  const puzzleRecords = readLocalList('puzzleRecords');
  const quizRecords = readLocalList('quizRecords');

  const storiesCount = Math.max(profile?.storiesRead || 0, completedStoriesLocal.length, storiesCompleted);
  const quizzesCount = completedQuizzes.length;
  const puzzlesCount = puzzleRecords.length;
  const storedLocalXp = user?.id ? Number(localStorage.getItem(`userXp_${user.id}`) || 0) : 0;
  const totalXp = Math.max(profile?.xp || 0, storedLocalXp);
  const storedLocalStreak = user?.id ? Number(localStorage.getItem(`userStreak_${user.id}`) || 1) : 1;
  const streakCount = Math.max(profile?.streak || 0, storedLocalStreak);
  const currentLevel = Math.floor(totalXp / 100) + 1;
  const xpInCurrentLevel = totalXp % 100;

  // ── Recitation numbers (Phase 2 tables) ──
  const attemptCount = attempts.length;
  const bestScore = attemptCount > 0 ? Math.max(...attempts.map((a) => a.score || 0)) : 0;
  const avgScore = attemptCount > 0
    ? Math.round(attempts.reduce((sum, a) => sum + (a.score || 0), 0) / attemptCount)
    : 0;
  const totalWordsCorrect = attempts.reduce((sum, a) => sum + (a.correct_words || 0), 0);
  const last10 = [...attempts].reverse().slice(-10);
  const quizAvg = quizRecords.length > 0
    ? Math.round(quizRecords.reduce((sum, r) => sum + (r.score / r.total) * 100, 0) / quizRecords.length)
    : null;

  const milestones = [
    { id: 'first-story', text: 'First Steps', urduText: 'پہلا قدم', icon: Medal, color: 'from-blue-500 to-indigo-500', current: storiesCount, target: 1, unlocked: storiesCount >= 1, description: 'Read 1 Islamic story' },
    { id: 'streak-3', text: '3-Day Streak', urduText: 'مستقل مزاج', icon: Flame, color: 'from-orange-500 to-red-500', current: streakCount, target: 3, unlocked: streakCount >= 3, description: 'Maintain a 3-day streak' },
    { id: 'quiz-1', text: 'Quiz Explorer', urduText: 'ذہین بچہ', icon: Brain, color: 'from-purple-500 to-indigo-600', current: quizzesCount, target: 1, unlocked: quizzesCount >= 1, description: 'Complete 1 story quiz' },
    { id: 'recite-1', text: 'First Recitation', urduText: 'پہلی تلاوت', icon: Mic, color: 'from-teal-500 to-emerald-600', current: attemptCount, target: 1, unlocked: attemptCount >= 1, description: 'Practice 1 ayah recitation' },
    { id: 'stories-5', text: 'Avid Reader', urduText: 'کتابوں کا دوست', icon: BookHeart, color: 'from-pink-500 to-rose-500', current: storiesCount, target: 5, unlocked: storiesCount >= 5, description: 'Read 5 Islamic stories' },
    { id: 'recite-10', text: 'Recitation Star', urduText: 'تلاوت کا ستارہ', icon: Star, color: 'from-amber-400 to-yellow-500', current: attemptCount, target: 10, unlocked: attemptCount >= 10, description: 'Practice 10 recitations' },
    { id: 'xp-300', text: 'Star Scholar', urduText: 'روشن ستارہ', icon: Sparkles, color: 'from-cyan-400 to-blue-600', current: totalXp, target: 300, unlocked: totalXp >= 300, description: 'Earn 300 total XP' },
    { id: 'xp-1000', text: 'Grand Scholar', urduText: 'فاتح', icon: MoonStar, color: 'from-amber-400 to-orange-600', current: totalXp, target: 1000, unlocked: totalXp >= 1000, description: 'Earn 1000 total XP' },
  ];
  const unlockedCount = milestones.filter((m) => m.unlocked).length;
  const nextMilestone = milestones
    .filter((m) => !m.unlocked)
    .sort((a, b) => (a.current / a.target) - (b.current / b.target))
    .pop();

  const statCards = [
    { label: 'Total XP', value: totalXp, icon: Star, color: 'text-gold-500', bg: 'bg-gold-400/10 border-gold-400/40' },
    { label: 'Level', value: currentLevel, icon: Trophy, color: 'text-gold-600 dark:text-yellow-300', bg: 'bg-yellow-400/10 border-yellow-400/40' },
    { label: 'Day Streak', value: `${streakCount}d`, icon: Flame, color: 'text-orange-500 dark:text-orange-400', bg: 'bg-orange-500/10 border-orange-500/40' },
    { label: 'Stories Read', value: storiesCount, icon: BookOpen, color: 'text-palm-600 dark:text-emerald-400', bg: 'bg-palm-500/10 border-palm-500/40' },
    { label: 'Recitations', value: attemptCount, icon: Mic, color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-500/10 border-teal-500/40' },
    { label: 'Best Recitation', value: attemptCount > 0 ? `${bestScore}%` : '—', icon: Target, color: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-500/10 border-rose-500/40' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-palm-950 dark:text-white mb-2 flex items-center gap-3">
          <Trophy className="text-gold-500" /> Your Journey
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium">
          Your own milestones, {profile?.displayName || 'friend'} — no comparing with other kids, because every
          child learns at their own pace. 🌙
        </p>
      </div>

      {/* Level banner */}
      <div className="bg-gradient-to-br from-palm-800 via-palm-700 to-teal-700 border border-gold-400/30 rounded-[2rem] p-6 md:p-8 text-white shadow-lift mb-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-md border-4 border-gold-400/50 flex items-center justify-center text-4xl shrink-0 relative">
            <span>{profile?.avatar || '⭐'}</span>
          </div>
          <div className="flex-1 text-center sm:text-left w-full">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
              <h2 className="text-2xl font-black">{profile?.displayName}</h2>
              <span className="text-xs font-black text-gold-300 bg-gold-400/15 border border-gold-400/40 px-3 py-1 rounded-full">
                Level {currentLevel} Scholar
              </span>
            </div>
            <p className="text-palm-100/85 text-sm mb-3">
              {unlockedCount} of {milestones.length} milestones unlocked
              {nextMilestone ? ` · Next up: ${nextMilestone.text} (${nextMilestone.current}/${nextMilestone.target})` : ' · All milestones unlocked! 🎉'}
            </p>
            <div className="flex justify-between items-center text-xs font-bold mb-2">
              <span className="text-palm-50">Level {currentLevel} Progress</span>
              <span className="text-gold-300">{xpInCurrentLevel} / 100 XP to Level {currentLevel + 1}</span>
            </div>
            <div className="w-full bg-palm-950/60 h-3 rounded-full overflow-hidden border border-white/15">
              <div
                className="bg-gradient-to-r from-amber-400 to-amber-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${xpInCurrentLevel}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`rounded-3xl border p-4 text-center bg-white dark:bg-white/[0.03] shadow-soft dark:shadow-none card-pop ${s.bg.split(' ')[1]}`}>
              <Icon className={`w-6 h-6 mx-auto mb-2 ${s.color}`} />
              <div className="text-2xl font-black text-palm-950 dark:text-white">{s.value}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* Recitation journey */}
      <div className="card-surface rounded-[2rem] p-6 mb-6">
        <h2 className="text-palm-950 dark:text-white font-semibold flex items-center gap-2 mb-1">
          <Mic className="text-palm-500" size={18} /> My Recitation Journey
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          {attemptCount === 0
            ? 'No recitations practised yet — open a Surah and press the microphone to start your journey.'
            : `${attemptCount} practice attempt${attemptCount === 1 ? '' : 's'} · average score ${avgScore}% · ${totalWordsCorrect} words recited correctly.`}
        </p>
        {attemptCount > 0 && (
          <>
            <div className="flex items-end gap-1.5 h-20 mb-2" aria-label="Recent recitation scores">
              {last10.map((a, i) => (
                <div key={a.id || i} className="flex-1 flex flex-col items-center gap-1 min-w-0" title={`Surah ${a.surah_number} Ayah ${a.ayah_number}: ${a.score}%`}>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{a.score}%</span>
                  <div
                    className={`w-full rounded-t-md ${a.score >= 70 ? 'bg-emerald-500/80' : a.score >= 40 ? 'bg-amber-500/80' : 'bg-rose-500/80'}`}
                    style={{ height: `${Math.max(8, a.score)}%` }}
                  />
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-5">Last {last10.length} attempts, oldest → newest</p>
            {mistakeStats.byIssue.length > 0 && (
              <div className="pt-4 border-t border-palm-900/10 dark:border-white/5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Keep practising these</h3>
                <div className="flex flex-wrap gap-2">
                  {mistakeStats.byIssue.slice(0, 3).map((item) => (
                    <span key={item.issue} className="text-xs font-bold text-rose-300 bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 rounded-full" dir="auto">
                      {item.issue} · {item.count}×
                    </span>
                  ))}
                  {mistakeStats.byLetter.slice(0, 3).map((item) => (
                    <span key={item.letter} className="text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-full" dir="auto">
                      {item.letter} · {item.count}×
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        <div className="flex flex-wrap gap-3 mt-5">
          <Link
            to="/quran"
            className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-black text-sm shadow-palm-glow btn-press"
          >
            <Mic size={16} /> Practise Recitation
          </Link>
          <Link
            to="/recitation-history"
            className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-full card-surface text-slate-700 dark:text-slate-200 font-bold text-sm btn-press"
          >
            <History size={16} className="text-gold-500" /> Full History
          </Link>
        </div>
      </div>

      {/* Quiz & reading snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div className="card-surface rounded-3xl p-5">
          <Brain className="text-purple-400 mb-2" size={22} />
          <div className="text-xl font-black text-palm-950 dark:text-white">{quizzesCount} quizzes</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {quizAvg !== null ? `Average quiz score ${quizAvg}%` : 'Complete a story quiz to see your average score here.'}
          </p>
        </div>
        <div className="card-surface rounded-3xl p-5">
          <Sparkles className="text-amber-400 mb-2" size={22} />
          <div className="text-xl font-black text-palm-950 dark:text-white">{puzzlesCount} Word Magic {puzzlesCount === 1 ? 'win' : 'wins'}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Vocabulary games won — keep playing to grow your word power.</p>
        </div>
        <div className="card-surface rounded-3xl p-5">
          <Flame className="text-orange-400 mb-2" size={22} />
          <div className="text-xl font-black text-palm-950 dark:text-white">{streakCount}-day streak 🔥</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Come back tomorrow to keep your flame burning.</p>
        </div>
      </div>

      {/* Milestones */}
      <div className="mb-6">
        <h2 className="text-palm-950 dark:text-white font-semibold flex items-center gap-2 mb-4">
          <Trophy className="text-gold-500" size={18} /> Milestones
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {milestones.map((m) => (
            <MilestoneCard key={m.id} milestone={m} />
          ))}
        </div>
      </div>

      {/* More links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          to="/stories"
          className="flex items-center justify-between gap-3 card-surface rounded-3xl px-5 py-4 min-h-[56px] hover:border-gold-400/60 transition-colors card-pop"
        >
          <span className="flex items-center gap-3">
            <BookOpen className="text-palm-500 shrink-0" size={22} />
            <span className="text-left">
              <span className="block text-palm-950 dark:text-white font-bold text-sm">Keep Reading</span>
              <span className="block text-slate-500 dark:text-slate-400 text-xs">Open the story library</span>
            </span>
          </span>
          <ArrowRight className="text-slate-400 shrink-0" size={18} />
        </Link>
        <Link
          to="/parent"
          className="flex items-center justify-between gap-3 card-surface rounded-3xl px-5 py-4 min-h-[56px] hover:border-palm-500/50 transition-colors card-pop"
        >
          <span className="flex items-center gap-3">
            <ShieldCheck className="text-palm-500 shrink-0" size={22} />
            <span className="text-left">
              <span className="block text-palm-950 dark:text-white font-bold text-sm">Parent Dashboard</span>
              <span className="block text-slate-500 dark:text-slate-400 text-xs">Progress overview for parents</span>
            </span>
          </span>
          <ArrowRight className="text-slate-400 shrink-0" size={18} />
        </Link>
      </div>
    </div>
  );
}
