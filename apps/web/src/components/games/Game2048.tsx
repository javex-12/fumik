"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";

type Grid = number[][];

function emptyGrid(): Grid {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandom(grid: Grid): Grid {
  const next = grid.map((r) => [...r]);
  const empties: [number, number][] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (next[r][c] === 0) empties.push([r, c]);
    }
  }
  if (!empties.length) return next;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function slideRow(row: number[]): { row: number[]; gain: number; moved: boolean } {
  const nonZero = row.filter((n) => n !== 0);
  const out: number[] = [];
  let gain = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      out.push(merged);
      gain += merged;
      i++;
    } else {
      out.push(nonZero[i]);
    }
  }
  while (out.length < 4) out.push(0);
  const moved = out.some((v, i) => v !== row[i]);
  return { row: out, gain, moved };
}

function rotateCW(grid: Grid): Grid {
  return Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (__, c) => grid[3 - c][r]));
}

function moveGrid(grid: Grid, dir: "left" | "right" | "up" | "down") {
  let working = grid.map((r) => [...r]);
  const turns = dir === "left" ? 0 : dir === "down" ? 1 : dir === "right" ? 2 : 3;
  for (let i = 0; i < turns; i++) working = rotateCW(working);

  let moved = false;
  let gain = 0;
  working = working.map((row) => {
    const res = slideRow(row);
    if (res.moved) moved = true;
    gain += res.gain;
    return res.row;
  });

  for (let i = 0; i < (4 - turns) % 4; i++) working = rotateCW(working);
  return { grid: moved ? addRandom(working) : grid, moved, gain };
}

function hasAnyMove(grid: Grid): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) return true;
      if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
      if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
    }
  }
  return false;
}

const TILE_STYLE: Record<number, string> = {
  0: "bg-[#0a0e16] text-transparent",
  2: "bg-[#192130] text-slate-100",
  4: "bg-[#222d42] text-slate-50",
  8: "bg-[#3d2922] text-orange-100",
  16: "bg-[#5a2f21] text-orange-100",
  32: "bg-[#7f361e] text-white",
  64: "bg-[#a93f1c] text-white",
  128: "bg-[#cf4c21] text-white",
  256: "bg-[#e55625] text-white",
  512: "bg-[#ff5c28] text-[#0b0d12]",
  1024: "bg-[#ff784b] text-[#0b0d12]",
  2048: "bg-[#18d88b] text-[#07110d]",
};

export default function Game2048() {
  const [grid, setGrid] = useState<Grid>(() => addRandom(addRandom(emptyGrid())));
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [over, setOver] = useState(false);
  const [won, setWon] = useState(false);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const saved = Number(localStorage.getItem("fumik_best_2048") || 0);
    if (saved) setBest(saved);
  }, []);

  const restart = useCallback(() => {
    setGrid(addRandom(addRandom(emptyGrid())));
    setScore(0);
    setOver(false);
    setWon(false);
  }, []);

  const applyMove = useCallback(
    (dir: "left" | "right" | "up" | "down") => {
      if (over) return;
      setGrid((prev) => {
        const res = moveGrid(prev, dir);
        if (!res.moved) return prev;
        if (res.gain > 0) {
          setScore((s) => {
            const nextScore = s + res.gain;
            setBest((b) => {
              const nb = Math.max(b, nextScore);
              localStorage.setItem("fumik_best_2048", String(nb));
              return nb;
            });
            return nextScore;
          });
        }
        if (res.grid.some((r) => r.some((v) => v >= 2048))) setWon(true);
        if (!hasAnyMove(res.grid)) setOver(true);
        return res.grid;
      });
    },
    [over]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, "left" | "right" | "up" | "down"> = {
        ArrowLeft: "left",
        a: "left",
        A: "left",
        ArrowRight: "right",
        d: "right",
        D: "right",
        ArrowUp: "up",
        w: "up",
        W: "up",
        ArrowDown: "down",
        s: "down",
        S: "down",
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      applyMove(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [applyMove]);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchRef.current.x;
    const dy = t.clientY - touchRef.current.y;
    touchRef.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) applyMove(dx > 0 ? "right" : "left");
    else applyMove(dy > 0 ? "down" : "up");
  };

  return (
    <div className="w-full max-w-[460px] mx-auto flex flex-col gap-4 items-center">
      <div className="w-full flex items-center justify-between gap-2.5">
        <div className="flex gap-2">
          <div className="fumik-panel rounded-xl px-4 py-2 min-w-[88px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7]">Score</div>
            <div className="font-mono text-lg font-bold text-white leading-tight">{score}</div>
          </div>
          <div className="fumik-panel rounded-xl px-4 py-2 min-w-[88px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] flex items-center gap-1">
              <Trophy className="w-3 h-3 text-[#ff5c28]" /> Best
            </div>
            <div className="font-mono text-lg font-bold text-[#ff5c28] leading-tight">{best}</div>
          </div>
        </div>
        <button
          onClick={restart}
          className="px-4 py-3 rounded-xl fumik-btn-ghost text-xs flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="relative w-full aspect-square fumik-panel rounded-3xl p-3 touch-none no-select"
      >
        <div className="grid grid-cols-4 grid-rows-4 gap-2.5 w-full h-full">
          {grid.flat().map((val, i) => (
            <div
              key={i}
              className={`rounded-2xl flex items-center justify-center font-display font-bold transition-all duration-100 ${
                TILE_STYLE[val] || "bg-[#ff5c28] text-[#0b0d12]"
              } ${
                val >= 1024
                  ? "text-xl sm:text-2xl"
                  : val >= 128
                  ? "text-2xl sm:text-3xl"
                  : "text-3xl sm:text-4xl"
              }`}
            >
              {val > 0 ? val : ""}
            </div>
          ))}
        </div>

        {(over || won) && (
          <div className="absolute inset-0 rounded-3xl bg-[#07090e]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="font-display text-3xl font-bold text-white">
              {won && !over ? "You hit 2048!" : "Game Over"}
            </div>
            <div className="font-mono text-sm text-[#8b95a7]">Final score: {score}</div>
            <button onClick={restart} className="px-6 py-3 rounded-xl fumik-btn-primary text-sm">
              Play Again
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-[#8b95a7] text-center">
        Use <span className="font-mono text-white">Arrow keys</span> / <span className="font-mono text-white">WASD</span> or swipe to slide tiles.
      </p>
    </div>
  );
}
