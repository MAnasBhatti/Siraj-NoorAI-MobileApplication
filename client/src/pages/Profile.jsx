import { useState } from 'react';
import useAuth from '../hooks/useAuth';
import { logoutUser } from '../services/auth';
import { updateUserProfile } from '../services/profile';
import RewardShop, { SHOP_ITEMS } from '../components/Profile/RewardShop';
import Achievements from '../components/Achievements';
import { User, LogOut, Edit3, Loader2, AlertCircle, Calendar, Globe, Save, X, Trophy, ShoppingBag, Flame, Star, Sparkles, ShieldCheck, History } from 'lucide-react';
import { Link } from 'react-router-dom';

const AVATARS = ["👦", "👧", "🦁", "🐢", "🐦", "🌙", "⭐", "🚀", "👑", "🦸", "🥷", "🐉", "🧙"];

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('shop'); // 'shop', 'achievements', 'settings'
  
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [age, setAge] = useState(profile?.age || '');
  const [avatar, setAvatar] = useState(profile?.avatar || AVATARS[0]);
  const [preferredLanguage, setPreferredLanguage] = useState(profile?.preferredLanguage || 'en');
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  if (!profile) {
    return (
      <div className="pt-32 px-4 pb-32 min-h-screen text-center flex flex-col items-center justify-center">
        <Loader2 size={64} className="text-amber-400 animate-spin mb-6 drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]" />
        <h2 className="text-3xl font-black text-gradient-brand animate-pulse">Loading Hero Hub...</h2>
      </div>
    );
  }

  // Calculate Level & Progress Math
  const totalXp = profile?.xp || 0;
  const currentLevel = Math.floor(totalXp / 100) + 1;
  const xpInCurrentLevel = totalXp % 100;
  const streakCount = profile?.streak || 1;

  // Resolve equipped frame CSS class
  const equippedFrameObj = SHOP_ITEMS.find(item => item.id === profile?.equippedFrame);
  const frameClassName = equippedFrameObj?.className || 'border-amber-400/40 shadow-2xl';

  const validate = () => {
    const newErrors = {};
    if (!displayName.trim()) newErrors.displayName = "Name is required.";
    if (!age) newErrors.age = "Age is required.";
    else if (isNaN(age) || age < 3 || age > 18) newErrors.age = "Age must be between 3 and 18.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    
    try {
      setLoading(true);
      await updateUserProfile(user.id, {
        displayName,
        age: Number(age),
        avatar,
        preferredLanguage
      });
      await refreshProfile();
      setIsEditing(false);
    } catch (err) {
      console.error(err);
      setErrors({ global: "Failed to update profile. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      
      {/* ── HERO PROFILE HEADER CARD ── */}
      <div className="bg-gradient-to-br from-palm-800 via-palm-700 to-teal-700 border border-gold-400/30 rounded-[2.5rem] p-6 md:p-8 text-white shadow-lift relative overflow-hidden mb-8">
        
        {/* Glowing Orbs Decor */}
        <div className="absolute inset-0 pattern-islamic-gold pointer-events-none" />
        <div className="absolute top-0 right-0 -mt-32 -mr-32 w-96 h-96 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.18) 0%, rgba(251,191,36,0) 70%)' }} />

        <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
          
          {/* Avatar + Title + Name */}
          <div className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
            <div className="relative group">
              <div className={`w-28 h-28 md:w-32 md:h-32 rounded-full bg-white/10 backdrop-blur-md border-4 flex items-center justify-center text-5xl md:text-6xl shadow-2xl transition-transform duration-500 group-hover:scale-105 ${frameClassName}`}>
                <span>{profile.avatar}</span>
              </div>
              <div className="absolute -bottom-2 -right-2 bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 font-black text-xs px-3 py-1 rounded-full border-2 border-palm-900 shadow-lg flex items-center gap-1">
                <Sparkles size={12} className="fill-current" /> Lvl {currentLevel}
              </div>
            </div>

            <div>
              {profile.equippedTitle && (
                <span className="inline-block text-xs font-black text-gold-300 bg-gold-400/15 border border-gold-400/40 px-3 py-1 rounded-full mb-2 shadow-sm">
                  {profile.equippedTitle}
                </span>
              )}
              <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight drop-shadow-md">
                {profile.displayName}
              </h1>
              <p className="text-palm-100/85 text-xs md:text-sm font-medium mt-1">
                Age {profile.age} • {profile.preferredLanguage === 'ur' ? '🇵🇰 Urdu' : '🇬🇧 English'}
              </p>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-3 gap-3 md:gap-4 w-full md:w-auto">
            
            {/* XP Box */}
            <div className="bg-white/10 border border-white/15 p-4 rounded-3xl text-center min-w-[90px] md:min-w-[110px] hover:border-gold-400/50 transition-colors">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400 mx-auto mb-1" />
              <span className="text-[10px] text-palm-100/80 font-bold uppercase tracking-wider block">Total XP</span>
              <span className="text-xl md:text-2xl font-black text-amber-400">{totalXp}</span>
            </div>

            {/* Streak Box */}
            <div className="bg-white/10 border border-white/15 p-4 rounded-3xl text-center min-w-[90px] md:min-w-[110px] hover:border-orange-400/50 transition-colors">
              <Flame className="w-5 h-5 text-orange-500 fill-orange-500 mx-auto mb-1 animate-pulse" />
              <span className="text-[10px] text-palm-100/80 font-bold uppercase tracking-wider block">Streak</span>
              <span className="text-xl md:text-2xl font-black text-orange-400">{streakCount}d</span>
            </div>

            {/* Stories Read Box */}
            <div className="bg-white/10 border border-white/15 p-4 rounded-3xl text-center min-w-[90px] md:min-w-[110px] hover:border-emerald-300/50 transition-colors">
              <ShieldCheck className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
              <span className="text-[10px] text-palm-100/80 font-bold uppercase tracking-wider block">Stories</span>
              <span className="text-xl md:text-2xl font-black text-emerald-400">{profile.storiesRead || 0}</span>
            </div>
          </div>
        </div>

        {/* Level XP Progress Bar */}
        <div className="mt-6 pt-6 border-t border-white/15 relative z-10">
          <div className="flex justify-between items-center text-xs font-bold mb-2">
            <span className="text-palm-50">Level {currentLevel} Scholar Progress</span>
            <span className="text-amber-400">{xpInCurrentLevel} / 100 XP to Lvl {currentLevel + 1}</span>
          </div>
          <div className="w-full bg-palm-950/60 h-3 rounded-full overflow-hidden p-0.5 border border-white/15">
            <div 
              className="bg-gradient-to-r from-amber-400 to-amber-500 h-full rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]" 
              style={{ width: `${xpInCurrentLevel}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── QUICK LINKS: JOURNEY + RECITATION HISTORY + PARENT DASHBOARD ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 max-w-3xl mx-auto w-full">
        <Link
          to="/leaderboard"
          className="flex items-center gap-3 card-surface rounded-3xl px-5 py-4 min-h-[56px] hover:border-gold-400/60 transition-colors card-pop"
        >
          <Trophy className="text-gold-500 shrink-0" size={22} />
          <span className="text-left">
            <span className="block text-palm-950 dark:text-white font-bold text-sm">Your Journey</span>
            <span className="block text-slate-500 dark:text-slate-400 text-xs">Milestones &amp; progress</span>
          </span>
        </Link>
        <Link
          to="/recitation-history"
          className="flex items-center gap-3 card-surface rounded-3xl px-5 py-4 min-h-[56px] hover:border-gold-400/60 transition-colors card-pop"
        >
          <History className="text-gold-500 shrink-0" size={22} />
          <span className="text-left">
            <span className="block text-palm-950 dark:text-white font-bold text-sm">Recitation History</span>
            <span className="block text-slate-500 dark:text-slate-400 text-xs">Past attempts &amp; weak spots</span>
          </span>
        </Link>
        <Link
          to="/parent"
          className="flex items-center gap-3 card-surface rounded-3xl px-5 py-4 min-h-[56px] hover:border-gold-400/60 transition-colors card-pop"
        >
          <ShieldCheck className="text-palm-500 shrink-0" size={22} />
          <span className="text-left">
            <span className="block text-palm-950 dark:text-white font-bold text-sm">Parent Dashboard</span>
            <span className="block text-slate-500 dark:text-slate-400 text-xs">Progress overview for parents</span>
          </span>
        </Link>
      </div>

      {/* ── NAVIGATION TABS ── */}
      <div className="flex items-center justify-center gap-2 md:gap-4 mb-8 border-b border-palm-900/10 dark:border-white/10 pb-4">
        <button
          onClick={() => setActiveTab('shop')}
          className={`flex items-center gap-2 px-5 py-3 rounded-full font-black text-sm md:text-base transition-all duration-300 ${
            activeTab === 'shop'
              ? 'bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 shadow-gold-glow scale-105'
              : 'text-slate-500 dark:text-slate-400 hover:text-palm-700 dark:hover:text-white hover:bg-palm-600/10 dark:hover:bg-white/5'
          }`}
        >
          <ShoppingBag size={18} /> Reward Shop 🛒
        </button>

        <button
          onClick={() => setActiveTab('achievements')}
          className={`flex items-center gap-2 px-5 py-3 rounded-full font-black text-sm md:text-base transition-all duration-300 ${
            activeTab === 'achievements'
              ? 'bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 shadow-gold-glow scale-105'
              : 'text-slate-500 dark:text-slate-400 hover:text-palm-700 dark:hover:text-white hover:bg-palm-600/10 dark:hover:bg-white/5'
          }`}
        >
          <Trophy size={18} /> Badges 🏆
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 px-5 py-3 rounded-full font-black text-sm md:text-base transition-all duration-300 ${
            activeTab === 'settings'
              ? 'bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 shadow-gold-glow scale-105'
              : 'text-slate-500 dark:text-slate-400 hover:text-palm-700 dark:hover:text-white hover:bg-palm-600/10 dark:hover:bg-white/5'
          }`}
        >
          <Edit3 size={18} /> Settings ⚙️
        </button>
      </div>

      {/* ── TAB CONTENTS ── */}

      {/* TAB 1: REWARD SHOP */}
      {activeTab === 'shop' && (
        <div className="animate-in fade-in zoom-in-95 duration-300">
          <RewardShop />
        </div>
      )}

      {/* TAB 2: ACHIEVEMENTS */}
      {activeTab === 'achievements' && (
        <div className="animate-in fade-in zoom-in-95 duration-300">
          <Achievements />
        </div>
      )}

      {/* TAB 3: ACCOUNT SETTINGS */}
      {activeTab === 'settings' && (
        <div className="card-surface rounded-[2.5rem] p-6 md:p-8 relative z-10 max-w-2xl mx-auto animate-in fade-in zoom-in-95 duration-300">
          
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-black text-gold-600 dark:text-gold-400 flex items-center gap-2">
              <User size={24} /> Account & Profile Settings
            </h2>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 bg-cream-100 dark:bg-white/5 border border-palm-900/10 dark:border-white/10 text-slate-700 dark:text-slate-200 px-4 py-2 min-h-[44px] rounded-full hover:bg-cream-200 dark:hover:bg-white/10 font-bold text-xs"
              >
                <Edit3 size={14} /> Edit Fields
              </button>
            )}
          </div>

          {errors.global && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 p-3 rounded-2xl mb-6 text-sm flex items-start gap-3">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <p className="font-medium">{errors.global}</p>
            </div>
          )}

          {!isEditing ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-cream-100 dark:bg-white/5 border border-palm-900/10 dark:border-white/10 p-5 rounded-3xl text-center">
                  <span className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase block mb-1">Hero Name</span>
                  <span className="text-xl font-black text-palm-950 dark:text-white">{profile.displayName}</span>
                </div>
                <div className="bg-cream-100 dark:bg-white/5 border border-palm-900/10 dark:border-white/10 p-5 rounded-3xl text-center">
                  <span className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase block mb-1">Age</span>
                  <span className="text-xl font-black text-palm-950 dark:text-white">{profile.age}</span>
                </div>
              </div>

              <div className="bg-cream-100 dark:bg-white/5 border border-palm-900/10 dark:border-white/10 p-5 rounded-3xl flex items-center justify-between">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase block">Preferred Language</span>
                  <span className="text-lg font-black text-palm-950 dark:text-white">{profile.preferredLanguage === 'ur' ? 'Urdu (اردو)' : 'English'}</span>
                </div>
                <span className="text-3xl">{profile.preferredLanguage === 'ur' ? '🇵🇰' : '🇬🇧'}</span>
              </div>

              <div className="pt-6 border-t border-palm-900/10 dark:border-white/10">
                <button 
                  onClick={logoutUser}
                  className="w-full flex items-center justify-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 py-3.5 rounded-2xl hover:bg-rose-500 hover:text-white transition-all font-bold text-sm shadow-lg group"
                >
                  <LogOut size={16} className="group-hover:-translate-x-1 transition-transform" /> Sign Out from Account
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="flex flex-col gap-6">
              {/* Avatar Selector */}
              <div className="bg-cream-100 dark:bg-slate-900/40 border border-palm-900/10 dark:border-white/10 p-6 md:p-8 rounded-[2rem] shadow-inner">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    <User size={16} className="text-amber-400" /> Choose Hero Avatar
                  </label>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    🔒 Avatars with lock badge must be unlocked in Shop
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-3 sm:gap-4 justify-center">
                  {/* Free Starter Avatars */}
                  {["👦", "👧", "🐢", "🐦", "⭐"].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setAvatar(emoji)}
                      className={`text-3xl sm:text-4xl aspect-square sm:w-16 sm:h-16 flex items-center justify-center rounded-2xl transition-all duration-300 ${
                        avatar === emoji 
                          ? 'bg-amber-400 border-2 border-amber-400 scale-110 shadow-[0_0_20px_rgba(245,158,11,0.5)] transform -translate-y-1' 
                          : 'bg-white dark:bg-white/5 border border-palm-900/10 dark:border-white/10 hover:bg-cream-100 dark:hover:bg-white/10 hover:border-palm-500/30 dark:hover:border-white/20 hover:scale-105 cursor-pointer'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}

                  {/* Shop Premium Avatars */}
                  {SHOP_ITEMS.filter(i => i.category === 'avatars').map((item) => {
                    const isUnlocked = profile?.unlockedItems?.includes(item.id);
                    const isSelected = avatar === item.emoji;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (isUnlocked) {
                            setAvatar(item.emoji);
                          } else {
                            // Switch to shop tab if locked
                            setActiveTab('shop');
                          }
                        }}
                        title={isUnlocked ? `Select ${item.name}` : `Locked! Click to buy in Reward Shop for ${item.cost} XP`}
                        className={`relative text-3xl sm:text-4xl aspect-square sm:w-16 sm:h-16 flex items-center justify-center rounded-2xl transition-all duration-300 ${
                          isSelected 
                            ? 'bg-amber-400 border-2 border-amber-400 scale-110 shadow-[0_0_20px_rgba(245,158,11,0.5)] transform -translate-y-1' 
                            : isUnlocked 
                            ? 'bg-white dark:bg-white/5 border border-palm-900/10 dark:border-white/10 hover:bg-cream-100 dark:hover:bg-white/10 hover:border-palm-500/30 dark:hover:border-white/20 hover:scale-105 cursor-pointer' 
                            : 'bg-slate-200 dark:bg-slate-950/80 border border-palm-900/5 dark:border-white/5 opacity-40 grayscale hover:opacity-60 cursor-pointer'
                        }`}
                      >
                        <span>{item.emoji}</span>
                        {!isUnlocked && (
                          <span className="absolute -top-1.5 -right-1.5 bg-slate-950 border border-amber-400/50 text-amber-400 w-5 h-5 rounded-full text-[10px] shadow-lg flex items-center justify-center">
                            🔒
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Name Input */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Hero Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-white/5 border border-palm-900/15 dark:border-white/10 focus:border-palm-500 focus:outline-none text-palm-950 dark:text-white text-base font-medium"
                />
                {errors.displayName && <p className="text-rose-400 text-xs mt-1 font-bold">{errors.displayName}</p>}
              </div>

              {/* Age Input */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Age</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-white/5 border border-palm-900/15 dark:border-white/10 focus:border-palm-500 focus:outline-none text-palm-950 dark:text-white text-base font-medium"
                />
                {errors.age && <p className="text-rose-400 text-xs mt-1 font-bold">{errors.age}</p>}
              </div>

              {/* Form Buttons */}
              <div className="flex gap-4 pt-4 border-t border-palm-900/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-3 min-h-[48px] rounded-full bg-cream-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm hover:bg-cream-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 min-h-[48px] rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 font-black text-sm hover:brightness-105 flex items-center justify-center gap-2 shadow-gold-glow"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <><Save size={16} /> Save Changes</>}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

    </div>
  );
}