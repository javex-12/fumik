"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Cpu } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { findBestConnect4Col, type C4Cell, type C4Difficulty } from "@/lib/ai/connect4AI";

const SLOT_COLORS: Record<number, { disc: string; dot: string; label: string }> = {
  1: { disc: "bg-[#ff5c28] shadow-[inset_0_-3px_0_rgba(0,0,0,0.28)]", dot: "bg-[#ff5c28]", label: "Coral" },
  2: { disc: "bg-slate-200 shadow-[inset_0_-3px_0_rgba(0,0,0,0.2)]", dot: "bg-slate-200", label: "Silver" },
  3: { disc: "bg-[#18d88b] shadow-[inset_0_-3px_0_rgba(0,0,0,0.25)]", dot: "bg-[#18d88b]", label: "Mint" },
  4: { disc: "bg-amber-400 shadow-[inset_0_-3px_0_rgba(0,0,0,0.25)]", dot: "bg-amber-400", label: "Amber" },
  5: { disc: "bg-sky-400 shadow-[inset_0_-3px_0_rgba(0,0,0,0.25)]", dot: "bg-sky-400", label: "Sky" },
  6: { disc: "bg-fuchsia-400 shadow-[inset_0_-3px_0_rgba(0,0,0,0.25)]", dot: "bg-fuchsia-400", label: "Orchid" },
};

