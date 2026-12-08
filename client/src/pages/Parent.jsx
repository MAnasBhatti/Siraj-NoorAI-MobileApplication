import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Loader2, BookOpen, Mic, Flame, Star, TrendingUp, Target, History } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { supabase } from '../supabase/supabaseClient';
import { getRecitationAttempts, getMistakeStats } from '../services/recitationHistory';

/**
 * Parent Dashboard (/parent)
 *
 * NOTE on the data model: this app has a single-profile model — each
 * Supabase account holds ONE child profile (public.users row: displayName,
 * age, xp, streak, storiesRead). There is no parent<->child account linking
 * in the schema, so this dashboard shows the signed-in account's child
 * profile, reading progress and recitation history — i.e. a parent signs
 * in with the family account to review their child's progress.
 */
export default function Parent() {
  const { user, profile } = useAuth();
  const [attempts, setAttempts] = useState([]);
  const [stats, setStats] = useState({ totalMistakes: 0, byIssue: [], byLetter: [] });
  const [storiesCompleted, setStoriesCompleted] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Guests never reach this page (ProtectedRoute), and the effect
    // re-runs when the signed-in user becomes available.
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      const [attemptRows, mistakeStats, readingRes] = await Promise.all([
        getRecitationAttempts(user.id, 50),
        getMistakeStats(user.id),
        supabase
          .from('reading_progress')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('completed', true),
      ]);
      if (!cancelled) {
        setAttempts(attemptRows);
        setStats(mistakeStats);
        setStoriesCompleted(readingRes?.count ?? null);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-amber-500" size={40} />
      </div>
    );
  }

  const childName = profile?.displayName || 'Your child';
  // Oldest -> newest for the trend bars (last 10 attempts)
  const trend = [...attempts].slice(0, 10).reverse();
  const avgScore = attempts.length
    ? Math.round(attempts.reduce((sum, a) => sum + (a.score || 0), 0) / attempts.length)
    : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-palm-950 dark:text-white mb-2 flex items-center gap-3">
          <ShieldCheck className="text-palm-600 dark:text-gold-500" />
          Parent Dashboard
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium">
          {childName}'s learning at a glance — reading progress and Quran recitation practice.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="card-surface rounded-3xl p-5 card-pop">
          <BookOpen className="text-palm-600 dark:text-emerald-400 mb-2" size={20} />
          <p className="text-2xl font-black text-palm-950 dark:text-white">{storiesCompleted ?? profile?.storiesRead ?? 0}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Stories completed</p>
        </div>
        <div className="card-surface rounded-3xl p-5 card-pop">
          <Mic className="text-indigo-500 dark:text-indigo-400 mb-2" size={20} />
          <p className="text-2xl font-black text-palm-950 dark:text-white">{attempts.length}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Recitation attempts</p>
        </div>
        <div className="card-surface rounded-3xl p-5 card-pop">
          <Star className="text-gold-500 mb-2" size={20} />
          <p className="text-2xl font-black text-palm-950 dark:text-white">{profile?.xp ?? 0} XP</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Level {Math.floor((profile?.xp || 0) / 100) + 1}</p>
        </div>
        <div className="card-surface rounded-3xl p-5 card-pop">
          <Flame className="text-orange-500 dark:text-orange-400 mb-2" size={20} />
          <p className="text-2xl font-black text-palm-950 dark:text-white">{profile?.streak ?? 0} days</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Learning streak</p>
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className="card-surface rounded-[2rem] p-8 text-center">
          <Mic className="text-slate-400 mx-auto mb-4" size={40} />
          <h2 className="text-palm-950 dark:text-white font-semibold mb-2">No recitation practice yet</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            When {childName} practises an ayah in the Quran section, graded attempts, scores and
            Tajweed weak spots will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Score trend */}
          <div className="card-surface rounded-[2rem] p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-palm-950 dark:text-white font-semibold flex items-center gap-2">
                <TrendingUp className="text-palm-600 dark:text-emerald-400" size={18} />
                Recitation Score Trend
              </h2>
              {avgScore !== null && (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Average: <span className="text-palm-950 dark:text-white font-bold">{avgScore}%</span>
                </span>
              )}
            </div>
            <div className="flex items-end gap-2 h-32">
              {trend.map((a) => (
                <div key={a.id} className="flex-1 flex flex-col items-center gap-2 min-w-0">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{a.score}%</span>
                  <div className="w-full bg-palm-900/5 dark:bg-white/5 rounded-t-lg h-24 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-lg ${a.score === 100 ? 'bg-emerald-500' : a.score >= 70 ? 'bg-amber-500' : 'bg-rose-500'}`}
                      style={{ height: `${Math.max(4, a.score)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 truncate">
                    S{a.surah_number}:{a.ayah_number}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Weak spots */}
          {stats.totalMistakes > 0 && (
            <div className="card-surface rounded-[2rem] p-6">
              <h2 className="text-palm-950 dark:text-white font-semibold flex items-center gap-2 mb-1">
                <Target className="text-rose-400" size={18} />
                Tajweed Weak Spots
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                From {stats.totalMistakes} recorded mistake{stats.totalMistakes === 1 ? '' : 's'} — the rules and letters worth practising together.
              </p>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Top issues</h3>
                  <div className="space-y-2">
                    {stats.byIssue.slice(0, 5).map(({ issue, count }) => (
                      <div key={issue} className="flex items-center justify-between bg-cream-100 dark:bg-white/[0.03] rounded-xl px-3 py-2">
                        <span className="text-sm text-slate-700 dark:text-slate-300 truncate font-medium">{issue}</span>
                        <span className="text-xs font-bold text-rose-500 dark:text-rose-300">{count}×</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Top letters</h3>
                  {stats.byLetter.length > 0 ? (
                    <div className="space-y-2">
                      {stats.byLetter.slice(0, 5).map(({ letter, count }) => (
                        <div key={letter} className="flex items-center justify-between bg-cream-100 dark:bg-white/[0.03] rounded-xl px-3 py-2">
                          <span className="text-lg text-palm-900 dark:text-slate-200 font-quran">{letter}</span>
                          <span className="text-xs font-bold text-gold-600 dark:text-gold-300">{count}×</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">No letter-level detail recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Recent attempts */}
          <div className="card-surface rounded-[2rem] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-palm-950 dark:text-white font-semibold">Recent Attempts</h2>
              <Link to="/recitation-history" className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-gold-600 dark:text-gold-400 hover:text-gold-500">
                <History size={14} /> Full history
              </Link>
            </div>
            <div className="divide-y divide-palm-900/10 dark:divide-white/5">
              {attempts.slice(0, 5).map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="text-left">
                    <p className="text-palm-950 dark:text-white font-medium text-sm">Surah {a.surah_number} · Ayah {a.ayah_number}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {new Date(a.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                      {' · '}{a.correct_words}/{a.total_words} words correct
                      {a.peeked ? ' · peeked' : ''}
                    </p>
                  </div>
                  <span className={`text-lg font-bold ${a.score === 100 ? 'text-emerald-400' : a.score >= 70 ? 'text-amber-400' : 'text-rose-400'}`}>
                    {a.score}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
