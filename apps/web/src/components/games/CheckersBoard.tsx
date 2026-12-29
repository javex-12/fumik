"use client";

import { useState } from "react";
import { Crown, RotateCcw } from "lucide-react";
import type { Player } from "@fumik/shared/types";

interface CheckersProps {
  state: any;
  players: Player[];
  myUserId: string;
  onMove: (fromR: number, fromC: number, toR: number, toC: number) => void;
  onRematch: () => void;
}

export default function CheckersBoard({ state, players, myUserId, onMove, onRematch }: CheckersProps) {
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);

  if (!state) return null;
  const board: number[][] = state.board;
  const mySide: 1 | 2 | "spectator" =
    state.redUserId === myUserId ? 1 : state.blackUserId === myUserId ? 2 : "spectator";
  const isMyTurn = state.status === "playing" && mySide === state.turn;

  const isMine = (piece: number) =>
    mySide === 1 ? piece === 1 || piece === 3 : mySide === 2 ? piece === 2 || piece === 4 : false;

  const handleCell = (r: number, c: number) => {
    if (!isMyTurn) return;
    const piece = board[r][c];
    if (selected) {
      if (selected.r === r && selected.c === c) {
        setSelected(null);
        return;
      }
      if (piece === 0) {
        onMove(selected.r, selected.c, r, c);
        setSelected(null);
        return;
      }
    }
    if (isMine(piece)) {
      setSelected({ r, c });
    }
  };

  const redPlayer = players.find((p) => p.userId === state.redUserId)?.name || "Red";
  const blackPlayer = players.find((p) => p.userId === state.blackUserId)?.name || "Black";

  return (
    <div className="w-full max-w-[540px] mx-auto flex flex-col items-center gap-3">
      <div className="w-full flex items-center justify-between gap-2">
        <div
          className={`flex-1 flex items-center justify-between px-3 py-2 rounded-xl border ${
            state.turn === 1 && state.status === "playing"
              ? "bg-rose-500/15 border-rose-500/40"
              : "bg-white/[0.03] border-white/5"
          }`}
        >
          <span className="text-xs font-semibold text-white truncate flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500" /> {redPlayer}
          </span>
          <span className="text-xs font-mono text-slate-300">{state.counts?.red ?? 12}</span>
        </div>
        <div
          className={`flex-1 flex items-center justify-between px-3 py-2 rounded-xl border ${
            state.turn === 2 && state.status === "playing"
              ? "bg-slate-200/15 border-slate-300/40"
              : "bg-white/[0.03] border-white/5"
          }`}
        >
          <span className="text-xs font-semibold text-white truncate flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-slate-800 border border-slate-400" /> {blackPlayer}
          </span>
          <span className="text-xs font-mono text-slate-300">{state.counts?.black ?? 12}</span>
        </div>
      </div>

      <div className="text-sm font-bold text-white text-center">
        {state.status === "won"
          ? `${state.winner === 1 ? redPlayer : blackPlayer} wins!`
          : state.mustContinueFrom && isMyTurn
          ? "Multi-jump! Capture again."
          : isMyTurn
          ? "Your turn"
          : `${state.turn === 1 ? redPlayer : blackPlayer}'s turn`}
      </div>

      <div className="w-full aspect-square rounded-2xl overflow-hidden border border-white/10 shadow-2xl no-select grid grid-cols-8 grid-rows-8">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSel = selected?.r === r && selected?.c === c;
            const isRed = piece === 1 || piece === 3;
            const isBlack = piece === 2 || piece === 4;
            const isKing = piece === 3 || piece === 4;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCell(r, c)}
                className={`relative flex items-center justify-center transition ${
                  isDark ? "bg-[#2a3342]" : "bg-[#cfd5df]"
                } ${isSel ? "!bg-emerald-500/60" : ""}`}
              >
                {(isRed || isBlack) && (
                  <span
                    className={`w-[76%] h-[76%] rounded-full flex items-center justify-center shadow-lg border-2 transition-transform ${
                      isRed
                        ? "bg-gradient-to-br from-rose-400 to-rose-700 border-rose-200/70"
                        : "bg-gradient-to-br from-slate-600 to-slate-950 border-slate-400/70"
                    } ${isSel ? "scale-110" : ""}`}
                  >
                    {isKing && <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {state.status === "won" && (
        <button
          onClick={onRematch}
          className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs flex items-center gap-2 transition"
        >
          <RotateCcw className="w-4 h-4" /> Rematch
        </button>
      )}
    </div>
  );
}
