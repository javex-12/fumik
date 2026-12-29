"use client";

import { useEffect, useState } from "react";
import { Check, Flame, RotateCcw, Trophy } from "lucide-react";
import type { Player } from "@fumik/shared/types";

interface BrainWarProps {
  state: any;
  players: Player[];
  myUserId: string;
  isHost: boolean;
  onInput: (data: any) => void;
  onRematch: () => void;
}

export default function BrainWarView({ state, players, myUserId, isHost, onInput, onRematch }: BrainWarProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [secsLeft, setSecsLeft] = useState(18);

  useEffect(() => {
    setSelectedIdx(null);
  }, [state?.currentIndex]);

  useEffect(() => {
    if (!state?.questionEndsAt || state?.status !== "question") return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((state.questionEndsAt - Date.now()) / 1000));
      setSecsLeft(rem);
      if (rem === 0 && isHost) {
        onInput({ action: "reveal" });
      }
    };
    tick();
    const id = window.setInterval(tick, 400);
    return () => window.clearInterval(id);
  }, [state?.questionEndsAt, state?.status, isHost, onInput]);

  if (!state) return null;

  if (state.status === "gameover") {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    return (
      <div className="w-full max-w-lg mx-auto surface-card rounded-3xl p-6 sm:p-8 text-center space-y-6">
        <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-blue-400">Final Standings</div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            {sorted[0]?.name} wins!
          </h2>
        </div>
        <div className="space-y-2 text-left">
          {sorted.map((p, i) => (
            <div
              key={p.userId}
              className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.04] border border-white/5"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-slate-500 w-5">#{i + 1}</span>
                <span className="text-sm font-semibold text-white">{p.name}</span>
              </div>
              <span className="font-mono text-sm font-bold text-emerald-400">{p.score} pts</span>
            </div>
          ))}
        </div>
        <button
          onClick={onRematch}
          className="w-full py-3 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
        >
          <RotateCcw className="w-4 h-4" /> Play Again
        </button>
      </div>
    );
  }

  const q = state.question;
  if (!q) return null;
  const myStreak = state.streaks?.[myUserId] || 0;
  const myLastPts = state.lastPoints?.[myUserId] || 0;
  const answeredCount = (state.answeredUserIds || []).length;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      <div className="surface-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-300 text-xs font-bold">
            Q{state.currentIndex + 1}/{state.totalQuestions}
          </span>
          <span className="text-xs font-semibold text-slate-400 uppercase">{q.category}</span>
          {myStreak >= 2 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold flex items-center gap-1">
              <Flame className="w-3 h-3" /> {myStreak}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">{answeredCount}/{players.filter((p) => p.isConnected).length}</span>
          <span
            className={`font-mono text-sm font-bold px-3 py-1 rounded-xl ${
              secsLeft <= 5 ? "bg-rose-500/20 text-rose-300" : "bg-white/10 text-white"
            }`}
          >
            {secsLeft}s
          </span>
        </div>
      </div>

      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <h2 className="text-lg sm:text-2xl font-bold text-white leading-snug">{q.question}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {q.options.map((opt: string, idx: number) => {
            const isPicked = selectedIdx === idx;
            const isReveal = state.status === "reveal";
            const isCorrect = isReveal && q.correctIndex === idx;
            const isWrong = isReveal && isPicked && q.correctIndex !== idx;

            return (
              <button
                key={idx}
                disabled={isReveal}
                onClick={() => {
                  setSelectedIdx(idx);
                  onInput({ action: "answer", index: idx });
                }}
                className={`p-4 rounded-2xl border text-left text-sm font-semibold transition flex items-center justify-between gap-3 ${
                  isCorrect
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-100"
                    : isWrong
                    ? "bg-rose-500/20 border-rose-400 text-rose-100"
                    : isPicked
                    ? "bg-blue-500/25 border-blue-400 text-white"
                    : "bg-white/[0.03] border-white/10 hover:border-blue-400/50 hover:bg-white/[0.06] text-slate-100"
                }`}
              >
                <span>{opt}</span>
                {isCorrect && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {state.status === "reveal" && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="text-sm font-semibold text-slate-300">
              {myLastPts > 0 ? (
                <span className="text-emerald-400">+{myLastPts} points!</span>
              ) : (
                <span className="text-rose-300">No points this round</span>
              )}
            </div>
            {isHost && (
              <button
                onClick={() => onInput({ action: "next" })}
                className="px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs transition"
              >
                {state.currentIndex + 1 >= state.totalQuestions ? "View Podium" : "Next Question"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
