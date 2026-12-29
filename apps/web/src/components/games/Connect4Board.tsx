"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Cpu } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { findBestConnect4Col, type C4Difficulty } from "@/lib/ai/connect4AI";

const ROWS = 6;
const COLS = 7;

type Cell = 0 | 1 | 2;

function createBoard(): Cell[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function dropInCol(board: Cell[][], col: number, color: 1 | 2) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) {
      const next = board.map((row) => [...row]);
      next[r][col] = color;
      return { board: next, row: r };
    }
  }
  return null;
}

function findWin(board: Cell[][], row: number, col: number, color: 1 | 2): [number, number][] | null {
  const dirs: [number, number][] = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const cells: [number, number][] = [[row, col]];
    for (const s of [1, -1]) {
      let r = row + dr * s;
      let c = col + dc * s;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === color) {
        cells.push([r, c]);
        r += dr * s;
        c += dc * s;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

function pickBotCol(board: Cell[][]): number {
  const valid = Array.from({ length: COLS }, (_, c) => c).filter((c) => board[0][c] === 0);
  // 1. Take winning move
  for (const c of valid) {
    const res = dropInCol(board, c, 2);
    if (res && findWin(res.board, res.row, c, 2)) return c;
  }
  // 2. Block player win
  for (const c of valid) {
    const res = dropInCol(board, c, 1);
    if (res && findWin(res.board, res.row, c, 1)) return c;
  }
  // 3. Prefer center
  const centerOrder = [3, 2, 4, 1, 5, 0, 6];
  for (const c of centerOrder) {
    if (valid.includes(c)) return c;
  }
  return valid[0] ?? 0;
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
  const [localBoard, setLocalBoard] = useState<Cell[][]>(createBoard);
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [localWinner, setLocalWinner] = useState<1 | 2 | "draw" | null>(null);
  const [localWinCells, setLocalWinCells] = useState<[number, number][]>([]);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<C4Difficulty>("hard");

  const board: Cell[][] = mode === "online" ? state?.board || createBoard() : localBoard;
  const turn: 1 | 2 = mode === "online" ? state?.turn || 1 : localTurn;
  const winner = mode === "online" ? state?.winner : localWinner;
  const winCells: [number, number][] = mode === "online" ? state?.winCells || [] : localWinCells;
  const isOver = winner !== null && winner !== undefined;

  const mySlot: 1 | 2 | "spectator" =
    mode === "bot"
      ? 1
      : state?.player1UserId === myUserId
      ? 1
      : state?.player2UserId === myUserId
      ? 2
      : "spectator";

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
    if (!canPlay) return;
    if (board[0][col] !== 0) return;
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
    setLocalBoard(createBoard());
    setLocalTurn(1);
    setLocalWinner(null);
    setLocalWinCells([]);
  };

  const p1Name = mode === "bot" ? "You" : players.find((p) => p.userId === state?.player1UserId)?.name || "Player 1";
  const p2Name = mode === "bot" ? "Fumik Bot" : players.find((p) => p.userId === state?.player2UserId)?.name || "Player 2";
  const winSet = new Set(winCells.map(([r, c]) => `${r}-${c}`));

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between gap-3">
        <div
          className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-xl border transition ${
            turn === 1 && !isOver ? "bg-[#ff5c28]/15 border-[#ff5c28]/50" : "bg-white/[0.03] border-white/5"
          }`}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-[#ff5c28] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-white truncate">{p1Name}</span>
        </div>

        <div
          className={`flex-1 flex items-center justify-end gap-2 px-3 py-2 rounded-xl border transition ${
            turn === 2 && !isOver ? "bg-slate-200/15 border-slate-200/45" : "bg-white/[0.03] border-white/5"
          }`}
        >
          <span className="text-xs sm:text-sm font-semibold text-white truncate">{p2Name}</span>
          <span className="w-3.5 h-3.5 rounded-full bg-slate-200 shrink-0" />
        </div>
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

      <div className="text-sm font-bold text-white text-center">
        {winner === "draw"
          ? "It's a draw!"
          : winner === 1
          ? `${p1Name} wins!`
          : winner === 2
          ? `${p2Name} wins!`
          : mySlot === turn
          ? "Your turn — tap a column"
          : `${turn === 1 ? p1Name : p2Name}'s turn`}
      </div>

      <div className="w-full rounded-3xl bg-[#141a26] border border-white/10 p-2.5 sm:p-4 shadow-2xl no-select">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {Array.from({ length: ROWS }).map((_, r) =>
            Array.from({ length: COLS }).map((__, c) => {
              const val = board[r][c];
              const isWin = winSet.has(`${r}-${c}`);
              const isHover = hoverCol === c && canPlay && val === 0;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleCol(c)}
                  onMouseEnter={() => setHoverCol(c)}
                  onMouseLeave={() => setHoverCol(null)}
                  className={`aspect-square rounded-full transition-all duration-200 relative ${
                    val === 1
                      ? "bg-[#ff5c28] shadow-[inset_0_-3px_0_rgba(0,0,0,0.25)]"
                      : val === 2
                      ? "bg-slate-200 shadow-[inset_0_-3px_0_rgba(0,0,0,0.2)]"
                      : isHover
                      ? "bg-[#0a0e16] ring-2 ring-[#ff5c28]/50"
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
