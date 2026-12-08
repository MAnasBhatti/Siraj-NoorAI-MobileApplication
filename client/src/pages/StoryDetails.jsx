import { useState, useEffect, useRef } from "react";
import API_BASE from '../services/api';
import { useParams, useNavigate } from "react-router-dom";
import AIChat from "../components/AI/AIChat";
import ProgressBar from "../components/ProgressBar";
import AudioPlayer from "../components/AudioPlayer";
import EnglishAudioPlayer from "../components/EnglishAudioPlayer";
import { Volume2, VolumeX, Bot, ClipboardList, Bookmark, ArrowLeft, Loader2, Sparkles, Trophy, Play, Film, X } from "lucide-react";
import useAuth from '../hooks/useAuth';
import { updateUserProfile } from '../services/profile';
import { markStoryAsRead } from '../services/progress';
import confetti from 'canvas-confetti';
import { getStoryTimingUrl } from '../services/speech';
import { getStoryVideoUrl } from '../utils/storyVideos';

function StoryDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAIChat, setShowAIChat] = useState(false);
  const [showAudio, setShowAudio] = useState(false);
  const [hasRead, setHasRead] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [achievementUnlocked, setAchievementUnlocked] = useState(null);
  const [quizAttempts, setQuizAttempts] = useState(0);
  const [timingData, setTimingData] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [language, setLanguage] = useState('ur');
  const [englishSegments, setEnglishSegments] = useState([]);
  const [activeEnglishCharIndex, setActiveEnglishCharIndex] = useState(-1);
  const [isPlayingEnglish, setIsPlayingEnglish] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  console.log("NoorKidsApp Audio Controller Loaded (v2.1) - Language:", language, "ShowAudio:", showAudio);

  const activeWordRef = useRef(null);
  const lastScrolledIndex = useRef(-1);
  const currentTimeRef = useRef(0);
  const [, forceUpdate] = useState(0);

  const videoUrl = getStoryVideoUrl(story);

  const handleTimeUpdate = (time) => {
    currentTimeRef.current = time;
    forceUpdate(n => n + 1);
  };

  const activeIndex = timingData ? timingData.findIndex((item, index) => {
    const nextItem = timingData[index + 1];
    const ct = currentTimeRef.current;
    return ct >= item.start && (nextItem ? ct < nextItem.start : ct <= item.end + 2);
  }) : -1;

  useEffect(() => {
    if (showAudio && activeIndex !== -1 && activeIndex !== lastScrolledIndex.current && activeWordRef.current) {
      activeWordRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      lastScrolledIndex.current = activeIndex;
    }
  }, [activeIndex, showAudio]);

  useEffect(() => {
    if (id) {
      const bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
      setIsBookmarked(bookmarks.includes(id));
      
      const completed = JSON.parse(localStorage.getItem('completedStories') || '[]');
      setHasRead(completed.includes(id));
      
      const records = JSON.parse(localStorage.getItem('quizRecords') || '[]');
      const attempts = records.filter(r => r.storyId === id).length;
      setQuizAttempts(attempts);
    }
  }, [id]);

  const toggleBookmark = () => {
    const bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
    let newBookmarks;
    if (bookmarks.includes(id)) {
      newBookmarks = bookmarks.filter(b => b !== id);
      setIsBookmarked(false);
    } else {
      newBookmarks = [...bookmarks, id];
      setIsBookmarked(true);
    }
    localStorage.setItem('bookmarks', JSON.stringify(newBookmarks));
  };

  const handleListenToggle = () => {
    setShowAudio(!showAudio);
  };

  useEffect(() => {
    if (story && story.englishContent) {
      const text = story.englishContent;
      const regex = /(\s+)/;
      const parts = text.split(regex);
      let currentOffset = 0;
      const segments = parts.map((part) => {
        const start = currentOffset;
        const end = currentOffset + part.length;
        currentOffset = end;
        const isWord = !/^\s+$/.test(part) && part.length > 0;
        return { text: part, start, end, isWord };
      });
      setEnglishSegments(segments);
    }
  }, [story]);

  const handleMarkAsRead = async () => {
    if (hasRead || updating || !user || !profile) {
      setHasRead(true);
      return;
    }
    setUpdating(true);
    
    try {
      if (user) {
        localStorage.removeItem(`lastOpenedStory_${user.id}`);
      }
      
      const completed = JSON.parse(localStorage.getItem('completedStories') || '[]');
      if (!completed.includes(id)) {
        localStorage.setItem('completedStories', JSON.stringify([...completed, id]));
      }
      
      const currentRead = profile.storiesRead || 0;
      const newReadCount = currentRead + 1;

      const currentLocalXp = Number(localStorage.getItem(`userXp_${user.id}`) || 0);
      const baseDbXp = profile?.xp || 0;
      const currentXp = Math.max(baseDbXp, currentLocalXp);
      const newTotalXp = currentXp + 50;

      localStorage.setItem(`userXp_${user.id}`, newTotalXp.toString());
      
      await updateUserProfile(user.id, {
        storiesRead: newReadCount,
        xp: newTotalXp
      });

      try {
        await markStoryAsRead(user.id, id);
      } catch (err) {
        console.error("Failed to sync reading progress", err);
      }

      if (refreshProfile) refreshProfile();

      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'],
        zIndex: 9999
      });

      let unlocked = null;
      if (newReadCount === 1) unlocked = "First Story";
      else if (newReadCount === 5) unlocked = "Book Lover";
      else if (newReadCount === 10) unlocked = "Super Reader";
      
      if (unlocked) {
         setAchievementUnlocked(unlocked);
         setTimeout(() => setAchievementUnlocked(null), 5000);
      }

      setHasRead(true);
    } catch (err) {
      console.error("Error updating progress:", err);
      const completed = JSON.parse(localStorage.getItem('completedStories') || '[]');
      if (!completed.includes(id)) {
        localStorage.setItem('completedStories', JSON.stringify([...completed, id]));
      }
      setHasRead(true); 
    } finally {
      setUpdating(false);
    }
  };

  useEffect(() => {
    fetch(`${API_BASE}/api/stories/${id}`)
      .then(res => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then(data => {
        setStory(data);
        setLoading(false);
        
        if (user && data) {
           localStorage.setItem(`lastOpenedStory_${user.id}`, JSON.stringify({
             id: data.id,
             title: data.title
           }));
        }
      })
      .catch(err => {
        console.error(err);
        navigate("/stories");
      });

    fetch(getStoryTimingUrl(id))
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          setTimingData(data);
        }
      })
      .catch(err => console.error("Failed to fetch timing data", err));
  }, [id, navigate, user]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh]">
        <Loader2 size={64} className="text-amber-400 animate-spin mb-6" />
        <h2 className="text-2xl font-bold text-amber-300">Loading your story...</h2>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-white">
        <h1 className="text-4xl font-bold mb-4">Story not found</h1>
        <button onClick={() => navigate('/stories')} className="bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 px-8 py-3 rounded-full font-bold flex items-center gap-2 hover:scale-105 transition-transform">
          <ArrowLeft size={20} /> Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 text-white flex flex-col lg:flex-row gap-8 items-start pb-32 lg:pb-12">
      
      {/* MAIN CONTENT AREA */}
      <main className="flex-1 w-full min-w-0">
        
        {/* HERO SECTION WITH AMBIENT VIDEO BACKDROP (RED BOX FROM SCREENSHOT) */}
        <div 
          onClick={() => videoUrl && setIsVideoModalOpen(true)}
          className={`bg-[#1e2332] rounded-[2.5rem] p-8 md:py-10 md:px-12 relative flex flex-col items-center justify-center min-h-[320px] shadow-2xl border border-white/5 mb-8 overflow-hidden group ${
            videoUrl ? 'cursor-pointer hover:border-amber-400/40 transition-all duration-300' : ''
          }`}
        >
          {/* Low Opacity Looping Video Backdrop if video exists */}
          {videoUrl ? (
            <>
              <video 
                src={videoUrl}
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover opacity-35 filter brightness-90 contrast-105 pointer-events-none group-hover:scale-105 group-hover:opacity-50 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161a26] via-[#161a26]/75 to-[#161a26]/40 pointer-events-none" />
            </>
          ) : (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-400/10 rounded-full blur-[100px] pointer-events-none" />
          )}

          {/* Back Button */}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              navigate('/stories');
            }}
            className="absolute top-6 left-6 md:top-8 md:left-8 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/20 transition-colors z-20"
          >
            <ArrowLeft size={20} />
          </button>

          {/* Watch Video Badge */}
          {videoUrl && (
            <div className="absolute top-6 right-6 md:top-8 md:right-8 z-20 flex items-center gap-2 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-xs px-4 py-2 rounded-full shadow-[0_0_25px_rgba(245,158,11,0.6)] group-hover:scale-105 transition-transform">
              <Play size={14} className="fill-slate-950" />
              <span>Watch Animated Story</span>
            </div>
          )}

          {/* Content overlay */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-5xl mb-6 shadow-2xl group-hover:scale-110 transition-transform">
              🕌
            </div>

            <div className="inline-flex items-center gap-2 bg-[#131722]/80 backdrop-blur-md border border-white/10 px-4 py-1.5 rounded-full text-amber-400 font-bold text-[10px] uppercase tracking-[0.2em] mb-4 shadow-md">
              <Sparkles size={12} /> {story.category}
            </div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-2 tracking-tight text-center drop-shadow-lg">
              {language === 'en' ? (story.englishTitle || story.title) : (story.urduTitle || story.title)}
            </h1>
            
            <h2 className="text-2xl md:text-3xl font-urdu text-amber-400 mb-6 tracking-wide text-center drop-shadow-lg" dir={language === 'ur' ? 'rtl' : 'ltr'}>
              {language === 'en' ? (story.urduTitle || '') : (story.englishTitle || '')}
            </h2>

            <div className="flex flex-wrap justify-center gap-3 items-center">
              <div className="w-10 h-10 rounded-full bg-[#2a3041]/80 backdrop-blur-md border border-white/10 flex items-center justify-center text-xs text-slate-300 font-bold uppercase">
                {story.difficulty?.charAt(0) || "E"}
              </div>
              <div className="bg-[#2a3041]/80 backdrop-blur-md border border-white/10 px-6 py-2.5 rounded-full text-sm font-bold text-slate-200 tracking-wide">
                {story.wordCount || "1000"} Words
              </div>
            </div>
          </div>
        </div>

        {/* COMPUTE TITLE SKIP LOGIC */}
        {(() => {
          let bodyStartIndex = 0;
          let titleSkipTime = 0;
          if (timingData && timingData.length > 0) {
            for (let i = 0; i < Math.min(30, timingData.length); i++) {
              if (timingData[i].word.includes("پیارے")) {
                bodyStartIndex = i;
                titleSkipTime = timingData[i].start + 0.05;
                break;
              }
            }
          }
          
          return (
            <>
              {/* STORY TEXT (READ STORY THING) */}
              <div className="bg-[#1e2332] rounded-[3rem] p-8 md:p-14 lg:p-20 border border-white/5 shadow-xl relative">
                
                {/* Language Toggle */}
                {story.englishContent && (
                  <div className="absolute top-8 right-8 flex items-center bg-[#131722] rounded-full p-1 border border-white/10">
                    <button
                      onClick={() => setLanguage('ur')}
                      className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${
                        language === 'ur' ? 'bg-amber-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      اردو
                    </button>
                    <button
                      onClick={() => setLanguage('en')}
                      className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${
                        language === 'en' ? 'bg-amber-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ENG
                    </button>
                  </div>
                )}

                <h2 className="text-xl md:text-2xl font-bold text-amber-400 mb-10 pb-6 border-b border-white/5 tracking-wide">
                  📖 Let's Read
                </h2>
                
                {language === 'en' && story.englishContent ? (
                  <div className="text-justify font-sans text-slate-200">
                    <div className="text-[2rem] md:text-[2.5rem] leading-[3.5rem] font-bold text-amber-300 text-center mb-10 pb-6 border-b border-white/10">
                      {story.englishTitle}
                    </div>
                    <div className="leading-[2.5rem] md:leading-[3.5rem] text-[1.25rem] md:text-[1.5rem] whitespace-pre-wrap">
                      {englishSegments.length > 0 ? (
                        englishSegments.map((seg, idx) => {
                          const isHighlighted = seg.isWord && 
                            activeEnglishCharIndex >= seg.start && 
                            activeEnglishCharIndex < seg.end && 
                            isPlayingEnglish;
                          return (
                            <span
                              key={idx}
                              className={`transition-colors duration-150 rounded ${
                                isHighlighted ? 'text-white bg-amber-500/40 shadow-[0_0_10px_rgba(251,191,36,0.3)]' : ''
                              }`}
                            >
                              {seg.text}
                            </span>
                          );
                        })
                      ) : (
                        story.englishContent
                      )}
                    </div>
                  </div>
                ) : (
                  <div dir="rtl" className="text-right font-nastaliq text-[1.8rem] md:text-[2.4rem] leading-[3.5rem] md:leading-[4.8rem] text-slate-100">
                    {(() => {
                      if (timingData && timingData.length > 0) {
                        return (
                          <div>
                            {timingData.slice(bodyStartIndex).map((item, index) => {
                              const isHighlighted = (bodyStartIndex + index) === activeIndex && showAudio;
                              return (
                                <span
                                  key={index}
                                  ref={isHighlighted ? activeWordRef : null}
                                  className={`transition-all duration-200 inline-block px-1 rounded ${
                                    isHighlighted ? "bg-amber-400 text-slate-900 font-bold scale-110 shadow-[0_0_15px_rgba(251,191,36,0.8)]" : ""
                                  }`}
                                >
                                  {item.word}{" "}
                                </span>
                              );
                            })}
                          </div>
                        );
                      } else {
                        return <div className="leading-[3.5rem] md:leading-[4.5rem] text-[1.5rem] md:text-[2rem] whitespace-pre-wrap">{story.content}</div>;
                      }
                    })()}
                  </div>
                )}
              </div>

              {/* MORAL LESSON */}
              {(story.moralLesson || story.englishMoralLesson) && (
                <div className="mt-16 bg-gradient-to-br from-emerald-900/40 to-emerald-800/20 border border-emerald-500/30 rounded-3xl p-8 md:p-10 shadow-lg relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl"></div>
                  
                  <div className="flex items-center gap-4 mb-6 relative z-10">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-2xl shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                      💡
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold text-emerald-400 tracking-wide uppercase text-shadow-sm">
                      Moral Lesson
                    </h3>
                  </div>
                  
                  {language === 'en' && story.englishMoralLesson ? (
                    <p className="text-slate-300 leading-relaxed font-sans text-left relative z-10 text-[1.1rem]">
                      {story.englishMoralLesson}
                    </p>
                  ) : (
                    <p 
                      dir="rtl" 
                      className="text-right font-nastaliq text-[1.8rem] md:text-[2.2rem] leading-[3rem] md:leading-[4rem] text-emerald-100 relative z-10"
                    >
                      {story.moralLesson}
                    </p>
                  )}
                </div>
              )}

              {/* FIXED BOTTOM AUDIO PLAYER - Urdu */}
              {showAudio && language === 'ur' && (
                <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 md:pb-6 pointer-events-none flex justify-center">
                  <div className="w-full max-w-[600px] pointer-events-auto">
                    <AudioPlayer storyId={story.id} onTimeUpdate={handleTimeUpdate} compact={true} startTime={0} />
                  </div>
                </div>
              )}

              {/* FIXED BOTTOM AUDIO PLAYER - English */}
              {showAudio && language === 'en' && (
                <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 md:pb-6 pointer-events-none flex justify-center">
                  <div className="w-full max-w-[600px] pointer-events-auto">
                    <EnglishAudioPlayer
                      text={story.englishContent}
                      onCharIndexChange={(idx) => setActiveEnglishCharIndex(idx)}
                      onIsPlayingChange={(playing) => setIsPlayingEnglish(playing)}
                    />
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </main>

      {/* RIGHT SIDEBAR (INTERACTIVE TOOLS) */}
      <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-6 lg:sticky lg:top-28 z-10">
        
        <div className="bg-[#1e2332] rounded-[2rem] p-6 shadow-xl border border-white/5">
          <h3 className="text-slate-400 font-bold tracking-[0.2em] text-xs uppercase mb-6 text-center">
            Interactive Tools
          </h3>
          
          <div className="flex flex-col gap-4">
            
            {/* Watch Animated Video Sidebar Button */}
            {videoUrl && (
              <button 
                onClick={() => setIsVideoModalOpen(true)}
                className="w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 font-bold bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.4)] hover:scale-[1.02]"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-slate-950/20 text-slate-950">
                  <Film size={22} />
                </div>
                <span className="text-sm md:text-base font-black">Watch Video</span>
              </button>
            )}

            <button 
              onClick={handleListenToggle}
              className="w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 font-bold border border-transparent hover:border-white/5 hover:bg-[#343b4e] bg-[#2a3041] text-slate-200"
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-white/5 text-slate-300">
                {showAudio ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </div>
              <span className="text-sm md:text-base">{showAudio ? 'Close Audio' : 'Listen'}</span>
            </button>

            <button 
              onClick={() => setShowAIChat(true)}
              className="w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 font-bold border border-transparent hover:border-white/5 hover:bg-[#343b4e] bg-[#2a3041] text-slate-200"
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-[#294276] text-[#6090f0]">
                <Bot size={20} />
              </div>
              <span className="text-sm md:text-base">Ask AI</span>
            </button>

            <button 
              onClick={() => {
                if (hasRead) navigate(`/quiz/${id}`);
              }}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 font-bold border border-transparent ${
                hasRead 
                  ? 'hover:border-white/5 hover:bg-[#343b4e] bg-[#2a3041] text-slate-200 cursor-pointer' 
                  : 'bg-[#212636] text-slate-500 cursor-not-allowed'
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${hasRead ? 'bg-[#4c2f6d] text-[#b17cee]' : 'bg-white/5 text-slate-600'}`}>
                <ClipboardList size={20} />
              </div>
              <span className="text-sm md:text-base flex-1 text-left">
                {quizAttempts > 0 ? `Try Again (${quizAttempts + 1}${(quizAttempts + 1) % 100 > 10 && (quizAttempts + 1) % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][((quizAttempts + 1) % 10) < 4 ? ((quizAttempts + 1) % 10) : 0]} Try)` : 'Take Quiz'}
              </span>
              {!hasRead && <span className="text-[10px] uppercase tracking-wider text-rose-400 bg-rose-400/10 px-2 py-1 rounded border border-rose-400/20">Locked</span>}
            </button>

            <button 
              onClick={toggleBookmark}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 font-bold border ${
                isBookmarked 
                  ? 'border-[#deaa48]/30 bg-[#5c4a2a]/40 text-[#deaa48]' 
                  : 'border-transparent hover:border-white/5 hover:bg-[#343b4e] bg-[#2a3041] text-slate-200'
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${isBookmarked ? 'bg-[#deaa48] text-amber-900' : 'bg-[#5c4a2a] text-[#deaa48]'}`}>
                <Bookmark fill={isBookmarked ? "currentColor" : "none"} size={20} />
              </div>
              <span className="text-sm md:text-base">{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            </button>
            
          </div>
        </div>

        {/* PROGRESS TRACKER */}
        <div className="bg-[#1e2332] rounded-[2rem] p-6 shadow-xl border border-white/5">
          <h3 className="text-slate-400 font-bold tracking-[0.2em] text-xs uppercase mb-4 text-center">
            Reading Progress
          </h3>
          <ProgressBar hasRead={hasRead} onMarkAsRead={handleMarkAsRead} updating={updating} />
        </div>
      </aside>

      {/* ASK NOOR AI CHAT MODAL */}
      {showAIChat && (
        <AIChat storyId={story.id} storyTitle={story.title} onClose={() => setShowAIChat(false)} />
      )}

      {/* FULLSCREEN CINEMA VIDEO MODAL */}
      {isVideoModalOpen && videoUrl && (
        <div className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 md:p-10">
          <div className="relative w-full max-w-5xl bg-[#0f1422] rounded-3xl border border-white/15 overflow-hidden shadow-2xl flex flex-col">
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#141a2e] border-b border-white/10">
              <div className="flex items-center gap-3">
                <Film className="text-amber-400" size={22} />
                <h3 className="font-bold text-lg text-white">
                  {story.englishTitle || story.title} — Animated Story
                </h3>
              </div>
              <button 
                onClick={() => setIsVideoModalOpen(false)}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video 
                src={videoUrl} 
                controls 
                autoPlay 
                className="w-full h-full object-contain"
              />
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default StoryDetails;