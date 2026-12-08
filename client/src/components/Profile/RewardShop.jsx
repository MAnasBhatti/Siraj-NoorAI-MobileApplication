import { useState } from 'react';
import { ShoppingBag, Sparkles, Check, Lock, Star, Shield, Award, Zap } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { updateUserProfile } from '../../services/profile';

export const SHOP_ITEMS = [
  // ── AVATARS ──
  { id: 'avatar-king', category: 'avatars', name: 'Royal King', emoji: '👑', cost: 100, desc: 'Rule the learning realm with majesty' },
  { id: 'avatar-hero', category: 'avatars', name: 'Superhero', emoji: '🦸', cost: 120, desc: 'Hero of truth and kindness' },
  { id: 'avatar-ninja', category: 'avatars', name: 'Shadow Ninja', emoji: '🥷', cost: 150, desc: 'Swift and focused scholar' },
  { id: 'avatar-astro', category: 'avatars', name: 'Cosmic Astronaut', emoji: '🚀', cost: 180, desc: 'Explore knowledge beyond the stars' },
  { id: 'avatar-lion', category: 'avatars', name: 'Golden Lion', emoji: '🦁', cost: 200, desc: 'Brave and wise leader' },
  { id: 'avatar-dragon', category: 'avatars', name: 'Mystic Dragon', emoji: '🐉', cost: 250, desc: 'Legendary power of wisdom' },
  { id: 'avatar-wizard', category: 'avatars', name: 'Spell Wizard', emoji: '🧙', cost: 300, desc: 'Master of Islamic vocabulary' },
  { id: 'avatar-moon', category: 'avatars', name: 'Crescent Guardian', emoji: '🌙', cost: 350, desc: 'Protector of sacred stories' },

  // ── GLOW FRAMES ──
  { id: 'frame-gold', category: 'frames', name: 'Golden Aura', icon: '🌟', cost: 150, desc: 'Shining gold profile halo', className: 'border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.6)] animate-pulse' },
  { id: 'frame-neon', category: 'frames', name: 'Cyber Neon', icon: '⚡', cost: 200, desc: 'Electric blue glowing border', className: 'border-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.7)] animate-pulse' },
  { id: 'frame-emerald', category: 'frames', name: 'Crescent Emerald', icon: '🌙', cost: 250, desc: 'Sacred green radiant glow', className: 'border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.7)] animate-pulse' },
  { id: 'frame-violet', category: 'frames', name: 'Cosmic Violet', icon: '🔮', cost: 300, desc: 'Mystical purple starlight ring', className: 'border-purple-400 shadow-[0_0_25px_rgba(168,85,247,0.7)] animate-pulse' },
  { id: 'frame-flame', category: 'frames', name: 'Flame Aura', icon: '🔥', cost: 400, desc: 'Blazing fire champion ring', className: 'border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.8)] animate-pulse' },

  // ── HERO TITLES ──
  { id: 'title-scholar', category: 'titles', name: 'Siraj Scholar', titleText: '✨ Siraj Scholar', cost: 80, desc: 'Dedicated seeker of knowledge' },
  { id: 'title-wizard', category: 'titles', name: 'Word Magic Wizard', titleText: '🪄 Word Wizard', cost: 150, desc: 'Master of vocabulary games' },
  { id: 'title-storyteller', category: 'titles', name: 'Master Storyteller', titleText: '📖 Master Storyteller', cost: 220, desc: 'Knows stories of all Prophets' },
  { id: 'title-guardian', category: 'titles', name: 'Quran Guardian', titleText: '🛡️ Quran Guardian', cost: 300, desc: 'Fluent reciter of Juz Amma' },
  { id: 'title-legend', category: 'titles', name: 'Legendary Hero', titleText: '👑 Legendary Hero', cost: 500, desc: 'Ultimate NoorKids Champion' }
];

