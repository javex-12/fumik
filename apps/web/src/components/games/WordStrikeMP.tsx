"use client";

import { useCallback, useEffect, useState } from "react";
import { Delete, RotateCcw, Trophy } from "lucide-react";
import type { Player } from "@fumik/shared/types";

const ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "DEL"],
];

type State = "correct" | "present" | "absent";

interface Props {
  state: any;
  players: Player[];
  myUserId: string;
  onGuess: (word: string) => void;
  onRematch: () => void;
}

export default function WordStrikeMP({ state, players, myUserId, onGuess, onRematch }: Props) {
  const [current, setCurrent] = useState("");
  const myPs = state?.players?.[myUserId] || { guesses: [], evals: [], solved: false, failed: false };
  const isDone = Boolean(myPs.solved || myPs.failed || state?.status === "gameover");

  const handleKey = useCallback(
    (key: string) => {
      if (isDone) return;
      if (key === "ENTER") {
        if (current.length !== 5) return;
        onGuess(current);
        setCurrent("");
      } else if (key === "DEL" || key === "BACKSPACE") {
        setCurrent((c) => c.slice(0, -1));
      } else if (/^[A-Z]$/.test(key) && current.length < 5) {
        setCurrent((c) => c + key);
      }
    },
    [isDone, current, onGuess]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (k === "ENTER" || k === "BACKSPACE" || /^[A-Z]$/.test(k)) handleKey(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleKey]);

  if (!state) return null;

  const keyStates: Record<string, State> = {};
  (myPs.guesses || []).forEach((g: string, ri: number) => {
    const ev: State[] = myPs.evals?.[ri] || [];
    g.split("").forEach((ch, ci) => {
      const prev = keyStates[ch];
      if (ev[ci] === "correct" || (ev[ci] === "present" && prev !== "correct") || !prev) {
        keyStates[ch] = ev[ci];
      }
    });
  });

  const cellBg = (st?: State) => {
    if (st === "correct") return "bg-[#18d88b] border-[#18d88b] text-[#07110d]";
    if (st === "present") return "bg-[#ff5c28] border-[#ff5c28] text-[#0b0d12]";
    if (st === "absent") return "bg-[#151a26] border-[#151a26] text-slate-500";
    return "bg-[#0a0e16] border-white/10 text-white";
  };

  const winnerName = players.find((p) => p.userId === state.winnerUserId)?.name;

  return (
    <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_270px] gap-6 items-start">
      <div className="flex flex-col items-center gap-4">
        {state.status === "gameover" && (
          <div className="w-full max-w-[420px] fumik-panel rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-[#ff5c28]" />
              <div>
                <div className="text-sm font-bold text-white">
                  {winnerName ? `${winnerName} wins!` : "Round over!"}
                </div>
                {state.target && (
                  <div className="text-xs text-[#8b95a7]">
                    Word: <span className="font-mono font-bold text-[#18d88b]">{state.target}</span>
                  </div>
                )}
              </div>
            </div>
            <button onClick={onRematch} className="px-3.5 py-2 rounded-xl fumik-btn-primary text-xs flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" /> Rematch
            </button>
          </div>
        )}

        <div className="grid grid-rows-6 gap-2">
          {Array.from({ length: 6 }).map((_, r) => {
            const submitted = myPs.guesses?.[r];
            const isCur = r === (myPs.guesses?.length || 0) && !isDone;
            const word = submitted || (isCur ? current : "");
            const ev: State[] = myPs.evals?.[r] || [];
            return (
              <div key={r} className="grid grid-cols-5 gap-2">
                {Array.from({ length: 5 }).map((__, c) => (
                  <div
                    key={c}
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center font-display text-xl sm:text-2xl font-bold ${cellBg(ev[c])}`}
                  >
                    {word[c] || ""}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <div className="w-full max-w-[460px] space-y-1.5 no-select">
          {ROWS.map((row, ri) => (
            <div key={ri} className="flex justify-center gap-1 sm:gap-1.5">
              {row.map((k) => {
                const st = keyStates[k];
                const wide = k === "ENTER" || k === "DEL";
                return (
                  <button
                    key={k}
                    onClick={() => handleKey(k)}
                    className={`${wide ? "px-2.5 sm:px-3.5 text-[10px]" : "w-7 sm:w-10 text-xs"} h-11 rounded-lg font-bold flex items-center justify-center transition ${
                      st === "correct"
                        ? "bg-[#18d88b] text-[#07110d]"
                        : st === "present"
                        ? "bg-[#ff5c28] text-[#0b0d12]"
                        : st === "absent"
                        ? "bg-[#10141f] text-slate-600"
                        : "bg-[#1a2232] hover:bg-[#243047] text-slate-100"
                    }`}
                  >
                    {k === "DEL" ? <Delete className="w-4 h-4" /> : k}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Live Opponent Progress (no spoilers!) */}
      <aside className="fumik-panel rounded-2xl p-4 space-y-3">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7]">Live Race Progress</div>
        <div className="space-y-3">
          {players.map((p) => {
            const ps = state.players?.[p.userId];
            if (!ps) return null;
            return (
              <div key={p.userId} className="space-y-1.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="truncate text-white">{p.name}</span>
                  <span className={`text-[10px] font-bold ${ps.solved ? "text-[#18d88b]" : ps.failed ? "text-rose-400" : "text-[#8b95a7]"}`}>
                    {ps.solved ? `Solved (${ps.evals.length}/6)` : ps.failed ? "Out" : `${ps.evals.length}/6`}
                  </span>
                </div>
                <div className="grid gap-1">
                  {(ps.evals || []).map((row: State[], ri: number) => (
                    <div key={ri} className="flex gap-1">
                      {row.map((st, ci) => (
                        <span
                          key={ci}
                          className={`w-4 h-2.5 rounded-sm ${
                            st === "correct" ? "bg-[#18d88b]" : st === "present" ? "bg-[#ff5c28]" : "bg-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
