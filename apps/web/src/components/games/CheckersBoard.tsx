"use client";

import { useEffect, useMemo, useState } from "react";
import { Crown, RotateCcw, Cpu, AlertCircle } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import {
  applyChMove,
  findBestCheckersMove,
  getCheckersMoves,
  type ChPiece,
} from "@/lib/ai/checkersAI";

function initialCheckersBoard(): ChPiece[][] {
  const board: ChPiece[][] = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) board[r][c] = 2;
  for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) board[r][c] = 1;
  return board;
}

interface CheckersProps {
  mode?: "online" | "bot";
  state?: any;
  players?: Player[];
  myUserId?: string;
  onMove?: (fromR: number, fromC: number, toR: number, toC: number) => void;
  onRematch?: () => void;
}

export default function CheckersBoard({
  mode = "online",
  state,
  players = [],
  myUserId = "",
  onMove,
  onRematch,
}: CheckersProps) {
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [localBoard, setLocalBoard] = useState<ChPiece[][]>(initialCheckersBoard);
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [localWinner, setLocalWinner] = useState<1 | 2 | null>(null);
  const [depth, setDepth] = useState(4);

  const board: ChPiece[][] = mode === "bot" ? localBoard : state?.board || initialCheckersBoard();
  const turn: 1 | 2 = mode === "bot" ? localTurn : state?.turn || 1;
  const status = mode === "bot" ? (localWinner ? "won" : "playing") : state?.status || "playing";
  const winner = mode === "bot" ? localWinner : state?.winner;

  const mySide: 1 | 2 | "spectator" =
    mode === "bot"
      ? 1
      : state?.redUserId === myUserId
      ? 1
      : state?.blackUserId === myUserId
      ? 2
      : "spectator";
  const isMyTurn = status === "playing" && mySide === turn;

  const countPieces = (b: number[][]) => {
    let red = 0, black = 0;
    for (const row of b) for (const p of row) {
      if (p === 1 || p === 3) red++;
      if (p === 2 || p === 4) black++;
    }
    return { red, black };
  };

  // Compute all legal moves for the active player to highlight valid pieces & landing dots
  const legalMoves = useMemo(() => {
    if (!isMyTurn) return [];
    return getCheckersMoves(board, turn);
  }, [board, turn, isMyTurn]);

  const hasMandatoryCapture = useMemo(
    () => legalMoves.some((m) => m.midR !== undefined),
    [legalMoves]
  );

  const movablePieces = useMemo(
    () => new Set(legalMoves.map((m) => `${m.fromR}-${m.fromC}`)),
    [legalMoves]
  );

  const targetSquares = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(
      legalMoves
        .filter((m) => m.fromR === selected.r && m.fromC === selected.c)
        .map((m) => `${m.toR}-${m.toC}`)
    );
  }, [legalMoves, selected]);

  // If the current player has 0 legal moves in bot mode, opponent wins
  useEffect(() => {
    if (mode !== "bot" || status !== "playing") return;
    const moves = getCheckersMoves(localBoard, localTurn);
    if (moves.length === 0) {
      setLocalWinner(localTurn === 1 ? 2 : 1);
    }
  }, [mode, status, localBoard, localTurn]);

  useEffect(() => {
    if (mode !== "bot" || status !== "playing" || localTurn !== 2) return;
    const t = window.setTimeout(() => {
      const mv = findBestCheckersMove(localBoard, depth);
      if (!mv) { setLocalWinner(1); return; }
      const { board: next } = applyChMove(localBoard, mv);
      setLocalBoard(next);
      const c = countPieces(next);
      if (c.red === 0) setLocalWinner(2);
      else if (c.black === 0) setLocalWinner(1);
      else setLocalTurn(1);
    }, 320);
    return () => window.clearTimeout(t);
  }, [mode, status, localTurn, localBoard, depth]);

  const isMine = (piece: number) =>
    mySide === 1 ? piece === 1 || piece === 3 : mySide === 2 ? piece === 2 || piece === 4 : false;

  const handleCell = (r: number, c: number) => {
    if (!isMyTurn) return;
    const piece = board[r][c];
    setHint(null);

    if (selected) {
      if (selected.r === r && selected.c === c) {
        setSelected(null);
        return;
      }
      if (piece === 0) {
        const match = legalMoves.find(
          (m) => m.fromR === selected.r && m.fromC === selected.c && m.toR === r && m.toC === c
        );
        if (match) {
          if (mode === "bot") {
            const { board: next } = applyChMove(localBoard, match);
            setLocalBoard(next);
            const cnt = countPieces(next);
            if (cnt.black === 0) setLocalWinner(1);
            else if (cnt.red === 0) setLocalWinner(2);
            else setLocalTurn(2);
          } else {
            onMove?.(selected.r, selected.c, r, c);
          }
          setSelected(null);
          return;
        }
        if (hasMandatoryCapture) {
          setHint("A jump capture is mandatory — tap a glowing coral piece and its target dot.");
        }
      }
    }

    if (isMine(piece)) {
      if (!movablePieces.has(`${r}-${c}`)) {
        setHint(
          hasMandatoryCapture
            ? "Capture available! You must jump with one of the glowing pieces."
            : "That piece is blocked — pick another piece."
        );
        setSelected(null);
        return;
      }
      setSelected({ r, c });
    }
  };

  const resetBot = () => {
    setLocalBoard(initialCheckersBoard());
    setLocalTurn(1);
    setLocalWinner(null);
    setSelected(null);
    setHint(null);
  };

  const counts = countPieces(board);
  const redPlayer = mode === "bot" ? "You" : players.find((p) => p.userId === state?.redUserId)?.name || "Red";
  const blackPlayer = mode === "bot" ? "Fumik AI" : players.find((p) => p.userId === state?.blackUserId)?.name || "Black";

  return (
    <div className="w-full max-w-[540px] mx-auto flex flex-col items-center gap-3">
      {mode === "bot" && (
        <div className="flex items-center gap-1.5 bg-[#0f131c] border border-white/[0.08] p-1 rounded-xl">
          <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] flex items-center gap-1">
            <Cpu className="w-3 h-3 text-[#ff5c28]" /> AI
          </span>
          {[
            { label: "Easy", val: 2 },
            { label: "Hard", val: 4 },
            { label: "Master", val: 5 },
          ].map((opt) => (
            <button
              key={opt.val}
              onClick={() => setDepth(opt.val)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                depth === opt.val ? "bg-[#ff5c28] text-[#0b0d12]" : "text-slate-400 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      <div className="w-full flex items-center justify-between gap-2">
        <div
          className={`flex-1 flex items-center justify-between px-3 py-2 rounded-xl border ${
            turn === 1 && status === "playing"
              ? "bg-[#ff5c28]/15 border-[#ff5c28]/45"
              : "bg-white/[0.03] border-white/5"
          }`}
        >
          <span className="text-xs font-semibold text-white truncate flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#ff5c28]" /> {redPlayer}
          </span>
          <span className="text-xs font-mono text-slate-300">{counts.red}</span>
        </div>
        <div
          className={`flex-1 flex items-center justify-between px-3 py-2 rounded-xl border ${
            turn === 2 && status === "playing"
              ? "bg-slate-200/15 border-slate-300/40"
              : "bg-white/[0.03] border-white/5"
          }`}
        >
          <span className="text-xs font-semibold text-white truncate flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-slate-200" /> {blackPlayer}
          </span>
          <span className="text-xs font-mono text-slate-300">{counts.black}</span>
        </div>
      </div>

      <div className="text-sm font-bold text-white text-center">
        {status === "won"
          ? `${winner === 1 ? redPlayer : blackPlayer} wins!`
          : hasMandatoryCapture && isMyTurn
          ? "Jump capture required!"
          : isMyTurn
          ? "Your turn"
          : `${turn === 1 ? redPlayer : blackPlayer}'s turn`}
      </div>

      {hint && (
        <div className="w-full rounded-xl bg-[#ff5c28]/15 border border-[#ff5c28]/35 px-3 py-2 text-xs text-[#ffb096] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#ff5c28]" />
          <span>{hint}</span>
        </div>
      )}

      <div className="w-full aspect-square rounded-2xl overflow-hidden border border-white/10 shadow-2xl no-select grid grid-cols-8 grid-rows-8">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSel = selected?.r === r && selected?.c === c;
            const isTarget = targetSquares.has(`${r}-${c}`);
            const mustJumpHere = hasMandatoryCapture && movablePieces.has(`${r}-${c}`);
            const isRed = piece === 1 || piece === 3;
            const isBlack = piece === 2 || piece === 4;
            const isKing = piece === 3 || piece === 4;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCell(r, c)}
                className={`relative flex items-center justify-center transition ${
                  isDark ? "bg-[#111622]" : "bg-[#222a3a]"
                } ${isSel ? "!bg-[#ff5c28]/55" : ""}`}
              >
                {isTarget && (
                  <span className="w-[34%] h-[34%] rounded-full bg-[#18d88b] shadow-[0_0_12px_rgba(24,216,139,0.75)] pointer-events-none" />
                )}
                {(isRed || isBlack) && (
                  <span
                    className={`w-[76%] h-[76%] rounded-full flex items-center justify-center shadow-lg border-2 transition-transform ${
                      isRed ? "bg-[#ff5c28] border-[#ff9b7a]" : "bg-slate-200 border-white"
                    } ${isSel ? "scale-110" : ""} ${
                      mustJumpHere ? "ring-2 ring-[#18d88b] ring-offset-2 ring-offset-[#111622] animate-pulse" : ""
                    }`}
                  >
                    {isKing && <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-[#0b0d12]" />}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {(status === "won" || mode === "bot") && (
        <button
          onClick={mode === "bot" ? resetBot : onRematch}
          className="px-5 py-2.5 rounded-xl fumik-btn-primary text-xs flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> {status === "won" ? "Play Again" : "Restart"}
        </button>
      )}
    </div>
  );
}
