import { useState } from 'react';
import { Volume2, RotateCw, Bookmark, Sparkles, CheckCircle2 } from 'lucide-react';

function Flashcard({ item, isFavorite, onToggleFavorite }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const speakArabic = (e) => {
    e.stopPropagation();
    setIsPlayingAudio(true);

    try {
      // Primary: Google TTS API for crystal clear Arabic pronunciation
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(item.arabic)}&tl=ar&client=tw-ob`;
      const audio = new Audio(ttsUrl);
      
      audio.onended = () => setIsPlayingAudio(false);
      audio.onerror = () => {
        // Fallback: Web Speech API
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(item.arabic);
          utterance.lang = 'ar';
          utterance.rate = 0.85;
          utterance.onend = () => setIsPlayingAudio(false);
          utterance.onerror = () => setIsPlayingAudio(false);
          window.speechSynthesis.speak(utterance);
        } else {
          setIsPlayingAudio(false);
        }
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Fallback: Web Speech API if audio.play() promise rejected
          if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(item.arabic);
            utterance.lang = 'ar';
            utterance.rate = 0.85;
            utterance.onend = () => setIsPlayingAudio(false);
            utterance.onerror = () => setIsPlayingAudio(false);
            window.speechSynthesis.speak(utterance);
          } else {
            setIsPlayingAudio(false);
          }
        });
      }
    } catch (err) {
      setIsPlayingAudio(false);
    }
  };

  return (
    <div 
      className="w-full h-[360px] cursor-pointer group [perspective:1000px]"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div 
        className={`relative w-full h-full duration-700 [transform-style:preserve-3d] transition-all ease-out ${
          isFlipped ? '[transform:rotateY(180deg)]' : ''
        }`}
      >
        {/* ================= FRONT OF CARD ================= */}
        <div className="absolute inset-0 w-full h-full rounded-[2.5rem] p-6 bg-[#131722]/90 backdrop-blur-xl border border-white/10 shadow-2xl flex flex-col justify-between [backface-visibility:hidden] overflow-hidden group-hover:border-amber-400/40 transition-colors">
          
          {/* Card Ambient Background Glow */}
          <div 
            className={`absolute top-0 right-0 w-44 h-44 rounded-full blur-3xl opacity-30 bg-gradient-to-br ${item.color} pointer-events-none`}
          />

          {/* Top Bar */}
          <div className="flex items-center justify-between z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/5 border border-white/10 text-amber-300 uppercase tracking-widest">
              <Sparkles size={12} /> {item.category}
            </span>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(item.id);
              }}
              className={`p-2 rounded-full border transition-all ${
                isFavorite 
                  ? 'bg-amber-500/20 border-amber-400 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.4)]' 
                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <Bookmark size={16} fill={isFavorite ? "currentColor" : "none"} />
            </button>
          </div>

          {/* Center Graphic & Arabic Word */}
          <div className="flex flex-col items-center justify-center text-center my-auto z-10 gap-3">
            <div className="text-5xl mb-1 filter drop-shadow-lg transform group-hover:scale-110 transition-transform duration-300">
              {item.iconVisual || item.icon}
            </div>

            <h3 className="text-4xl md:text-5xl font-black text-amber-300 font-urdu tracking-wide drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
              {item.arabic}
            </h3>

            <p className="text-slate-300 font-semibold text-base tracking-wider uppercase">
              {item.transliteration}
            </p>
          </div>

          {/* Bottom Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-white/5 z-10">
            <button
              onClick={speakArabic}
              className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs transition-all ${
                isPlayingAudio 
                  ? 'bg-amber-500 text-slate-900 shadow-[0_0_15px_rgba(245,158,11,0.6)] animate-pulse' 
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
              }`}
            >
              <Volume2 size={16} className={isPlayingAudio ? 'animate-bounce' : ''} />
              <span>{isPlayingAudio ? 'Speaking...' : 'Pronounce'}</span>
            </button>

            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium group-hover:text-amber-300 transition-colors">
              <span>Flip</span>
              <RotateCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
            </div>
          </div>
        </div>

        {/* ================= BACK OF CARD ================= */}
        <div className="absolute inset-0 w-full h-full rounded-[2.5rem] p-6 bg-[#1a2030]/95 backdrop-blur-2xl border border-amber-400/30 shadow-2xl flex flex-col justify-between [transform:rotateY(180deg)] [backface-visibility:hidden] overflow-hidden">
          
          {/* Ambient Inner Glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent pointer-events-none" />

          {/* Top Bar Back */}
          <div className="flex items-center justify-between z-10 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{item.icon}</span>
              <span className="font-bold text-white text-base">{item.transliteration}</span>
            </div>
            <span className="text-amber-400 font-urdu font-bold text-xl">{item.arabic}</span>
          </div>

          {/* Meanings & Ayah Context */}
          <div className="flex flex-col justify-center gap-4 my-auto z-10 text-center">
            
            <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
              <p className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">Meaning</p>
              <h4 className="text-2xl font-black text-white">{item.englishMeaning}</h4>
              <p className="text-amber-300 font-urdu text-lg font-bold mt-0.5">{item.urduMeaning}</p>
            </div>

            <div className="bg-amber-500/10 rounded-2xl p-4 border border-amber-500/20 text-center">
              <p className="text-[11px] uppercase tracking-widest text-amber-400 font-bold mb-1.5 flex items-center justify-center gap-1">
                <CheckCircle2 size={12} /> Quran Ayah Context
              </p>
              <p className="text-lg font-urdu text-amber-200 font-bold mb-1 leading-relaxed" dir="rtl">
                {item.ayahArabic}
              </p>
              <p className="text-xs text-slate-300 italic">
                "{item.ayahTranslation}"
              </p>
              <span className="inline-block text-[10px] text-amber-400/80 font-mono mt-2 bg-black/30 px-2.5 py-0.5 rounded-full">
                {item.reference}
              </span>
            </div>

          </div>

          {/* Bottom Flip Action */}
          <div className="flex justify-center pt-2 z-10">
            <span className="text-xs text-amber-400 font-semibold flex items-center gap-1.5 bg-amber-400/10 px-4 py-1.5 rounded-full border border-amber-400/20">
              <RotateCw size={14} /> Tap to Return
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Flashcard;
