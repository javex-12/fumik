"use client";

import { useCallback, useEffect, useState } from "react";
import { Delete, Flame, RotateCcw } from "lucide-react";

const WORDS = [
  "CRANE", "SLATE", "TRACE", "FLAME", "BLAZE", "PRISM", "SHARK", "CROWN", "GHOST", "BRAIN",
  "STONE", "CLOUD", "STORM", "SPARK", "DRIVE", "GLIDE", "CHESS", "QUEST", "SWIFT", "TRACK",
  "PIXEL", "LASER", "ORBIT", "COMET", "PULSE", "SHIFT", "BOOST", "MATCH", "FRAME", "LIGHT",
  "WATER", "EARTH", "HEART", "DREAM", "MAGIC", "SMILE", "MUSIC", "WORLD", "PEACE", "POWER",
  "SOUND", "SPEED", "SPACE", "SCORE", "ROUND", "STAGE", "START", "BONUS", "RIVAL", "ARENA",
  "VALOR", "FORCE", "NIGHT", "FLASH", "STEEL", "FROST", "DRIFT", "CHAIN", "BLOCK", "STACK",
];

const ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "DEL"],
];

type State = "correct" | "present" | "absent";

function evalGuess(guess: string, target: string): State[] {
  const result: State[] = Array(5).fill("absent");
  const counts: Record<string, number> = {};
  for (const ch of target) counts[ch] = (counts[ch] || 0) + 1;
  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      result[i] = "correct";
      counts[guess[i]]--;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] !== "correct" && counts[guess[i]] > 0) {
      result[i] = "present";
      counts[guess[i]]--;
    }
  }
  return result;
}

export default function GameWordle() {
  const [target, setTarget] = useState(() => WORDS[Math.floor(Math.random() * WORDS.length)]);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState("");
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [streak, setStreak] = useState(0);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    setStreak(Number(localStorage.getItem("fumik_word_streak") || 0));
  }, []);

  const newGame = useCallback(() => {
    setTarget(WORDS[Math.floor(Math.random() * WORDS.length)]);
    setGuesses([]);
    setCurrent("");
    setStatus("playing");
  }, []);

  const handleKey = useCallback(
    (key: string) => {
      if (status !== "playing") return;
      if (key === "ENTER") {
        if (current.length !== 5) {
          setShake(true);
          window.setTimeout(() => setShake(false), 300);
          return;
        }
        const nextGuesses = [...guesses, current];
        setGuesses(nextGuesses);
        if (current === target) {
          setStatus("won");
          setStreak((s) => {
            const ns = s + 1;
            localStorage.setItem("fumik_word_streak", String(ns));
            return ns;
          });
        } else if (nextGuesses.length >= 6) {
          setStatus("lost");
          setStreak(0);
          localStorage.setItem("fumik_word_streak", "0");
        }
        setCurrent("");
      } else if (key === "DEL" || key === "BACKSPACE") {
        setCurrent((c) => c.slice(0, -1));
      } else if (/^[A-Z]$/.test(key) && current.length < 5) {
        setCurrent((c) => c + key);
      }
    },
    [status, current, guesses, target]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (k === "ENTER" || k === "BACKSPACE" || /^[A-Z]$/.test(k)) {
        handleKey(k);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleKey]);

  const keyStates: Record<string, State> = {};
  guesses.forEach((g) => {
    const ev = evalGuess(g, target);
    g.split("").forEach((ch, i) => {
      const prev = keyStates[ch];
      if (ev[i] === "correct" || (ev[i] === "present" && prev !== "correct") || !prev) {
        keyStates[ch] = ev[i];
      }
    });
  });

  const cellClass = (st?: State, hasChar?: boolean) => {
    if (st === "correct") return "bg-[#18d88b] border-[#18d88b] text-[#07110d]";
    if (st === "present") return "bg-[#ff5c28] border-[#ff5c28] text-[#0b0d12]";
    if (st === "absent") return "bg-[#151a26] border-[#151a26] text-slate-500";
    return hasChar ? "bg-[#0f131c] border-white/30 text-white" : "bg-[#0a0e16] border-white/[0.08] text-white";
  };

  return (
    <div className="w-full max-w-[460px] mx-auto flex flex-col items-center gap-5">
      <div className="w-full flex items-center justify-between">
        <div className="fumik-panel rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-bold">
          <Flame className="w-4 h-4 text-[#ff5c28]" /> Streak: <span className="font-mono text-white">{streak}</span>
        </div>
        <button onClick={newGame} className="px-3.5 py-2 rounded-xl fumik-btn-ghost text-xs flex items-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" /> New Word
        </button>
      </div>

      <div className={`grid grid-rows-6 gap-2 ${shake ? "animate-pulse" : ""}`}>
        {Array.from({ length: 6 }).map((_, r) => {
          const submitted = guesses[r];
          const isCurrent = r === guesses.length;
          const word = submitted || (isCurrent ? current : "");
          const ev = submitted ? evalGuess(submitted, target) : null;
          return (
            <div key={r} className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((__, c) => {
                const ch = word[c] || "";
                return (
                  <div
                    key={c}
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center font-display text-xl sm:text-2xl font-bold transition-colors ${cellClass(
                      ev?.[c],
                      Boolean(ch)
                    )}`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {status !== "playing" && (
        <div className="fumik-panel rounded-2xl px-5 py-3.5 w-full flex items-center justify-between gap-3">
          <div className="text-sm font-bold text-white">
            {status === "won" ? "Nice solve!" : `Word was ${target}`}
          </div>
          <button onClick={newGame} className="px-4 py-2 rounded-xl fumik-btn-primary text-xs">
            Play Again
          </button>
        </div>
      )}

      <div className="w-full space-y-1.5 no-select">
        {ROWS.map((row, ri) => (
          <div key={ri} className="flex justify-center gap-1 sm:gap-1.5">
            {row.map((k) => {
              const st = keyStates[k];
              const wide = k === "ENTER" || k === "DEL";
              return (
                <button
                  key={k}
                  onClick={() => handleKey(k)}
                  className={`${
                    wide ? "px-2.5 sm:px-4 text-[10px]" : "w-7 sm:w-10 text-xs"
                  } h-11 rounded-lg font-bold transition flex items-center justify-center ${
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
  );
}