export default function RewardShop() {
  const { user, profile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('avatars');
  const [purchasingId, setPurchasingId] = useState(null);
  const [celebrationMsg, setCelebrationMsg] = useState(null);

  const totalXp = profile?.xp || 0;
  const unlockedItems = profile?.unlockedItems || ['avatar-king', 'title-scholar'];
  const equippedFrame = profile?.equippedFrame || null;
  const equippedTitle = profile?.equippedTitle || '✨ Siraj Scholar';

  const items = SHOP_ITEMS.filter(item => item.category === activeTab);

  const handleUnlock = async (item) => {
    if (totalXp < item.cost) return;

    try {
      setPurchasingId(item.id);
      const newXp = totalXp - item.cost;
      const newUnlocked = [...newSet(unlockedItems), item.id];
      
      const updateData = {
        xp: newXp,
        unlockedItems: newUnlocked
      };

      // Automatically equip item upon purchase
      if (item.category === 'avatars') updateData.avatar = item.emoji;
      if (item.category === 'frames') updateData.equippedFrame = item.id;
      if (item.category === 'titles') updateData.equippedTitle = item.titleText;

      await updateUserProfile(user.id, updateData);
      
      // Update local storage backup
      if (user?.id) {
        localStorage.setItem(`userXp_${user.id}`, newXp);
      }

      await refreshProfile();
      setCelebrationMsg(`🎉 Unlocked ${item.name}!`);
      setTimeout(() => setCelebrationMsg(null), 3000);
    } catch (err) {
      console.error("Failed to purchase item:", err);
    } finally {
      setPurchasingId(null);
    }
  };

  const handleEquip = async (item) => {
    try {
      const updateData = {};
      if (item.category === 'avatars') updateData.avatar = item.emoji;
      if (item.category === 'frames') updateData.equippedFrame = equippedFrame === item.id ? null : item.id;
      if (item.category === 'titles') updateData.equippedTitle = equippedTitle === item.titleText ? null : item.titleText;

      await updateUserProfile(user.id, updateData);
      await refreshProfile();
    } catch (err) {
      console.error("Failed to equip item:", err);
    }
  };

  return (
    <div className="w-full">
      
      {/* Toast Celebration */}
      {celebrationMsg && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black px-6 py-3 rounded-full shadow-[0_0_30px_rgba(245,158,11,0.6)] animate-bounce text-sm md:text-base flex items-center gap-2">
          <Sparkles className="w-5 h-5 fill-current" />
          <span>{celebrationMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-indigo-500/20 border border-amber-400/30 p-6 md:p-8 rounded-3xl mb-8 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_0_40px_rgba(245,158,11,0.15)]">
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
            <ShoppingBag size={32} />
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              XP Reward Shop 🛒
            </h2>
            <p className="text-xs md:text-sm text-slate-300 font-medium mt-1">
              Redeem your hard-earned XP for cool avatars, glowing frames, and hero titles!
            </p>
          </div>
        </div>

        {/* Current XP Pill */}
        <div className="bg-slate-900/80 border border-amber-400/50 px-6 py-3 rounded-2xl flex items-center gap-3 shadow-xl shrink-0 relative z-10">
          <Star className="w-6 h-6 text-amber-400 fill-amber-400 animate-spin-slow" />
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">Your Balance</span>
            <span className="text-2xl font-black text-amber-400">{totalXp} <span className="text-xs font-bold text-amber-300">XP</span></span>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center justify-center gap-3 mb-8 bg-slate-900/60 p-2 rounded-2xl border border-white/10 max-w-md mx-auto">
        <button
          onClick={() => setActiveTab('avatars')}
          className={`flex-1 py-3 rounded-xl font-bold text-xs md:text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'avatars' 
              ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]' 
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          🎭 Avatars
        </button>
        <button
          onClick={() => setActiveTab('frames')}
          className={`flex-1 py-3 rounded-xl font-bold text-xs md:text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'frames' 
              ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]' 
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          🖼️ Frames
        </button>
        <button
          onClick={() => setActiveTab('titles')}
          className={`flex-1 py-3 rounded-xl font-bold text-xs md:text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'titles' 
              ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]' 
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          🏷️ Titles
        </button>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => {
          const isUnlocked = unlockedItems.includes(item.id);
          const isEquipped = 
            (item.category === 'avatars' && profile?.avatar === item.emoji) ||
            (item.category === 'frames' && equippedFrame === item.id) ||
            (item.category === 'titles' && equippedTitle === item.titleText);

          const canAfford = totalXp >= item.cost;

          return (
            <div
              key={item.id}
              className={`relative bg-slate-900/80 border rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 group overflow-hidden ${
                isEquipped 
                  ? 'border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.25)] bg-slate-900' 
                  : isUnlocked 
                  ? 'border-emerald-500/40 hover:border-emerald-400/80 hover:-translate-y-1' 
                  : 'border-white/10 hover:border-white/20'
              }`}
            >
              {/* Top Badge */}
              <div className="flex justify-between items-start mb-4">
                {isEquipped ? (
                  <span className="bg-amber-400 text-slate-950 text-[10px] font-black uppercase px-3 py-1 rounded-full shadow-[0_0_10px_rgba(245,158,11,0.5)]">
                    Equipped ✨
                  </span>
                ) : isUnlocked ? (
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold uppercase px-3 py-1 rounded-full flex items-center gap-1">
                    <Check size={12} /> Owned
                  </span>
                ) : (
                  <span className="bg-white/5 text-slate-400 border border-white/10 text-[10px] font-bold uppercase px-3 py-1 rounded-full flex items-center gap-1">
                    <Lock size={12} /> Locked
                  </span>
                )}

                <div className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/20 px-3 py-1 rounded-full">
                  <Star size={12} className="text-amber-400 fill-amber-400" />
                  <span className="text-xs font-bold text-amber-400">{item.cost} XP</span>
                </div>
              </div>

              {/* Display Icon / Avatar / Frame Preview */}
              <div className="my-4 flex flex-col items-center justify-center">
                {item.category === 'avatars' && (
                  <div className="w-24 h-24 rounded-full bg-slate-800 border-2 border-white/10 flex items-center justify-center text-5xl shadow-2xl group-hover:scale-110 transition-transform duration-300">
                    {item.emoji}
                  </div>
                )}

                {item.category === 'frames' && (
                  <div className={`w-24 h-24 rounded-full bg-slate-800 border-4 flex items-center justify-center text-4xl shadow-2xl transition-transform duration-300 group-hover:scale-110 ${item.className}`}>
                    {profile?.avatar || '👦'}
                  </div>
                )}

                {item.category === 'titles' && (
                  <div className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-center shadow-inner group-hover:scale-105 transition-transform duration-300">
                    <span className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-500 tracking-wide">
                      {item.titleText}
                    </span>
                  </div>
                )}

                <h3 className="text-lg font-black text-white mt-4 text-center">{item.name}</h3>
                <p className="text-xs text-slate-400 text-center font-medium mt-1 leading-relaxed px-2">
                  {item.desc}
                </p>
              </div>

              {/* Action Button */}
              <div className="mt-4 pt-4 border-t border-white/5">
                {isUnlocked ? (
                  <button
                    onClick={() => handleEquip(item)}
                    className={`w-full py-3 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
                      isEquipped 
                        ? 'bg-white/10 text-slate-300 hover:bg-white/20 border border-white/10' 
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:scale-105'
                    }`}
                  >
                    {isEquipped ? 'Unequip' : 'Equip Item'}
                  </button>
                ) : (
                  <button
                    onClick={() => handleUnlock(item)}
                    disabled={!canAfford || purchasingId === item.id}
                    className={`w-full py-3 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
                      canAfford 
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:scale-105 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.3)]' 
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
                    }`}
                  >
                    {purchasingId === item.id ? (
                      'Unlocking...'
                    ) : canAfford ? (
                      <><Sparkles size={16} /> Unlock for {item.cost} XP</>
                    ) : (
                      <><Lock size={16} /> Need {item.cost - totalXp} More XP</>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function newSet(arr) {
  return Array.from(new Set(arr));
}
