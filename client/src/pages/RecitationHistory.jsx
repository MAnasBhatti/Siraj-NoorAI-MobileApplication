import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { History, Loader2, BookOpen, Target, EyeOff } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { getRecitationAttempts, getMistakeStats } from '../services/recitationHistory';

function StatBars({ items, labelKey, barClass }) {
  if (!items || items.length === 0) return null;
  const max = Math.max(...items.map(i => i.count));
  return (
    <div className="space-y-2.5">
      {items.slice(0, 6).map((item) => (
        <div key={item[labelKey]} className="flex items-center gap-3">
          <span className="text-sm text-slate-300 w-36 truncate text-left" dir="auto">
            {item[labelKey]}
          </span>
          <div className="flex-1 h-2.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${barClass}`}
              style={{ width: `${Math.max(8, (item.count / max) * 100)}%` }}
            />
          </div>
          <span className="text-xs font-bold text-slate-400 w-8 text-right">{item.count}×</span>
        </div>
      ))}
    </div>
  );
}

export default function RecitationHistory() {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState([]);
  const [stats, setStats] = useState({ totalMistakes: 0, byIssue: [], byLetter: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Guests never reach this page (ProtectedRoute), and the effect
    // re-runs when the signed-in user becomes available.
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      const [attemptRows, mistakeStats] = await Promise.all([
        getRecitationAttempts(user.id, 50),
        getMistakeStats(user.id),
      ]);
      if (!cancelled) {
        setAttempts(attemptRows);
        setStats(mistakeStats);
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

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
          <History className="text-amber-500" />
          Recitation History
        </h1>
        <p className="text-slate-400">Every practice attempt is saved here — see your scores and the sounds to work on next.</p>
      </div>

      {attempts.length === 0 ? (
        <div className="bg-[#141824] rounded-2xl p-8 border border-white/5 text-center">
          <BookOpen className="text-slate-500 mx-auto mb-4" size={40} />
          <h2 className="text-white font-semibold mb-2">No practice attempts yet</h2>
          <p className="text-slate-400 text-sm mb-6">
            Open a Surah, press the microphone in Practice Recitation, and your graded attempts will appear here.
          </p>
          <Link
            to="/quran"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 font-black text-xs hover:scale-105 transition-transform"
          >
            <BookOpen size={16} /> Go to Quran Practice
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Weak spots */}
          {stats.totalMistakes > 0 && (
            <div className="bg-[#141824] rounded-2xl p-6 border border-white/5">
              <h2 className="text-white font-semibold flex items-center gap-2 mb-1">
                <Target className="text-rose-400" size={18} />
                My Weak Spots
              </h2>
              <p className="text-xs text-slate-500 mb-5">
                Based on {stats.totalMistakes} saved mistake{stats.totalMistakes === 1 ? '' : 's'} — practice these to level up!
              </p>

              {stats.byIssue.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Most common issues</h3>
                  <StatBars items={stats.byIssue} labelKey="issue" barClass="bg-rose-500/80" />
                </div>
              )}

              {stats.byLetter.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Letters to practice</h3>
                  <StatBars items={stats.byLetter} labelKey="letter" barClass="bg-amber-500/80" />
                </div>
              )}
            </div>
          )}

          {/* Attempts list */}
          <div className="bg-[#141824] rounded-2xl p-6 border border-white/5">
            <h2 className="text-white font-semibold mb-4">Past Attempts</h2>
            <div className="divide-y divide-white/5">
              {attempts.map((a) => (
                <div key={a.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="text-left">
                    <p className="text-white font-medium text-sm">
                      Surah {a.surah_number} · Ayah {a.ayah_number}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(a.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                      {' · '}
                      {new Date(a.created_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                      {' · '}
                      {a.correct_words}/{a.total_words} words correct
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {a.peeked && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 px-2 py-1 rounded-full">
                        <EyeOff size={10} /> Peeked
                      </span>
                    )}
                    <span className={`text-lg font-bold ${a.score === 100 ? 'text-emerald-400' : a.score >= 70 ? 'text-amber-400' : 'text-rose-400'}`}>
                      {a.score}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
