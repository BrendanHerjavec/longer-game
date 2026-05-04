'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import pairs from '@/data/pairs.json';

const SIDE_A = 'A';
const SIDE_B = 'B';

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function vibrate(ms) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try { navigator.vibrate(ms); } catch {}
  }
}

function playTone(soundOn, type) {
  if (!soundOn || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    if (type === 'correct') {
      o.frequency.setValueAtTime(880, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.18);
      g.gain.setValueAtTime(0.18, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      o.start(); o.stop(ctx.currentTime + 0.36);
    } else if (type === 'wrong') {
      o.type = 'square';
      o.frequency.setValueAtTime(220, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.3);
      g.gain.setValueAtTime(0.18, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      o.start(); o.stop(ctx.currentTime + 0.41);
    } else if (type === 'flip') {
      o.frequency.setValueAtTime(520, ctx.currentTime);
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      o.start(); o.stop(ctx.currentTime + 0.13);
    }
  } catch {}
}

function Confetti({ count = 60 }) {
  const pieces = useMemo(() => {
    const palette = ['#FF3B3B', '#2C6EF2', '#FFC83D', '#0E0E10', '#22C55E'];
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.4,
      dur: 1.6 + Math.random() * 1.4,
      bg: palette[i % palette.length],
      rot: Math.random() * 360,
    }));
  }, [count]);
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            background: p.bg,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
            transform: `rotate(${p.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}

export default function Page() {
  const [stage, setStage] = useState('splash'); // splash | names | coinflip | playing | winner
  const [p1, setP1] = useState('Player 1');
  const [p2, setP2] = useState('Player 2');
  const [current, setCurrent] = useState(0); // 0 or 1
  const [streaks, setStreaks] = useState([0, 0]);
  const [bestStreaks, setBestStreaks] = useState([0, 0]);
  const [scores, setScores] = useState([0, 0]); // total correct each
  const [deck, setDeck] = useState([]);
  const [deckIdx, setDeckIdx] = useState(0);
  const [picked, setPicked] = useState(null); // null | 'A' | 'B'
  const [revealed, setRevealed] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [confetti, setConfetti] = useState(0);
  const [coinFace, setCoinFace] = useState(0);

  const names = [p1 || 'Player 1', p2 || 'Player 2'];
  const card = deck[deckIdx];

  function startGame() {
    setDeck(shuffle(pairs));
    setDeckIdx(0);
    setStreaks([0, 0]);
    setBestStreaks([0, 0]);
    setScores([0, 0]);
    setPicked(null);
    setRevealed(false);
    setConfetti(0);
    setStage('coinflip');
    // animate coin then pick
    let spins = 0;
    const id = setInterval(() => {
      spins++;
      setCoinFace((f) => (f + 1) % 2);
      if (spins > 10) {
        clearInterval(id);
        const winner = Math.random() < 0.5 ? 0 : 1;
        setCoinFace(winner);
        setCurrent(winner);
        setTimeout(() => setStage('playing'), 1100);
      }
    }, 110);
  }

  function pick(side) {
    if (picked) return;
    setPicked(side);
    playTone(soundOn, 'flip');
    vibrate(15);
    setTimeout(() => {
      const correctSide = card.itemA.value > card.itemB.value ? SIDE_A : SIDE_B;
      const isCorrect = side === correctSide;
      setRevealed(true);
      if (isCorrect) {
        playTone(soundOn, 'correct');
        vibrate([10, 40, 20]);
        setStreaks((s) => {
          const next = [...s];
          next[current] = next[current] + 1;
          if (next[current] === 5 || next[current] === 10 || next[current] === 15 || next[current] === 20) {
            setConfetti((c) => c + 1);
          }
          return next;
        });
        setScores((sc) => {
          const next = [...sc];
          next[current] += 1;
          return next;
        });
      } else {
        playTone(soundOn, 'wrong');
        vibrate(220);
      }
    }, 380);
  }

  function nextCard(passTurn) {
    const newBest = [...bestStreaks];
    if (streaks[current] > newBest[current]) newBest[current] = streaks[current];
    setBestStreaks(newBest);

    let nextPlayer = current;
    let nextStreaks = streaks;
    if (passTurn) {
      nextStreaks = [...streaks];
      nextStreaks[current] = 0;
      setStreaks(nextStreaks);
      nextPlayer = current === 0 ? 1 : 0;
      setCurrent(nextPlayer);
    }
    setPicked(null);
    setRevealed(false);
    setDeckIdx((i) => (i + 1) % deck.length);
  }

  function endRound() {
    const finalBest = [
      Math.max(bestStreaks[0], streaks[0]),
      Math.max(bestStreaks[1], streaks[1]),
    ];
    setBestStreaks(finalBest);
    setStage('winner');
  }

  function rematch() {
    startGame();
  }

  useEffect(() => {
    if (confetti > 0) {
      const t = setTimeout(() => setConfetti((c) => Math.max(0, c - 1)), 2200);
      return () => clearTimeout(t);
    }
  }, [confetti]);

  return (
    <main className="min-h-screen flex flex-col select-none">
      {confetti > 0 && <Confetti />}

      {stage === 'splash' && <Splash onStart={() => setStage('names')} soundOn={soundOn} setSoundOn={setSoundOn} />}

      {stage === 'names' && (
        <Names p1={p1} p2={p2} setP1={setP1} setP2={setP2} onBack={() => setStage('splash')} onStart={startGame} />
      )}

      {stage === 'coinflip' && (
        <CoinFlip names={names} face={coinFace} />
      )}

      {stage === 'playing' && card && (
        <Playing
          names={names}
          current={current}
          streaks={streaks}
          bestStreaks={bestStreaks}
          card={card}
          picked={picked}
          revealed={revealed}
          onPick={pick}
          onNext={nextCard}
          onEnd={endRound}
          soundOn={soundOn}
          setSoundOn={setSoundOn}
        />
      )}

      {stage === 'winner' && (
        <Winner
          names={names}
          bestStreaks={bestStreaks}
          scores={scores}
          onRematch={rematch}
          onHome={() => setStage('splash')}
        />
      )}
    </main>
  );
}

/* ---------- Subcomponents ---------- */

function HeaderBar({ children }) {
  return <div className="px-5 pt-5 pb-3 flex items-center justify-between">{children}</div>;
}

function Splash({ onStart, soundOn, setSoundOn }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 dotted-bg text-center">
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 14 }}
        className="mb-2"
      >
        <div className="text-7xl sm:text-8xl">📏</div>
      </motion.div>
      <h1 className="font-display text-7xl sm:text-9xl leading-none tracking-tight">LONGER?</h1>
      <p className="mt-3 text-lg sm:text-xl font-semibold opacity-80">Settle it. Who's right?</p>

      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={onStart}
        className="mt-10 bg-ink text-cream font-display text-3xl px-10 py-4 rounded-full shadow-[6px_6px_0_0_#0E0E10] border-2 border-ink"
      >
        START
      </motion.button>

      <button
        onClick={() => setSoundOn((v) => !v)}
        className="mt-6 text-sm font-semibold opacity-70 underline underline-offset-4"
      >
        Sound: {soundOn ? 'On 🔊' : 'Off 🔇'}
      </button>

      <p className="mt-12 text-xs opacity-60 max-w-xs">
        A 1v1 streak game. Pass the phone. Whoever has the longest streak wins the argument.
      </p>
    </div>
  );
}

function Names({ p1, p2, setP1, setP2, onBack, onStart }) {
  return (
    <div className="flex-1 flex flex-col px-6 py-8">
      <button onClick={onBack} className="text-sm font-bold opacity-70 self-start">← Back</button>
      <div className="flex-1 flex flex-col justify-center max-w-md w-full mx-auto">
        <h2 className="font-display text-5xl sm:text-6xl mb-8">Who's playing?</h2>
        <label className="block mb-5">
          <span className="text-xs uppercase font-bold tracking-widest opacity-70">Player 1</span>
          <input
            value={p1}
            onChange={(e) => setP1(e.target.value)}
            placeholder="Player 1"
            maxLength={16}
            className="mt-1 w-full bg-cream border-2 border-ink rounded-2xl px-4 py-3 text-2xl font-bold focus:outline-none focus:bg-white"
          />
        </label>
        <div className="text-center text-2xl font-display my-2 opacity-50">vs</div>
        <label className="block mb-8">
          <span className="text-xs uppercase font-bold tracking-widest opacity-70">Player 2</span>
          <input
            value={p2}
            onChange={(e) => setP2(e.target.value)}
            placeholder="Player 2"
            maxLength={16}
            className="mt-1 w-full bg-cream border-2 border-ink rounded-2xl px-4 py-3 text-2xl font-bold focus:outline-none focus:bg-white"
          />
        </label>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={onStart}
          className="bg-hot text-cream font-display text-3xl py-4 rounded-full shadow-[6px_6px_0_0_#0E0E10] border-2 border-ink"
        >
          FLIP TO START
        </motion.button>
      </div>
    </div>
  );
}

function CoinFlip({ names, face }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 dotted-bg text-center">
      <p className="font-display text-3xl mb-4 opacity-70">Coin flip…</p>
      <motion.div
        animate={{ rotateY: face === 0 ? 0 : 180 }}
        transition={{ duration: 0.18 }}
        className="w-48 h-48 rounded-full bg-gold border-4 border-ink flex items-center justify-center text-7xl shadow-[8px_8px_0_0_#0E0E10]"
      >
        {face === 0 ? '1️⃣' : '2️⃣'}
      </motion.div>
      <p className="font-display text-4xl mt-8">
        <span className="text-hot">{names[face]}</span> goes first
      </p>
    </div>
  );
}

function Playing({ names, current, streaks, bestStreaks, card, picked, revealed, onPick, onNext, onEnd, soundOn, setSoundOn }) {
  const correctSide = card.itemA.value > card.itemB.value ? SIDE_A : SIDE_B;
  const wasCorrect = picked && picked === correctSide;
  const opp = current === 0 ? 1 : 0;

  return (
    <div className="flex-1 flex flex-col">
      <HeaderBar>
        <div>
          <div className="text-[10px] uppercase font-bold tracking-widest opacity-60">Now playing</div>
          <div className="font-display text-3xl leading-none">{names[current]}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase font-bold tracking-widest opacity-60">{names[opp]}'s best</div>
          <div className="font-display text-2xl leading-none">🔥 {bestStreaks[opp]}</div>
        </div>
      </HeaderBar>

      <div className="px-5">
        <div className="flex items-center justify-between bg-ink text-cream rounded-2xl px-5 py-3 border-2 border-ink shadow-[4px_4px_0_0_#FFC83D]">
          <span className="font-display text-2xl">STREAK</span>
          <span className="font-display text-4xl">🔥 {streaks[current]}</span>
        </div>
      </div>

      <div className="px-5 mt-2 flex items-center justify-between text-xs">
        <span className="uppercase font-bold opacity-60">{card.category}</span>
        <button onClick={() => setSoundOn((v) => !v)} className="font-bold opacity-60 underline underline-offset-2">
          {soundOn ? '🔊' : '🔇'}
        </button>
      </div>

      <div className="flex-1 flex items-stretch px-3 sm:px-5 py-3 gap-3">
        <ChoiceCard
          side={SIDE_A}
          item={card.itemA}
          color="hot"
          picked={picked}
          revealed={revealed}
          correctSide={correctSide}
          onPick={onPick}
        />
        <div className="flex items-center justify-center">
          <span className="font-display text-2xl bg-cream border-2 border-ink rounded-full w-10 h-10 flex items-center justify-center shadow-[3px_3px_0_0_#0E0E10]">vs</span>
        </div>
        <ChoiceCard
          side={SIDE_B}
          item={card.itemB}
          color="cool"
          picked={picked}
          revealed={revealed}
          correctSide={correctSide}
          onPick={onPick}
        />
      </div>

      <AnimatePresence>
        {revealed && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 22 }}
            className="px-5 pb-5"
          >
            <div className={`rounded-3xl border-2 border-ink p-4 ${wasCorrect ? 'bg-gold' : 'bg-hot text-cream'} shadow-[6px_6px_0_0_#0E0E10]`}>
              <div className="font-display text-4xl">{wasCorrect ? 'CORRECT! 🎯' : 'NOPE 💀'}</div>
              <p className="text-sm mt-1 font-semibold opacity-90">{card.funFact}</p>
              <button
                onClick={() => onNext(!wasCorrect)}
                className="mt-3 w-full bg-ink text-cream font-display text-2xl py-3 rounded-2xl border-2 border-ink"
              >
                {wasCorrect ? 'NEXT →' : `PASS TO ${names[opp].toUpperCase()} →`}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!revealed && (
        <div className="px-5 pb-5">
          <button
            onClick={onEnd}
            className="w-full bg-cream text-ink font-display text-xl py-3 rounded-2xl border-2 border-ink"
          >
            END ROUND
          </button>
        </div>
      )}
    </div>
  );
}

