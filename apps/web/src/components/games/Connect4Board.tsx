"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { Player } from "@fumik/shared/types";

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
      const col = pickBotCol(localBoard);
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
    }, 400);
    return () => window.clearTimeout(t);
  }, [mode, isOver, localTurn, localBoard]);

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
            turn === 1 && !isOver ? "bg-rose-500/15 border-rose-500/50" : "bg-white/[0.03] border-white/5"
          }`}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-white truncate">{p1Name}</span>
        </div>

        <div
          className={`flex-1 flex items-center justify-end gap-2 px-3 py-2 rounded-xl border transition ${
            turn === 2 && !isOver ? "bg-amber-400/15 border-amber-400/50" : "bg-white/[0.03] border-white/5"
          }`}
        >
          <span className="text-xs sm:text-sm font-semibold text-white truncate">{p2Name}</span>
          <span className="w-3.5 h-3.5 rounded-full bg-amber-400 shrink-0" />
        </div>
      </div>

      <div className="text-sm font-bold text-center text-white">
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

      <div className="w-full rounded-3xl bg-[#162a5a] border border-blue-400/20 p-2.5 sm:p-4 shadow-2xl no-select">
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
                      ? "bg-gradient-to-br from-rose-400 to-rose-600 shadow-inner"
                      : val === 2
                      ? "bg-gradient-to-br from-amber-300 to-amber-500 shadow-inner"
                      : isHover
                      ? "bg-[#0d1938] ring-2 ring-white/30"
                      : "bg-[#091229]"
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
          className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 transition shadow-lg"
        >
          <RotateCcw className="w-4 h-4" /> {isOver ? "Play Again" : "Restart"}
        </button>
      )}
    </div>
  );
}