function createBoard(rows = 6, cols = 7): C4Cell[][] {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

function dropInCol(board: C4Cell[][], col: number, color: 1 | 2) {
  for (let r = board.length - 1; r >= 0; r--) {
    if (board[r][col] === 0) {
      const next = board.map((row) => [...row]);
      next[r][col] = color;
      return { board: next, row: r };
    }
  }
  return null;
}

function findWin(board: C4Cell[][], row: number, col: number, color: 1 | 2): [number, number][] | null {
  const rows = board.length;
  const cols = board[0].length;
  const dirs: [number, number][] = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const cells: [number, number][] = [[row, col]];
    for (const s of [1, -1]) {
      let r = row + dr * s;
      let c = col + dc * s;
      while (r >= 0 && r < rows && c >= 0 && c < cols && board[r][c] === color) {
        cells.push([r, c]);
        r += dr * s;
        c += dc * s;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

interface Connect4Props {
  mode: "online" | "bot";
  state?: any;
  players?: Player[];
  myUserId?: string;
  onDrop?: (col: number) => void;
  onRematch?: () => void;
}

export default function Connect4Board({
  mode,
  state,
  players = [],
  myUserId = "",
  onDrop,
  onRematch,
}: Connect4Props) {
  const [localBoard, setLocalBoard] = useState<C4Cell[][]>(() => createBoard(6, 7));
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [localWinner, setLocalWinner] = useState<1 | 2 | "draw" | null>(null);
  const [localWinCells, setLocalWinCells] = useState<[number, number][]>([]);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<C4Difficulty>("hard");

  const board: number[][] = mode === "online" ? state?.board || createBoard(6, 7) : localBoard;
  const rows: number = mode === "online" ? state?.rows || board.length : 6;
  const cols: number = mode === "online" ? state?.cols || board[0]?.length || 7 : 7;
  const turn: number = mode === "online" ? state?.turn || 1 : localTurn;
  const winner = mode === "online" ? state?.winner : localWinner;
  const winCells: [number, number][] = mode === "online" ? state?.winCells || [] : localWinCells;
  const playerOrder: string[] = mode === "online" ? state?.playerOrder || [] : [];
  const isOver = winner !== null && winner !== undefined;

  const mySlot: number =
    mode === "bot"
      ? 1
      : playerOrder.indexOf(myUserId) >= 0
      ? playerOrder.indexOf(myUserId) + 1
      : 0;

  const canPlay = !isOver && mySlot === turn;

  useEffect(() => {
    if (mode !== "bot" || isOver || localTurn !== 2) return;
    const t = window.setTimeout(() => {
      const col = findBestConnect4Col(localBoard, difficulty, 2);
      const res = dropInCol(localBoard, col, 2);
      if (!res) return;
      setLocalBoard(res.board);
      const win = findWin(res.board, res.row, col, 2);
      if (win) {
        setLocalWinner(2);
        setLocalWinCells(win);
      } else if (res.board.every((r) => r.every((c) => c !== 0))) {
        setLocalWinner("draw");
      } else {
        setLocalTurn(1);
      }
    }, 320);
    return () => window.clearTimeout(t);
  }, [mode, isOver, localTurn, localBoard, difficulty]);

  const handleCol = (col: number) => {
    if (!canPlay || board[0]?.[col] !== 0) return;
    if (mode === "bot") {
      const res = dropInCol(localBoard, col, 1);
      if (!res) return;
      setLocalBoard(res.board);
      const win = findWin(res.board, res.row, col, 1);
      if (win) {
        setLocalWinner(1);
        setLocalWinCells(win);
      } else if (res.board.every((r) => r.every((c) => c !== 0))) {
        setLocalWinner("draw");
      } else {
        setLocalTurn(2);
      }
    } else {
      onDrop?.(col);
    }
  };

  const resetBot = () => {
    setLocalBoard(createBoard(6, 7));
    setLocalTurn(1);
    setLocalWinner(null);
    setLocalWinCells([]);
  };

  const roster =
    mode === "bot"
      ? [
          { slot: 1, name: "You" },
          { slot: 2, name: "Fumik AI" },
        ]
      : playerOrder.map((uid, idx) => ({
          slot: idx + 1,
          name: players.find((p) => p.userId === uid)?.name || `Player ${idx + 1}`,
        }));

  const winSet = new Set(winCells.map(([r, c]) => `${r}-${c}`));
  const activePlayerName = roster.find((r) => r.slot === turn)?.name || "Player";
  const winnerName =
    typeof winner === "number" ? roster.find((r) => r.slot === winner)?.name || "Winner" : "";

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col items-center gap-4">
      <div className="w-full flex flex-wrap items-center justify-center gap-2">
        {roster.map((p) => {
          const style = SLOT_COLORS[p.slot] || SLOT_COLORS[1];
          const isTurn = turn === p.slot && !isOver;
          return (
            <div
              key={p.slot}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                isTurn ? "bg-white/10 border-white/30 text-white scale-[1.03]" : "bg-white/[0.03] border-white/5 text-slate-400"
              }`}
            >
              <span className={`w-3 h-3 rounded-full ${style.dot}`} />
              <span className="truncate max-w-[90px]">{p.name}</span>
            </div>
          );
        })}
      </div>

      {mode === "bot" && (
        <div className="flex items-center gap-1.5 bg-[#0f131c] border border-white/[0.08] p-1 rounded-xl">
          <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] flex items-center gap-1">
            <Cpu className="w-3 h-3 text-[#ff5c28]" /> AI
          </span>
          {(["easy", "medium", "hard", "master"] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold capitalize transition ${
                difficulty === d ? "bg-[#ff5c28] text-[#0b0d12]" : "text-slate-400 hover:text-white"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 text-sm font-bold text-white text-center">
        <span>
          {winner === "draw"
            ? "It's a draw!"
            : winner
            ? `${winnerName} wins!`
            : mySlot === turn
            ? "Your turn — tap a column"
            : `${activePlayerName}'s turn`}
        </span>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/5 text-[#8b95a7]">
          {rows}×{cols}
        </span>
      </div>

      <div className="w-full fumik-panel rounded-3xl p-2 sm:p-3.5 shadow-2xl no-select">
        <div
          className="grid gap-1 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              const val = board[r]?.[c] || 0;
              const isWin = winSet.has(`${r}-${c}`);
              const isHover = hoverCol === c && canPlay && val === 0;
              const style = SLOT_COLORS[val];
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleCol(c)}
                  onMouseEnter={() => setHoverCol(c)}
                  onMouseLeave={() => setHoverCol(null)}
                  className={`aspect-square rounded-full transition-all duration-150 ${
                    val > 0 && style
                      ? style.disc
                      : isHover
                      ? "bg-[#0a0e16] ring-2 ring-[#ff5c28]/55"
                      : "bg-[#0a0e16]"
                  } ${isWin ? "ring-4 ring-white scale-105" : ""}`}
                  aria-label={`Column ${c + 1}`}
                />
              );
            })
          )}
        </div>
      </div>

      {(isOver || mode === "bot") && (
        <button
          onClick={mode === "bot" ? resetBot : onRematch}
          className="px-5 py-2.5 rounded-xl fumik-btn-primary text-xs sm:text-sm flex items-center gap-2 shadow-lg"
        >
          <RotateCcw className="w-4 h-4" /> {isOver ? "Play Again" : "Restart"}
        </button>
      )}
    </div>
  );
}
