import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RefreshCw, Star, Sparkles, CheckCircle2, Award, Zap, ArrowLeft } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { updateUserProfile } from '../../services/profile';

function MatchingGame({ vocabList, onBackToExplorer }) {
  const { user, profile, refreshProfile } = useAuth();
  const [cards, setCards] = useState([]);
  const [flippedCards, setFlippedCards] = useState([]);
  const [matchedPairs, setMatchedPairs] = useState([]);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [bestScore, setBestScore] = useState(0);
  const [stars, setStars] = useState(3);

  const timerRef = useRef(null);

  // Initialize Game Board
  const startNewGame = () => {
    // Select 6 random vocab items
    const shuffledVocab = [...vocabList].sort(() => 0.5 - Math.random()).slice(0, 6);

    // Create 12 card elements (6 Arabic, 6 English)
    const cardPool = [];
    shuffledVocab.forEach((item) => {
      cardPool.push({
        id: `${item.id}-arabic`,
        pairId: item.id,
        type: 'arabic',
        content: item.arabic,
        subContent: item.transliteration,
        icon: item.icon,
        color: item.color
      });
      cardPool.push({
        id: `${item.id}-english`,
        pairId: item.id,
        type: 'english',
        content: item.englishMeaning,
        subContent: item.urduMeaning,
        icon: item.icon,
        color: item.color
      });
    });

    // Shuffle cards
    setCards(cardPool.sort(() => 0.5 - Math.random()));
    setFlippedCards([]);
    setMatchedPairs([]);
    setMoves(0);
    setScore(0);
    setStreak(0);
    setTimer(0);
    setIsGameOver(false);

    // Reset timer
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer((t) => t + 1);
    }, 1000);
  };

  useEffect(() => {
    const storedBest = localStorage.getItem('vocabBestScore');
    if (storedBest) setBestScore(Number(storedBest));
    startNewGame();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [vocabList]);

  // Handle Card Selection
  const handleCardClick = (cardIndex) => {
    if (
      flippedCards.length === 2 ||
      flippedCards.includes(cardIndex) ||
      matchedPairs.includes(cards[cardIndex].pairId) ||
      isGameOver
    ) {
      return;
    }

    const newFlipped = [...flippedCards, cardIndex];
    setFlippedCards(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      const firstCard = cards[newFlipped[0]];
      const secondCard = cards[newFlipped[1]];

      if (firstCard.pairId === secondCard.pairId) {
        // MATCH SUCCESS!
        const newMatched = [...matchedPairs, firstCard.pairId];
        setMatchedPairs(newMatched);
        setFlippedCards([]);
        
        const newStreak = streak + 1;
        setStreak(newStreak);
        const addedPoints = 100 + newStreak * 25;
        const newScore = score + addedPoints;
        setScore(newScore);

        // Speak word
        if ('speechSynthesis' in window) {
          const vocabObj = vocabList.find(v => v.id === firstCard.pairId);
          if (vocabObj) {
            window.speechSynthesis.cancel();
            const utt = new SpeechSynthesisUtterance(vocabObj.arabic);
            utt.lang = 'ar-SA';
            window.speechSynthesis.speak(utt);
          }
        }

        // Check Victory
        if (newMatched.length === 6) {
          clearInterval(timerRef.current);
          setIsGameOver(true);

          // Calculate Star Rating
          let earnedStars = 3;
          if (moves > 10) earnedStars = 2;
          if (moves > 16) earnedStars = 1;
          setStars(earnedStars);

          // Check Best Score
          if (newScore > bestScore) {
            setBestScore(newScore);
            localStorage.setItem('vocabBestScore', newScore.toString());
          }

          // Save Puzzle Log Record
          const puzzleRecords = JSON.parse(localStorage.getItem('puzzleRecords') || '[]');
          const newPuzzleRecord = {
            id: Date.now().toString(),
            title: 'Word Magic Matching Game',
            score: newScore,
            moves: moves + 1,
            stars: earnedStars,
            timeTaken: formatTimer(timer),
            timeTakenSecs: timer,
            date: new Date().toISOString()
          };
          localStorage.setItem('puzzleRecords', JSON.stringify([newPuzzleRecord, ...puzzleRecords]));

          // Award +XP for winning the puzzle game
          if (user) {
            const currentLocalXp = Number(localStorage.getItem(`userXp_${user.id}`) || 0);
            const baseDbXp = profile?.xp || 0;
            const currentXp = Math.max(baseDbXp, currentLocalXp);
            const earnedXp = 100 + (earnedStars * 20);
            const newTotalXp = currentXp + earnedXp;

            localStorage.setItem(`userXp_${user.id}`, newTotalXp.toString());
            updateUserProfile(user.id, { xp: newTotalXp })
              .then(() => {
                if (refreshProfile) refreshProfile();
              })
              .catch(err => console.error("Failed to update puzzle XP", err));
          }

          // Trigger Confetti Party!
          confetti({
            particleCount: 120,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#f59e0b', '#10b981', '#6366f1', '#ec4899']
          });
        }

      } else {
        // MISMATCH
        setStreak(0);
        setTimeout(() => {
          setFlippedCards([]);
        }, 900);
      }
    }
  };

  const formatTimer = (secs) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col items-center">
      
      {/* Top Header Controls Bar */}
      <div className="w-full bg-[#131722]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-4 mb-8 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        
        <button
          onClick={onBackToExplorer}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white font-bold text-xs transition-colors border border-white/10"
        >
          <ArrowLeft size={16} /> Explorer Mode
        </button>

        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Score</p>
            <p className="text-xl font-black text-amber-400">{score}</p>
          </div>

          <div className="text-center">
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Moves</p>
            <p className="text-xl font-black text-white">{moves}</p>
          </div>

          <div className="text-center">
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Time</p>
            <p className="text-xl font-mono font-bold text-emerald-400">{formatTimer(timer)}</p>
          </div>

          {streak > 1 && (
            <div className="hidden sm:flex items-center gap-1 bg-amber-500/20 border border-amber-500/40 text-amber-400 px-3 py-1 rounded-full text-xs font-bold animate-bounce">
              <Zap size={14} /> {streak}x Streak!
            </div>
          )}
        </div>

        <button
          onClick={startNewGame}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-xs transition-all shadow-[0_0_15px_rgba(245,158,11,0.3)] hover:scale-105"
        >
          <RefreshCw size={14} /> Restart
        </button>
      </div>

      {/* Grid of Cards */}
      <div className="w-full grid grid-cols-3 sm:grid-cols-4 gap-4">
        {cards.map((card, index) => {
          const isFlipped = flippedCards.includes(index) || matchedPairs.includes(card.pairId);
          const isMatched = matchedPairs.includes(card.pairId);

          return (
            <div
              key={card.id}
              onClick={() => handleCardClick(index)}
              className="h-32 sm:h-36 cursor-pointer [perspective:800px]"
            >
              <div
                className={`relative w-full h-full duration-500 [transform-style:preserve-3d] transition-all rounded-2xl ${
                  isFlipped ? '[transform:rotateY(180deg)]' : 'hover:scale-105'
                }`}
              >
                {/* CARD BACK (UNFLIPPED SIDE) */}
                <div className="absolute inset-0 w-full h-full rounded-2xl bg-gradient-to-br from-[#1e2436] to-[#111420] border border-white/10 shadow-lg flex flex-col items-center justify-center [backface-visibility:hidden] group">
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 font-bold text-lg">
                    ✨
                  </div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-2">
                    Noor Magic
                  </span>
                </div>

                {/* CARD FRONT (FLIPPED SIDE) */}
                <div
                  className={`absolute inset-0 w-full h-full rounded-2xl p-3 shadow-xl flex flex-col items-center justify-center text-center [transform:rotateY(180deg)] [backface-visibility:hidden] border transition-all ${
                    isMatched
                      ? 'bg-emerald-950/70 border-emerald-400/60 shadow-[0_0_20px_rgba(52,211,153,0.3)]'
                      : 'bg-[#1c2234] border-amber-400/40'
                  }`}
                >
                  <span className="text-2xl mb-1 filter drop-shadow">{card.icon}</span>

                  {card.type === 'arabic' ? (
                    <>
                      <h4 className="text-xl sm:text-2xl font-black text-amber-300 font-urdu leading-tight">
                        {card.content}
                      </h4>
                      <p className="text-[10px] text-slate-300 uppercase font-semibold">
                        {card.subContent}
                      </p>
                    </>
                  ) : (
                    <>
                      <h4 className="text-sm sm:text-base font-bold text-white leading-tight">
                        {card.content}
                      </h4>
                      <p className="text-[11px] text-amber-400 font-urdu font-bold mt-0.5">
                        {card.subContent}
                      </p>
                    </>
                  )}

                  {isMatched && (
                    <div className="absolute top-1 right-1 text-emerald-400">
                      <CheckCircle2 size={14} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Victory Celebration Modal */}
      {isGameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-[#131722] border border-amber-400/40 rounded-3xl p-8 max-w-md w-full text-center shadow-[0_0_50px_rgba(245,158,11,0.2)] animate-in zoom-in-95 duration-300">
            
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-4 text-slate-900 shadow-[0_0_25px_rgba(245,158,11,0.5)]">
              <Trophy size={40} />
            </div>

            <h3 className="text-3xl font-black text-white mb-1">MashaAllah!</h3>
            <p className="text-amber-400 font-bold text-sm mb-6">You Matched All Quranic Words!</p>

            {/* Stars */}
            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3].map((starNum) => (
                <Star
                  key={starNum}
                  size={36}
                  className={`transition-all duration-500 ${
                    starNum <= stars
                      ? 'text-amber-400 fill-amber-400 scale-110 drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 mb-6 flex justify-around">
              <div>
                <p className="text-xs text-slate-400 font-bold uppercase">Final Score</p>
                <p className="text-2xl font-black text-amber-300">{score}</p>
              </div>
              <div className="border-r border-white/10" />
              <div>
                <p className="text-xs text-slate-400 font-bold uppercase">Time Taken</p>
                <p className="text-2xl font-black text-emerald-400">{formatTimer(timer)}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={startNewGame}
                className="flex-1 py-3.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 font-black text-sm hover:scale-105 transition-transform shadow-lg"
              >
                Play Again 🔄
              </button>
              <button
                onClick={onBackToExplorer}
                className="flex-1 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-sm transition-colors border border-white/10"
              >
                Flashcards 🎴
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default MatchingGame;
