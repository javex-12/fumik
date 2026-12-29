"use client";

import { useCallback, useEffect, useState } from "react";
import { Bomb, Flag, RotateCcw, Timer } from "lucide-react";

type Level = { id: "easy" | "medium" | "hard"; label: string; rows: number; cols: number; mines: number };
const LEVELS: Level[] = [
  { id: "easy", label: "9×9", rows: 9, cols: 9, mines: 10 },
  { id: "medium", label: "12×12", rows: 12, cols: 12, mines: 24 },
  { id: "hard", label: "14×14", rows: 14, cols: 14, mines: 38 },
];

type Cell = { mine: boolean; revealed: boolean; flagged: boolean; count: number };

function makeEmpty(rows: number, cols: number): Cell[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mine: false, revealed: false, flagged: false, count: 0 }))
  );
}

function populateMines(grid: Cell[][], mines: number, safeR: number, safeC: number) {
  const rows = grid.length;
  const cols = grid[0].length;
  const next = grid.map((r) => r.map((c) => ({ ...c })));
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if (next[r][c].mine || (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1)) continue;
    next[r][c].mine = true;
    placed++;
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (next[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && next[nr][nc].mine) count++;
        }
      }
      next[r][c].count = count;
    }
  }
  return next;
}

function floodReveal(grid: Cell[][], r: number, c: number) {
  const rows = grid.length;
  const cols = grid[0].length;
  const stack: [number, number][] = [[r, c]];
  while (stack.length) {
    const [cr, cc] = stack.pop()!;
    const cell = grid[cr][cc];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.count === 0 && !cell.mine) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = cr + dr, nc = cc + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !grid[nr][nc].revealed) {
            stack.push([nr, nc]);
          }
        }
      }
    }
  }
}

const NUM_COLORS = [
  "",
  "text-sky-400",
  "text-[#18d88b]",
  "text-[#ff5c28]",
  "text-violet-400",
  "text-rose-400",
  "text-cyan-400",
  "text-amber-300",
  "text-slate-200",
];

export default function GameMinesweeper() {
  const [level, setLevel] = useState<Level>(LEVELS[0]);
  const [grid, setGrid] = useState<Cell[][]>(() => makeEmpty(LEVELS[0].rows, LEVELS[0].cols));
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [flagMode, setFlagMode] = useState(false);
  const [secs, setSecs] = useState(0);

  const reset = useCallback((lv: Level = level) => {
    setLevel(lv);
    setGrid(makeEmpty(lv.rows, lv.cols));
    setStarted(false);
    setStatus("playing");
    setSecs(0);
  }, [level]);

  useEffect(() => {
    if (!started || status !== "playing") return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, status]);

  const checkWin = (g: Cell[][]) => {
    for (const row of g) {
      for (const cell of row) {
        if (!cell.mine && !cell.revealed) return false;
      }
    }
    return true;
  };

  const handleReveal = (r: number, c: number) => {
    if (status !== "playing") return;
    if (flagMode) {
      toggleFlag(r, c);
      return;
    }
    let next = started ? grid.map((row) => row.map((cell) => ({ ...cell }))) : populateMines(grid, level.mines, r, c);
    if (!started) setStarted(true);
    const cell = next[r][c];
    if (cell.flagged || cell.revealed) return;

    if (cell.mine) {
      next = next.map((row) => row.map((cl) => (cl.mine ? { ...cl, revealed: true } : cl)));
      setGrid(next);
      setStatus("lost");
      return;
    }

    floodReveal(next, r, c);
    setGrid(next);
    if (checkWin(next)) setStatus("won");
  };

  const toggleFlag = (r: number, c: number) => {
    if (status !== "playing" || grid[r][c].revealed) return;
    const next = grid.map((row) => row.map((cell) => ({ ...cell })));
    next[r][c].flagged = !next[r][c].flagged;
    setGrid(next);
  };

  const flaggedCount = grid.flat().filter((c) => c.flagged).length;

  return (
    <div className="w-full max-w-[540px] mx-auto flex flex-col gap-4 items-center">
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 bg-[#0f131c] border border-white/[0.08] p-1 rounded-xl">
          {LEVELS.map((lv) => (
            <button
              key={lv.id}
              onClick={() => reset(lv)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                level.id === lv.id ? "bg-[#ff5c28] text-[#0b0d12]" : "text-slate-400 hover:text-white"
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="fumik-panel rounded-xl px-3 py-1.5 font-mono text-xs font-bold flex items-center gap-1.5">
            <Bomb className="w-3.5 h-3.5 text-[#ff5c28]" /> {level.mines - flaggedCount}
          </div>
          <div className="fumik-panel rounded-xl px-3 py-1.5 font-mono text-xs font-bold flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5 text-[#8b95a7]" /> {secs}s
          </div>
          <button
            onClick={() => setFlagMode((f) => !f)}
            className={`p-2 rounded-xl border transition ${
              flagMode
                ? "bg-[#ff5c28] border-[#ff5c28] text-[#0b0d12]"
                : "fumik-btn-ghost"
            }`}
            title="Flag mode (tap to plant flags)"
          >
            <Flag className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => reset()} className="p-2 rounded-xl fumik-btn-ghost" title="Restart">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="relative w-full fumik-panel rounded-3xl p-2.5 sm:p-3 no-select">
        <div
          className="grid gap-1 w-full aspect-square"
          style={{ gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                onClick={() => handleReveal(r, c)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  toggleFlag(r, c);
                }}
                className={`rounded-md sm:rounded-lg flex items-center justify-center font-mono font-bold text-xs sm:text-sm transition ${
                  cell.revealed
                    ? cell.mine
                      ? "bg-rose-500/80 text-white"
                      : "bg-[#0a0e16] border border-white/[0.04]"
                    : "bg-[#1a2232] hover:bg-[#243047] border border-white/[0.07]"
                }`}
              >
                {cell.revealed ? (
                  cell.mine ? (
                    <Bomb className="w-3.5 h-3.5" />
                  ) : cell.count > 0 ? (
                    <span className={NUM_COLORS[cell.count]}>{cell.count}</span>
                  ) : null
                ) : cell.flagged ? (
                  <Flag className="w-3 h-3 text-[#ff5c28] fill-current" />
                ) : null}
              </button>
            ))
          )}
        </div>

        {status !== "playing" && (
          <div className="absolute inset-0 rounded-3xl bg-[#07090e]/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="font-display text-3xl font-bold text-white">
              {status === "won" ? "Board Cleared!" : "Boom!"}
            </div>
            <div className="font-mono text-sm text-[#8b95a7]">Time: {secs}s</div>
            <button onClick={() => reset()} className="px-6 py-3 rounded-xl fumik-btn-primary text-sm">
              Play Again
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-[#8b95a7] text-center">
        Right-click or toggle the <span className="text-[#ff5c28] font-semibold">Flag</span> button to mark mines.
      </p>
    </div>
  );
}
