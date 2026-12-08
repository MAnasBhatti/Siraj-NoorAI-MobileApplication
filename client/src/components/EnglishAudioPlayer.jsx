import { useState, useRef, useEffect } from 'react';
import { Play, Pause } from 'lucide-react';

function EnglishAudioPlayer({ text, onCharIndexChange, onIsPlayingChange }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  const utteranceRef = useRef(null);
  const timerRef = useRef(null);
  const startCharIndexRef = useRef(0);
  const startTimeRef = useRef(0);

  const totalChars = text ? text.length : 0;

  // Calculate estimated total duration at 1x speed (~13.5 chars per sec)
  const baseDuration = Math.max(1, Math.round(totalChars / 13.5));
  const duration = Math.max(1, baseDuration / playbackRate);

  // Notify parent of isPlaying state
  useEffect(() => {
    if (onIsPlayingChange) onIsPlayingChange(isPlaying);
  }, [isPlaying, onIsPlayingChange]);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startTimer = (fromTime, rate) => {
    stopTimer();
    startTimeRef.current = Date.now();
    const initialTime = fromTime;

    timerRef.current = setInterval(() => {
      const elapsed = ((Date.now() - startTimeRef.current) / 1000) * rate;
      const newTime = Math.min(duration, initialTime + elapsed);
      setCurrentTime(newTime);
    }, 100);
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    stopTimer();
    setIsPlaying(false);
    if (onCharIndexChange) onCharIndexChange(-1);
  };

  // Clean up on unmount or text change
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      stopTimer();
      if (onCharIndexChange) onCharIndexChange(-1);
      if (onIsPlayingChange) onIsPlayingChange(false);
    };
  }, [text]);

  const speak = (startChar = 0, startTimeVal = null, overrideRate = null) => {
    window.speechSynthesis.cancel();
    stopTimer();

    if (!text) return;

    const rateToUse = overrideRate || playbackRate;

    // Find clean word boundary
    let charIndexToUse = startChar;
    if (charIndexToUse > 0 && charIndexToUse < text.length) {
      const spaceIdx = text.lastIndexOf(' ', charIndexToUse);
      if (spaceIdx !== -1) charIndexToUse = spaceIdx + 1;
    }

    const textToSpeak = text.slice(charIndexToUse);
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utteranceRef.current = utterance;
    utterance.rate = rateToUse;

    startCharIndexRef.current = charIndexToUse;
    const calcTime = startTimeVal !== null ? startTimeVal : (charIndexToUse / totalChars) * duration;
    setCurrentTime(calcTime);

    utterance.onboundary = (event) => {
      if (event.name === 'word') {
        const absIndex = startCharIndexRef.current + event.charIndex;
        if (onCharIndexChange) onCharIndexChange(absIndex);
        const progressRatio = absIndex / totalChars;
        const timeFromBoundary = progressRatio * duration;
        setCurrentTime(timeFromBoundary);
      }
    };

    utterance.onend = () => {
      stopTimer();
      setIsPlaying(false);
      setCurrentTime(duration);
      if (onCharIndexChange) onCharIndexChange(-1);
    };

    utterance.onerror = (e) => {
      console.error("SpeechSynthesis error:", e);
      stopTimer();
      setIsPlaying(false);
      if (onCharIndexChange) onCharIndexChange(-1);
    };

    setIsPlaying(true);
    startTimer(calcTime, rateToUse);
    window.speechSynthesis.speak(utterance);
  };

  const togglePlayPause = () => {
    if (isPlaying) {
      stop();
    } else {
      let startFrom = currentTime;
      if (currentTime >= duration - 0.5) {
        startFrom = 0;
      }
      const targetChar = Math.floor((startFrom / duration) * totalChars);
      speak(targetChar, startFrom);
    }
  };

  const onSeek = (e) => {
    const time = Number(e.target.value);
    setCurrentTime(time);
    const targetChar = Math.floor((time / duration) * totalChars);

    if (onCharIndexChange) {
      onCharIndexChange(targetChar);
    }

    if (isPlaying) {
      speak(targetChar, time);
    }
  };

  const changeSpeed = () => {
    let newRate = 1;
    if (playbackRate === 1) newRate = 1.25;
    else if (playbackRate === 1.25) newRate = 0.75;

    setPlaybackRate(newRate);

    if (isPlaying) {
      const currentRatio = currentTime / duration;
      const targetChar = Math.floor(currentRatio * totalChars);
      speak(targetChar, currentTime, newRate);
    }
  };

  const formatTime = (time) => {
    if (isNaN(time)) return "00:00";
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="p-4 flex flex-row items-center gap-4 border border-white/5 shadow-2xl rounded-full bg-slate-900/30 backdrop-blur-md">
      
      {/* Play/Pause Button */}
      <button 
        onClick={togglePlayPause}
        className="bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 rounded-full flex items-center justify-center hover:scale-105 transition-transform shrink-0 shadow-[0_0_20px_rgba(245,158,11,0.3)] w-12 h-12"
      >
        {isPlaying ? <Pause fill="currentColor" size={20} /> : <Play fill="currentColor" size={20} className="ml-1" />}
      </button>

      {/* Progress Bar & Timers */}
      <div className="flex-1 w-full flex items-center gap-4">
        <span className="text-slate-400 font-mono w-12 text-right text-sm">
          {formatTime(currentTime)}
        </span>
        
        <div className="relative flex-1 h-3 flex items-center group">
          <input 
            type="range" 
            min="0" 
            max={duration || 100} 
            step="0.1"
            value={currentTime} 
            onChange={onSeek}
            className="absolute w-full h-full opacity-0 cursor-pointer z-10"
          />
          {/* Custom track */}
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-amber-400 to-amber-500"
              style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
            />
          </div>
          {/* Custom thumb */}
          <div 
            className="absolute h-4 w-4 bg-white rounded-full shadow border-2 border-amber-500 pointer-events-none group-hover:scale-125 transition-transform"
            style={{ left: `calc(${(currentTime / (duration || 1)) * 100}% - 8px)` }}
          />
        </div>
        
        <span className="text-slate-400 font-mono w-12 text-left text-sm">
          {formatTime(duration)}
        </span>
      </div>

      {/* Speed Toggle */}
      <button 
        onClick={changeSpeed}
        className="bg-white/10 hover:bg-white/20 px-5 py-2.5 rounded-full font-bold text-sm transition-colors shrink-0 text-slate-200 border border-white/5"
      >
        {playbackRate}x
      </button>

    </div>
  );
}

export default EnglishAudioPlayer;