function ChoiceCard({ side, item, color, picked, revealed, correctSide, onPick }) {
  const bg = color === 'hot' ? 'bg-hot' : 'bg-cool';
  const isPicked = picked === side;
  const isCorrect = revealed && correctSide === side;
  const isWrong = revealed && isPicked && correctSide !== side;

  return (
    <motion.button
      onClick={() => onPick(side)}
      disabled={!!picked}
      whileTap={{ scale: picked ? 1 : 0.97 }}
      className="flex-1 relative preserve-3d"
      style={{ minHeight: '320px' }}
    >
      <motion.div
        className="absolute inset-0 preserve-3d"
        animate={{ rotateY: revealed ? 180 : 0 }}
        transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* Front */}
        <div className={`absolute inset-0 backface-hidden rounded-3xl border-2 border-ink ${bg} text-cream flex flex-col items-center justify-center p-4 shadow-[6px_6px_0_0_#0E0E10]`}>
          <div className="text-7xl sm:text-8xl mb-2">{item.emoji}</div>
          <div className="font-display text-3xl sm:text-4xl text-center leading-tight">{item.name}</div>
          <div className="absolute bottom-3 left-0 right-0 text-center font-bold opacity-80 text-sm">TAP IF LONGER</div>
        </div>
        {/* Back */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-3xl border-2 border-ink flex flex-col items-center justify-center p-4 shadow-[6px_6px_0_0_#0E0E10] ${
            isCorrect ? 'bg-gold' : isWrong ? 'bg-ink text-cream' : `${bg} text-cream`
          }`}
        >
          <div className="text-6xl mb-2">{item.emoji}</div>
          <div className="font-display text-2xl text-center leading-tight">{item.name}</div>
          <div className="font-display text-4xl mt-2">{item.displayValue}</div>
          {isCorrect && <div className="font-display text-2xl mt-2">✅ LONGER</div>}
          {isWrong && <div className="font-display text-2xl mt-2">❌</div>}
        </div>
      </motion.div>
    </motion.button>
  );
}

function Winner({ names, bestStreaks, scores, onRematch, onHome }) {
  const winnerIdx = bestStreaks[0] === bestStreaks[1]
    ? (scores[0] >= scores[1] ? 0 : 1)
    : (bestStreaks[0] > bestStreaks[1] ? 0 : 1);
  const loserIdx = winnerIdx === 0 ? 1 : 0;
  const tied = bestStreaks[0] === bestStreaks[1] && scores[0] === scores[1];

  const shareText = tied
    ? `${names[0]} and ${names[1]} tied at 🔥 ${bestStreaks[0]} on Longer?`
    : `${names[winnerIdx]} crushed ${names[loserIdx]} 🔥 ${bestStreaks[winnerIdx]}-${bestStreaks[loserIdx]} on Longer?`;

  function share() {
    if (navigator.share) {
      navigator.share({ title: 'Longer?', text: shareText }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText);
    }
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 text-center bg-ink text-cream">
      <Confetti count={80} />
      {tied ? (
        <>
          <div className="font-display text-7xl">TIE!</div>
          <p className="mt-4 font-semibold opacity-80">No one's right. No one's wrong.</p>
        </>
      ) : (
        <>
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 12 }}
            className="font-display text-7xl sm:text-8xl text-gold"
          >
            WINNER
          </motion.div>
          <div className="font-display text-5xl sm:text-6xl mt-2">{names[winnerIdx]}</div>
          <div className="mt-8 bg-hot text-cream rounded-3xl border-2 border-cream p-5 max-w-xs w-full">
            <div className="font-display text-3xl">{names[loserIdx]}</div>
            <div className="font-display text-2xl opacity-90">loses the argument</div>
          </div>
          <div className="mt-6 font-display text-3xl">
            🔥 {bestStreaks[winnerIdx]} <span className="opacity-50">–</span> {bestStreaks[loserIdx]}
          </div>
        </>
      )}

      <div className="mt-8 flex flex-col gap-3 w-full max-w-xs">
        <button onClick={onRematch} className="bg-gold text-ink font-display text-2xl py-3 rounded-full border-2 border-cream">
          REMATCH
        </button>
        <button onClick={share} className="bg-cream text-ink font-display text-xl py-3 rounded-full border-2 border-cream">
          SHARE RESULT
        </button>
        <button onClick={onHome} className="text-sm font-bold opacity-70 underline underline-offset-4 mt-2">
          home
        </button>
      </div>
    </div>
  );
}
