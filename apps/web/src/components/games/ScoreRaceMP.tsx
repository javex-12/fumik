"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Timer, Trophy } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import Game2048 from "./Game2048";
import GameSnake from "./GameSnake";
import GameSkyFlap from "./GameSkyFlap";
import GameTetris from "./GameTetris";
import GameMinesweeper from "./GameMinesweeper";

interface Props {
  gameId: "2048" | "snake" | "skyflap" | "tetris" | "minesweeper";
  state: any;
  players: Player[];
  myUserId: string;
  isHost: boolean;
  onInput: (data: any) => void;
  onRematch: () => void;
}

export default function ScoreRaceMP({ gameId, state, players, myUserId, isHost, onInput, onRematch }: Props) {
  const [secsLeft, setSecsLeft] = useState(state?.durationSec || 90);

  useEffect(() => {
    if (!state?.endsAt || state?.status !== "playing") return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000));
      setSecsLeft(rem);
      if (rem === 0 && isHost) {
        onInput({ action: "finish_race" });
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [state?.endsAt, state?.status, isHost, onInput]);

  // Sync local best scores during race every second so the live leaderboard updates
  useEffect(() => {
    if (state?.status !== "playing") return;
    const storageKey =
      gameId === "2048"
        ? "fumik_best_2048"
        : gameId === "snake"
        ? "fumik_best_snake"
        : gameId === "skyflap"
        ? "fumik_best_skyflap"
        : gameId === "tetris"
        ? "fumik_best_tetris"
        : "";
    if (!storageKey) return;
    const base = Number(localStorage.getItem(storageKey) || 0);
    const id = window.setInterval(() => {
      const cur = Number(localStorage.getItem(storageKey) || 0);
      if (cur > base) {
        onInput({ score: cur });
      }
    }, 1500);
    return () => window.clearInterval(id);
  }, [gameId, state?.status, onInput]);

  const ranked = [...players]
    .map((p) => ({
      ...p,
      entry: state?.entries?.[p.userId] || { score: 0, progress: 0, done: false },
    }))
    .sort((a, b) => b.entry.score - a.entry.score);

  const winnerName = players.find((p) => p.userId === state?.winnerUserId)?.name;

  return (
    <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_250px] gap-5 items-start">
      <div className="space-y-4">
        <div className="fumik-panel rounded-2xl px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ff865f]">
            <Trophy className="w-4 h-4 text-[#ff5c28]" /> Live Race
          </div>
          <div className={`font-mono text-sm font-bold px-3 py-1 rounded-xl flex items-center gap-1.5 ${
            secsLeft <= 15 ? "bg-rose-500/20 text-rose-300" : "bg-white/10 text-white"
          }`}>
            <Timer className="w-3.5 h-3.5" /> {secsLeft}s
          </div>
        </div>

        {state?.status === "gameover" ? (
          <div className="fumik-panel rounded-3xl p-8 text-center space-y-5">
            <Trophy className="w-12 h-12 text-[#ff5c28] mx-auto" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#8b95a7]">Race Finished</div>
              <h2 className="font-display text-3xl font-bold text-white mt-1">
                {winnerName ? `${winnerName} wins!` : "Time's up!"}
              </h2>
            </div>
            <button onClick={onRematch} className="px-6 py-3 rounded-xl fumik-btn-primary text-sm inline-flex items-center gap-2">
              <RotateCcw className="w-4 h-4" /> Race Again
            </button>
          </div>
        ) : (
          <div className="flex justify-center">
            {gameId === "2048" && <Game2048 />}
            {gameId === "snake" && <GameSnake />}
            {gameId === "skyflap" && <GameSkyFlap />}
            {gameId === "tetris" && <GameTetris />}
            {gameId === "minesweeper" && <GameMinesweeper />}
          </div>
        )}
      </div>

      <aside className="fumik-panel rounded-2xl p-4 space-y-3">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7]">Standings</div>
        <div className="space-y-2">
          {ranked.map((r, i) => (
            <div
              key={r.userId}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl border ${
                r.userId === myUserId ? "bg-[#ff5c28]/15 border-[#ff5c28]/40" : "bg-white/[0.03] border-white/5"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[11px] font-bold text-[#8b95a7] w-4">#{i + 1}</span>
                <span className="text-xs font-semibold text-white truncate">{r.name}</span>
              </div>
              <span className="font-mono text-xs font-bold text-[#18d88b]">{r.entry.score}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-[#8b95a7] leading-relaxed">
          Beat your score before time runs out. Scores sync live to the room!
        </p>
      </aside>
    </div>
  );
}
