/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Cat, Mouse, Trophy, RotateCcw, Play, Gamepad2, Info } from "lucide-react";
import GameCanvas from "./components/GameCanvas";

type GameStatus = "START" | "PLAYING" | "GAMEOVER" | "WIN";

export default function App() {
  const [status, setStatus] = useState<GameStatus>("START");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem("rat-run-highscore");
    return saved ? parseInt(saved, 10) : 0;
  });

  const handleGameOver = useCallback((won: boolean) => {
    setStatus(won ? "WIN" : "GAMEOVER");
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem("rat-run-highscore", score.toString());
    }
  }, [score, highScore]);

  const handleStart = () => {
    setScore(0);
    setStatus("PLAYING");
  };

  const currentScoreUpdate = useCallback((newScore: number) => {
    setScore(newScore);
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-4 font-sans select-none border-8 border-slate-900 border-double">
      {/* Header: Split Scores */}
      <div className="w-full max-w-2xl mb-8 flex justify-between items-end px-4">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-[0.3em] mb-1">High Score</span>
          <span className="text-5xl font-black text-yellow-400 tracking-tighter tabular-nums leading-none">
            {highScore.toLocaleString().padStart(6, '0')}
          </span>
        </div>
        
        <div className="text-center pb-1">
          <div className="flex items-center gap-1 mb-2">
            <Mouse className="w-4 h-4 text-white/50" />
            <h1 className="text-lg font-retro text-white tracking-widest uppercase">
              Rat Run
            </h1>
            <Cat className="w-4 h-4 text-white/50" />
          </div>
          <p className="text-[8px] font-retro text-blue-500 uppercase tracking-[0.2em] animate-pulse">
            Insert Coin
          </p>
        </div>

        <div className="flex flex-col items-end">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-[0.3em] mb-1">Current Score</span>
          <span className="text-5xl font-black text-blue-400 tracking-tighter tabular-nums leading-none">
            {score.toLocaleString().padStart(6, '0')}
          </span>
        </div>
      </div>

      {/* Main Game Area */}
      <div className="relative group p-4 bg-[#0a0a0f] rounded-xl border-4 border-blue-700/30 overflow-hidden">
        {/* Typographic Overlay backdrop */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
          <h2 className="text-[120px] font-black uppercase tracking-tighter text-white/[0.03] rotate-[-5deg]">
            RAT RUN
          </h2>
        </div>

        <AnimatePresence mode="wait">
          {status === "START" && (
            <motion.div
              key="start"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm"
            >
              <h2 className="text-2xl font-black tracking-tighter mb-8 text-center px-4 leading-none uppercase italic">
                ESCAPE THE CATS
              </h2>
              <div className="flex flex-col gap-6 items-center">
                <button
                  id="start-button"
                  onClick={handleStart}
                  className="flex items-center gap-4 bg-[#ffd700] text-black px-12 py-4 rounded-none font-black text-xl hover:bg-white transition-colors uppercase italic tracking-tighter"
                >
                  <Play className="fill-black" size={24} />
                  PLAY NOW
                </button>
                <div className="flex flex-col gap-3 mt-6 text-[10px] font-bold text-slate-400 items-center uppercase tracking-widest">
                  <div className="flex items-center gap-2">
                    <Gamepad2 size={14} />
                    <span>Arrows to move</span>
                  </div>
                  <div className="flex items-center gap-2 py-1 px-3 border border-white/10 rounded-full">
                    <Info size={14} />
                    <span>Large Cheese = Attack Power</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {(status === "GAMEOVER" || status === "WIN") && (
            <motion.div
              key="gameover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md"
            >
              {status === "WIN" ? (
                <>
                  <Trophy className="w-20 h-20 text-[#ffd700] mb-6 drop-shadow-[0_0_15px_rgba(255,215,0,0.5)]" />
                  <h2 className="text-6xl font-black text-[#ffd700] mb-2 uppercase tracking-tighter italic">VICTORY</h2>
                  <p className="text-xs font-bold text-white/50 mb-8 uppercase tracking-[0.3em]">Unlimited Cheese Unlocked</p>
                </>
              ) : (
                <>
                  <div className="relative mb-8">
                    <Cat className="w-20 h-20 text-[#ff0000] drop-shadow-[0_0_15px_rgba(255,0,0,0.5)]" />
                  </div>
                  <h2 className="text-6xl font-black text-white mb-2 uppercase tracking-tighter italic">GAME OVER</h2>
                  <p className="text-xs font-bold text-slate-500 mb-8 uppercase tracking-[0.3em]">Caught by the hungry cats</p>
                </>
              )}
              
              <div className="flex flex-col items-center gap-6">
                <button
                  id="restart-button"
                  onClick={handleStart}
                  className="flex items-center gap-3 bg-white text-black px-12 py-4 rounded-none font-black text-lg hover:bg-[#ffd700] transition-colors uppercase italic tracking-tighter"
                >
                  <RotateCcw size={20} />
                  TRY AGAIN
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The Game */}
        <div className="relative z-10 p-1 border-2 border-white/5 bg-black/40 backdrop-blur-[2px]">
          <GameCanvas 
            onGameOver={handleGameOver} 
            onScoreChange={currentScoreUpdate} 
            isActive={status === "PLAYING"} 
          />
        </div>
      </div>

      {/* Footer Decoration */}
      <div className="w-full max-w-2xl mt-10 flex justify-between items-end px-4">
        <div className="flex flex-col gap-2">
          <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Retrodent Industries</div>
          <div className="flex gap-2">
            {[1, 2, 3].map(i => (
              <div key={i} className={`w-8 h-8 flex items-center justify-center bg-slate-900 border border-slate-800 rounded-sm ${i === 3 ? 'opacity-20' : ''}`}>
                <Mouse className="w-4 h-4 text-white" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <div className="bg-white text-black font-black px-6 py-2 flex items-center gap-4 text-sm uppercase italic">
            <span>Stage</span>
            <span className="text-2xl leading-none">01</span>
          </div>
          <div className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">
            Licensed to AI Studio 2026
          </div>
        </div>
      </div>
    </div>
  );
}
