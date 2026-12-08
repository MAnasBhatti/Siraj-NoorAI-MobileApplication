import { useState, useRef, useEffect } from 'react';
import API_BASE from '../../services/api';
import { Mic, Square, Loader2, AlertCircle, Volume2, Play, Pause, Star, Sparkles, Eye, EyeOff } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { updateUserProfile } from '../../services/profile';
import { saveRecitationAttempt } from '../../services/recitationHistory';
import { advanceReveal, splitWords } from '../../utils/revealMatch';

export default function PracticeRecitation({ surahNumber, ayahNumber, targetText, hideMode = false, onToggleHideMode, onPeek, revealMode = false, onToggleRevealMode, onRevealProgress }) {
  const { user, profile, refreshProfile } = useAuth();
  const [xpAwarded, setXpAwarded] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [attemptCount, setAttemptCount] = useState(0);
  const [lastAttemptAudioUrl, setLastAttemptAudioUrl] = useState(null);
  const [isPlayingAttempt, setIsPlayingAttempt] = useState(false);

  // Hide & Recite: true once the child peeks at the hidden ayah during the
  // current attempt cycle; reset after the graded attempt is saved.
  const peekedRef = useRef(false);

  // ── Phase 6: Recite & Reveal ──────────────────────────────────────────────
  // While recording in reveal mode, every ~4s the audio captured SO FAR is
  // sent to the same grading endpoint; the returned transcript advances a
  // reveal pointer (utils/revealMatch) and the parent un-blurs those words.
  // Reveal is best-effort only: it never blocks or loses the recording.
  const [revealedCount, setRevealedCount] = useState(0);
  const [revealFailed, setRevealFailed] = useState(false);
  const modeRef = useRef('normal'); // 'normal' | 'hide' | 'reveal'
  const revealTimerRef = useRef(null);
  const revealInFlightRef = useRef(false);
  const revealStateRef = useRef({ pointer: 0, transcriptCursor: 0 });
  const revealChecksRef = useRef(0);   // chunk checks attempted this recording
  const revealWorkedRef = useRef(false); // at least one chunk check succeeded
  const totalWords = splitWords(targetText).length;
  const mode = revealMode ? 'reveal' : hideMode ? 'hide' : 'normal';

  const resetReveal = () => {
    revealStateRef.current = { pointer: 0, transcriptCursor: 0 };
    setRevealedCount(0);
    onRevealProgress?.(0);
  };

  const switchMode = (next) => {
    if (isRecording || isGrading) return;
    modeRef.current = next;
    if (next === 'hide') {
      onToggleRevealMode?.(false);
      peekedRef.current = false;
      onToggleHideMode?.(true);
    } else if (next === 'reveal') {
      onToggleHideMode?.(false);
      setRevealFailed(false);
      resetReveal();
      onToggleRevealMode?.(true);
    } else {
      onToggleHideMode?.(false);
      onToggleRevealMode?.(false);
    }
  };

  const stopRevealTimer = () => {
    if (revealTimerRef.current) {
      clearInterval(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  };

  // One live-reveal check: POST the prefix audio to the normal practice
  // endpoint and advance the pointer from the returned transcript.
  // Any failure is silent — the tick is simply skipped.
  const runRevealCheck = async () => {
    if (revealInFlightRef.current) return; // never stack requests
    if (!audioChunksRef.current.length) return;
    const mimeTypeUsed = mediaRecorderRef.current?.mimeType || 'audio/webm';
    const prefixBlob = new Blob(audioChunksRef.current, { type: mimeTypeUsed });
    if (prefixBlob.size === 0) return;

    revealInFlightRef.current = true;
    revealChecksRef.current += 1;
    try {
      let extension = 'webm';
      if (mimeTypeUsed.includes('mp4')) extension = 'mp4';
      else if (mimeTypeUsed.includes('ogg')) extension = 'ogg';
      else if (mimeTypeUsed.includes('wav')) extension = 'wav';
      else if (mimeTypeUsed.includes('aac')) extension = 'aac';

      const formData = new FormData();
      formData.append('targetText', targetText);
      if (surahNumber) formData.append('surahNumber', surahNumber);
      if (ayahNumber) formData.append('ayahNumber', ayahNumber);
      formData.append('audio', prefixBlob, `recitation.${extension}`);

      const response = await fetch(`${API_BASE}/api/quran/practice`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (!response.ok || data.aiEngineDown) return; // engine busy/offline — skip tick

      revealWorkedRef.current = true;
      let heardWords = null;
      if (data.transcript) {
        heardWords = splitWords(data.transcript);
      } else if (Array.isArray(data.words)) {
        heardWords = data.words
          .filter(w => (w.matched !== undefined ? w.matched : w.correct))
          .map(w => w.word);
      }
      if (!heardWords) return;

      const prevPointer = revealStateRef.current.pointer;
      const next = advanceReveal(splitWords(targetText), heardWords, revealStateRef.current);
      revealStateRef.current = next;
      if (next.pointer !== prevPointer) {
        setRevealedCount(next.pointer);
        onRevealProgress?.(next.pointer);
      }
    } catch {
      // Silent by design — reveal must never break the recording.
    } finally {
      revealInFlightRef.current = false;
    }
  };

  useEffect(() => {
    return () => stopRevealTimer();
  }, []);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const audioContextRef = useRef(null);
  const streamRef = useRef(null);
  const attemptAudioRef = useRef(null);

  const playAttemptAudio = () => {
    if (!lastAttemptAudioUrl) return;

    if (isPlayingAttempt) {
      if (attemptAudioRef.current) {
        attemptAudioRef.current.pause();
      }
      setIsPlayingAttempt(false);
    } else {
      if (!attemptAudioRef.current) {
        attemptAudioRef.current = new Audio(lastAttemptAudioUrl);
      } else {
        attemptAudioRef.current.src = lastAttemptAudioUrl;
      }
      
      attemptAudioRef.current.onended = () => {
        setIsPlayingAttempt(false);
      };
      
      attemptAudioRef.current.play().catch(err => {
        console.error("Failed to play user attempt audio:", err);
      });
      setIsPlayingAttempt(true);
    }
  };

  const cleanupAudio = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(e => console.error("Error closing audio context:", e));
      }
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (attemptAudioRef.current) {
      attemptAudioRef.current.pause();
      attemptAudioRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupAudio();
      if (lastAttemptAudioUrl) {
        URL.revokeObjectURL(lastAttemptAudioUrl);
      }
    };
  }, [lastAttemptAudioUrl]);

  const toggleRecording = async () => {
    if (isRecording) {
      // Stop recording — the reveal timer always stops first; the existing
      // onstop handler then runs the normal final scoring on the full audio.
      stopRevealTimer();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    } else {
      // Start recording
      setError(null);
      setResult(null);
      setRevealFailed(false);
      
      // Stop user attempt audio playback if active
      if (isPlayingAttempt && attemptAudioRef.current) {
        attemptAudioRef.current.pause();
        setIsPlayingAttempt(false);
      }
      
      cleanupAudio();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        // Detect browser supported MIME types
        const mimeTypes = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/ogg;codecs=opus',
          'audio/mp4',
          'audio/aac',
          'audio/wav'
        ];
        let selectedMimeType = '';
        for (const type of mimeTypes) {
          if (MediaRecorder.isTypeSupported(type)) {
            selectedMimeType = type;
            break;
          }
        }

        const options = selectedMimeType ? { mimeType: selectedMimeType } : {};
        console.log("Starting MediaRecorder with options:", options);
        const mediaRecorder = new MediaRecorder(stream, options);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          setIsGrading(true);
          const mimeTypeUsed = mediaRecorderRef.current?.mimeType || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeTypeUsed });
          
          // Generate a local object URL for the recorded audio so the user can listen back
          if (lastAttemptAudioUrl) {
            URL.revokeObjectURL(lastAttemptAudioUrl);
          }
          const audioUrl = URL.createObjectURL(audioBlob);
          setLastAttemptAudioUrl(audioUrl);
          
          const formData = new FormData();
          formData.append('targetText', targetText);
          if (surahNumber) formData.append('surahNumber', surahNumber);
          if (ayahNumber) formData.append('ayahNumber', ayahNumber);
          
          // Set appropriate file extension
          let extension = 'webm';
          if (mimeTypeUsed.includes('mp4')) extension = 'mp4';
          else if (mimeTypeUsed.includes('ogg')) extension = 'ogg';
          else if (mimeTypeUsed.includes('wav')) extension = 'wav';
          else if (mimeTypeUsed.includes('aac')) extension = 'aac';

          formData.append('audio', audioBlob, `recitation.${extension}`);

          try {
            const response = await fetch(`${API_BASE}/api/quran/practice`, {
              method: 'POST',
              body: formData,
            });
            const data = await response.json();
            console.log("[PracticeRecitation] Server response:", JSON.stringify(data));
            
            if (!response.ok) {
              if (data.aiEngineDown) {
                throw new Error("AI Engine is not running. Ask your developer to start it.");
              }
              throw new Error(data.error || "Failed to grade recitation");
            }
            
            // Ensure words array is never empty — fallback to target text split into words
            if (!data.words || data.words.length === 0) {
              console.warn("[PracticeRecitation] Server returned empty words array — generating fallback from targetText");
              const fallbackWords = targetText.split(/\s+/).filter(Boolean).map(word => ({
                word: word,
                matched: false,
                correct: false,
                issue: null,
                letter: null,
                note: 'Word comparison based on Whisper transcription'
              }));
              
              // If we have a transcript, try to match words
              if (data.transcript) {
                const transcriptWords = data.transcript.split(/\s+/).filter(Boolean);
                // Simple sequential matching
                let tIdx = 0;
                for (let fw of fallbackWords) {
                  if (tIdx < transcriptWords.length) {
                    // Very simple check: if the transcript word contains the same root letters
                    const targetClean = fw.word.replace(/[\u0610-\u061A\u064B-\u065F\u0670]/g, '');
                    const transClean = transcriptWords[tIdx].replace(/[\u0610-\u061A\u064B-\u065F\u0670]/g, '');
                    if (targetClean === transClean) {
                      fw.matched = true;
                      fw.correct = true;
                    }
                    tIdx++;
                  }
                }
              }
              
              data.words = fallbackWords;
              // Recalculate score from fallback
              const correctCount = data.words.filter(w => w.matched).length;
              data.score = data.words.length > 0 ? Math.round((correctCount / data.words.length) * 100) : 0;
            }
            
            setResult(data);

            // Recite & Reveal honesty: if every live chunk check failed,
            // say so gently — the final score above is still the real one.
            if (modeRef.current === 'reveal' && revealChecksRef.current > 0 && !revealWorkedRef.current) {
              setRevealFailed(true);
            }

            // Persist attempt + per-word mistakes to Supabase history
            // (fire-and-forget: never blocks or breaks the result screen)
            if (user?.id) {
              saveRecitationAttempt({
                userId: user.id,
                surahNumber,
                ayahNumber,
                score: data.score,
                words: data.words,
                peeked: peekedRef.current,
              });
            }
            peekedRef.current = false;

            // Award 10 XP & Save Mastered Ayah Progress if recitation score is 100%
            if (data.score === 100 || data.overall_pass) {
              const storageKey = user?.id ? `masteredAyahs_${user.id}` : 'masteredAyahs_guest';
              const existingMastered = JSON.parse(localStorage.getItem(storageKey) || '[]');
              const ayahKey = `${surahNumber}:${ayahNumber}`;
              if (!existingMastered.includes(ayahKey)) {
                existingMastered.push(ayahKey);
                localStorage.setItem(storageKey, JSON.stringify(existingMastered));
                window.dispatchEvent(new Event('quranProgressUpdated'));
              }

              if (user && profile) {
                const currentXp = profile.xp || 0;
                const newXp = currentXp + 10;
                updateUserProfile(user.id, { xp: newXp })
                  .then(() => {
                    if (user?.id) {
                      localStorage.setItem(`userXp_${user.id}`, newXp);
                    }
                    refreshProfile();
                  })
                  .catch(err => console.error("Failed to update XP for recitation:", err));
              }
              setXpAwarded(true);
            } else {
              setXpAwarded(false);
            }
          } catch (err) {
            console.error("Grading error:", err);
            setError(err.message);
          } finally {
            setIsGrading(false);
            stopRevealTimer();
            cleanupAudio();
          }
        };

        // Initialize AudioContext for visualizer
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          const audioContext = new AudioContextClass();
          audioContextRef.current = audioContext;
          const source = audioContext.createMediaStreamSource(stream);
          const analyser = audioContext.createAnalyser();
          analyser.fftSize = 64;
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          source.connect(analyser);

          const draw = () => {
            if (!canvasRef.current) return;
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            const width = canvas.width;
            const height = canvas.height;
            
            animationFrameRef.current = requestAnimationFrame(draw);
            analyser.getByteFrequencyData(dataArray);
            
            ctx.clearRect(0, 0, width, height);
            
            // Draw real-time audio visualization bars
            const barWidth = (width / bufferLength) * 1.5;
            let barHeight;
            let x = 0;
            
            for (let i = 0; i < bufferLength; i++) {
              barHeight = (dataArray[i] / 255) * height * 0.95;
              
              const gradient = ctx.createLinearGradient(0, height, 0, 0);
              gradient.addColorStop(0, 'rgba(245, 158, 11, 0.15)');
              gradient.addColorStop(1, 'rgba(245, 158, 11, 0.95)');
              
              ctx.fillStyle = gradient;
              ctx.fillRect(x, height - barHeight, barWidth - 3, barHeight);
              x += barWidth;
            }

            // Draw a subtle bottom line
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, height - 1);
            ctx.lineTo(width, height - 1);
            ctx.stroke();
          };

          // Delay slightly to ensure canvas is rendered
          setTimeout(() => {
            draw();
          }, 50);
        }

        // Recite & Reveal: fresh pointer + counters for this recording.
        if (modeRef.current === 'reveal') {
          resetReveal();
          revealChecksRef.current = 0;
          revealWorkedRef.current = false;
        }

        // Timeslice (1s) so audio chunks accumulate during recording —
        // the reveal checks build their prefix audio from these chunks.
        // The final graded blob is the same chunks joined, unchanged.
        mediaRecorder.start(1000);
        setIsRecording(true);
        setAttemptCount(prev => prev + 1);

        if (modeRef.current === 'reveal') {
          stopRevealTimer();
          revealTimerRef.current = setInterval(runRevealCheck, 4000);
        }
      } catch (err) {
        console.error("Mic access denied or error:", err);
        setError("Could not access microphone. Please check system permissions and connections.");
        cleanupAudio();
      }
    }
  };

  return (
    <div className="card-surface rounded-3xl p-4 mt-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="font-semibold text-palm-950 dark:text-white">Practice Recitation</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">Read the Ayah out loud to check your accuracy.</p>
        </div>
        <button 
          onClick={toggleRecording}
          disabled={isGrading}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
            isRecording 
              ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-[0_0_15px_rgba(243,24,96,0.4)] animate-pulse' 
              : 'bg-amber-500 hover:bg-amber-600 text-slate-900 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
          }`}
        >
          {isGrading ? <Loader2 className="animate-spin" size={20} /> : isRecording ? <Square size={20} fill="currentColor" /> : <Mic size={20} fill="currentColor" />}
        </button>
      </div>

      {/* Practice mode — segmented control: Normal / Hide & Recite / Recite & Reveal */}
      <div className="segmented mb-4" role="group" aria-label="Practice mode">
        <button
          onClick={() => switchMode('normal')}
          disabled={isRecording || isGrading}
          aria-pressed={mode === 'normal'}
          className={`flex-1 flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded-full text-xs font-bold transition-all disabled:opacity-50 ${mode === 'normal' ? 'segmented-btn-active' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <Eye size={14} />
          <span>Normal</span>
        </button>
        <button
          onClick={() => switchMode('hide')}
          disabled={isRecording || isGrading}
          aria-pressed={mode === 'hide'}
          className={`flex-1 flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded-full text-xs font-bold transition-all disabled:opacity-50 ${mode === 'hide' ? 'segmented-btn-active' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <EyeOff size={14} />
          <span>Hide &amp; Recite</span>
        </button>
        <button
          onClick={() => switchMode('reveal')}
          disabled={isRecording || isGrading}
          aria-pressed={mode === 'reveal'}
          className={`flex-1 flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded-full text-xs font-bold transition-all disabled:opacity-50 ${mode === 'reveal' ? 'segmented-btn-active-gold' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <Sparkles size={14} />
          <span>Recite &amp; Reveal</span>
        </button>
      </div>

      {/* Hide & Recite: peek at the hidden ayah (flags the saved attempt) */}
      {mode === 'hide' && (
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <button
            onClick={() => { peekedRef.current = true; onPeek?.(); }}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full text-xs font-semibold border bg-gold-400/15 text-gold-700 dark:text-gold-300 border-gold-500/40 hover:bg-gold-400/25 transition-all"
          >
            <Eye size={14} />
            <span>Peek</span>
          </button>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Ayah hidden — recite from memory!</span>
        </div>
      )}

      {/* Recite & Reveal: live progress while the words unlock */}
      {mode === 'reveal' && (
        <div className="mb-4">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              {isRecording ? '🎙️ Bolte jao — lafz khud khul rahe hain…' : 'Ayah chhupi hai — parhna shuru karo, sahi lafz khud khulte jayenge ✨'}
            </span>
            <span className="text-[11px] font-bold text-palm-700 dark:text-palm-300 whitespace-nowrap">
              {revealedCount} of {totalWords} words revealed
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-palm-900/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-palm-500 to-teal-500 transition-all duration-500"
              style={{ width: `${totalWords ? Math.round((revealedCount / totalWords) * 100) : 0}%` }}
            />
          </div>
        </div>
      )}

      {/* Real-time Visualizer */}
      {isRecording && (
        <div className="bg-cream-100 dark:bg-[#0A0D14] rounded-2xl p-3 mb-4 border border-palm-900/10 dark:border-white/5 flex flex-col items-center justify-center gap-2">
          <canvas 
            ref={canvasRef} 
            width={300} 
            height={60} 
            className="w-full max-w-md h-[60px]"
          />
          <span className="text-[10px] text-amber-500 font-mono tracking-wider animate-pulse">
            🎤 RECORDING ACTIVE... SPEAK NOW
          </span>
        </div>
      )}

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 mt-4 flex items-center gap-3">
          <AlertCircle className="text-rose-400" />
          <p className="text-sm text-rose-600 dark:text-rose-300 font-medium">{error}</p>
        </div>
      )}

      {result && (
        <div className="bg-cream-50 dark:bg-[#0A0D14] rounded-2xl p-5 mt-4 border border-palm-900/10 dark:border-white/5 space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
          
          {/* Header & Score */}
          <div className="flex items-start justify-between border-b border-palm-900/10 dark:border-white/5 pb-4">
            <div className="space-y-3">
              <div>
                <h5 className="text-palm-950 dark:text-white font-medium flex items-center gap-2 mb-1">
                  {(result.overall_pass || result.score === 100) ? '✨ Perfect Recitation!' : '⚠️ Try Again!'} 
                  <span className="text-xs text-slate-500 font-normal">(Attempt #{attemptCount})</span>
                </h5>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {(result.overall_pass || result.score === 100)
                    ? "SubhanAllah! Your pronunciation is 100% accurate!" 
                    : "Some words were pronounced incorrectly. Focus on the highlighted words and try again for 100% accuracy to earn +10 XP!"}
                </p>
              </div>

              {/* XP Award Pill */}
              {(result.overall_pass || result.score === 100) ? (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/40 text-amber-400 text-xs font-black shadow-[0_0_15px_rgba(245,158,11,0.3)] animate-bounce">
                  <Star size={14} className="fill-amber-400" />
                  <span>⭐ +10 XP Earned!</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-white/5 border border-palm-900/10 dark:border-white/10 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                  <Sparkles size={12} className="text-amber-400" />
                  <span>⭐ Achieve 100% accuracy to earn +10 XP</span>
                </div>
              )}
              
              {/* Play Last Attempt Button */}
              {lastAttemptAudioUrl && (
                <button
                  onClick={playAttemptAudio}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
                    isPlayingAttempt 
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/30 hover:bg-rose-500/30' 
                      : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/25'
                  }`}
                >
                  {isPlayingAttempt ? <Pause size={12} fill="currentColor" /> : <Volume2 size={12} />}
                  <span>{isPlayingAttempt ? "Stop Playing Your Recitation" : "Listen to Your Last Attempt"}</span>
                </button>
              )}
            </div>
            <div className="flex flex-col items-end">
              <span className="text-xs text-slate-500 mb-1">Accuracy Score</span>
              <span className={`text-2xl font-bold ${(result.overall_pass || result.score === 100) ? 'text-emerald-400' : 'text-amber-500'}`}>
                {result.score}%
              </span>
            </div>
          </div>

          {/* Word Matching Visualization */}
          {result.words && result.words.length > 0 && (
            <div className="bg-white dark:bg-white/[0.02] border border-palm-900/5 dark:border-transparent p-4 rounded-2xl">
              <div className="flex flex-wrap gap-2 text-2xl font-nastaliq justify-end leading-loose" dir="rtl">
                {result.words.map((w, i) => {
                  const isCorrect = w.matched !== undefined ? w.matched : w.correct;
                  return (
                    <span key={i} className={isCorrect ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]' : 'text-rose-400 border-b-2 border-rose-500/50 px-1'}>
                      {w.word}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pronunciation error details */}
          {result.words && result.words.length > 0 && result.words.some(w => w.correct === false) && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-4 space-y-2 text-left" dir="ltr">
              <h6 className="text-rose-600 dark:text-rose-300 font-semibold text-xs uppercase tracking-wider">Pronunciation feedback:</h6>
              {result.words.filter(w => w.correct === false).map((w, idx) => (
                <div key={idx} className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <span className="text-rose-400">⚠️</span>
                  <div>
                    <span className="font-bold text-palm-950 dark:text-white font-nastaliq text-sm ml-1" dir="rtl">"{w.word}"</span>: 
                    <span className="text-slate-500 dark:text-slate-400"> {w.note || 'Incorrect pronunciation'}</span>
                    {w.letter && <span className="text-amber-400 ml-1">({w.issue} on letter "{w.letter}")</span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tips Section */}
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-4 text-left">
            <h6 className="text-indigo-600 dark:text-indigo-300 font-medium text-sm flex items-center gap-2 mb-3">
              💡 Tips:
            </h6>
            <ul className="text-sm text-slate-600 dark:text-slate-300 space-y-2 list-disc pl-5">
              <li>Listen to the reference pronunciation</li>
              <li>Speak clearly into the microphone</li>
              <li>Match the rhythm and tone</li>
              <li>Practice makes perfect!</li>
            </ul>
          </div>

          {/* Recite & Reveal: honest note when the live reveal never got through */}
          {revealFailed && (
            <div className="bg-gold-400/10 border border-gold-500/30 rounded-lg p-3 text-center">
              <p className="text-xs font-semibold text-gold-700 dark:text-gold-300">
                🌙 Live reveal is dafa kaam nahi kar saka, lekin score tayyar hai
              </p>
            </div>
          )}

          {/* Demo Footnote */}
          <div className="pt-2 border-t border-palm-900/10 dark:border-white/5 flex justify-center">
            <span className="text-[10px] text-slate-400 dark:text-slate-600 font-mono tracking-wider">
              Analyzed using obadx/quran-muaalem (CTC Phoneme Alignment)
            </span>
          </div>

        </div>
      )}
    </div>
  );
}
