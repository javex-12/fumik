"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Flag, Handshake, RotateCcw, RefreshCw, Cpu } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { findBestChessMove, type AIDifficulty } from "@/lib/ai/chessAI";

const PIECE_UNICODE: Record<string, string> = {
  wp: "♙", wn: "♘", wb: "♗", wr: "♖", wq: "♕", wk: "♔",
  bp: "♟", bn: "♞", bb: "♝", br: "♜", bq: "♛", bk: "♚",
};

function formatClock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

interface ChessBoardProps {
  mode: "online" | "bot";
  state?: any;
  players?: Player[];
  myUserId?: string;
  onMove?: (from: string, to: string, promotion?: string) => void;
  onAction?: (action: "resign" | "offer_draw" | "accept_draw" | "decline_draw") => void;
  onRematch?: () => void;
}

export default function ChessBoard({
  mode,
  state,
  players = [],
  myUserId = "",
  onMove,
  onAction,
  onRematch,
}: ChessBoardProps) {
  const [localChess, setLocalChess] = useState(() => new Chess());
  const [localLastMove, setLocalLastMove] = useState<{ from: string; to: string } | null>(null);
  const [localHistory, setLocalHistory] = useState<string[]>([]);
  const [localCaptured, setLocalCaptured] = useState<{ w: string[]; b: string[] }>({ w: [], b: [] });
  const [selected, setSelected] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [displayClocks, setDisplayClocks] = useState<{ w: number; b: number }>({ w: 0, b: 0 });
  const [difficulty, setDifficulty] = useState<AIDifficulty>("hard");
  const [evalHint, setEvalHint] = useState<number>(0);

  const fen = mode === "online" ? state?.fen || new Chess().fen() : localChess.fen();
  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = chess.turn();
  const lastMove = mode === "online" ? state?.lastMove : localLastMove;
  const history: string[] = mode === "online" ? state?.history || [] : localHistory;
  const captured = mode === "online" ? state?.captured || { w: [], b: [] } : localCaptured;

  const myColor: "w" | "b" | "spectator" = useMemo(() => {
    if (mode === "bot") return "w";
    if (!state) return "spectator";
    if (state.whiteUserId === myUserId) return "w";
    if (state.blackUserId === myUserId) return "b";
    return "spectator";
  }, [mode, state, myUserId]);

  useEffect(() => {
    if (myColor === "b") setFlipped(true);
    else setFlipped(false);
  }, [myColor]);

  // Smooth ticking clocks for online timed matches
  useEffect(() => {
    if (mode !== "online" || !state || !state.timeControlMs) return;
    const sync = () => {
      if (state.status !== "playing") {
        setDisplayClocks(state.clocks);
        return;
      }
      const elapsed = Date.now() - (state.lastTickAt || Date.now());
      setDisplayClocks({
        w: state.turn === "w" ? Math.max(0, state.clocks.w - elapsed) : state.clocks.w,
        b: state.turn === "b" ? Math.max(0, state.clocks.b - elapsed) : state.clocks.b,
      });
    };
    sync();
    const id = window.setInterval(sync, 250);
    return () => window.clearInterval(id);
  }, [mode, state]);

  // Smart Alpha-Beta Bot reply
  useEffect(() => {
    if (mode !== "bot") return;
    if (chess.isGameOver() || chess.turn() !== "b") return;
    const t = window.setTimeout(() => {
      const bot = findBestChessMove(chess.fen(), difficulty);
      if (bot) {
        setEvalHint(bot.evalScore);
        const next = new Chess(chess.fen());
        const mv = next.move({ from: bot.from, to: bot.to, promotion: bot.promotion });
        if (mv) {
          setLocalChess(next);
          setLocalLastMove({ from: mv.from, to: mv.to });
          setLocalHistory((h) => [...h, mv.san]);
          if (mv.captured) {
            setLocalCaptured((c) => ({ ...c, b: [...c.b, mv.captured!] }));
          }
        }
      }
    }, 280);
    return () => window.clearTimeout(t);
  }, [mode, chess, difficulty]);

  const legalTargets = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(chess.moves({ square: selected, verbose: true }).map((m) => m.to));
  }, [chess, selected]);

  const canInteract =
    (mode === "bot" && !chess.isGameOver() && turn === "w") ||
    (mode === "online" && state?.status === "playing" && myColor === turn);

  const commitMove = (from: Square, to: Square, promotion = "q") => {
    if (mode === "bot") {
      const next = new Chess(chess.fen());
      try {
        const mv = next.move({ from, to, promotion });
        if (!mv) return;
        setLocalChess(next);
        setLocalLastMove({ from: mv.from, to: mv.to });
        setLocalHistory((h) => [...h, mv.san]);
        if (mv.captured) {
          setLocalCaptured((c) => ({ ...c, w: [...c.w, mv.captured!] }));
        }
      } catch {
        // invalid
      }
    } else {
      onMove?.(from, to, promotion);
    }
    setSelected(null);
    setPendingPromo(null);
  };

  const handleSquareClick = (sq: Square) => {
    if (!canInteract) return;
    const piece = chess.get(sq);

    if (selected) {
      if (selected === sq) {
        setSelected(null);
        return;
      }
      if (legalTargets.has(sq)) {
        const movingPiece = chess.get(selected);
        const isPromo =
          movingPiece?.type === "p" &&
          ((movingPiece.color === "w" && sq[1] === "8") ||
            (movingPiece.color === "b" && sq[1] === "1"));
        if (isPromo) {
          setPendingPromo({ from: selected, to: sq });
          return;
        }
        commitMove(selected, sq);
        return;
      }
    }

    if (piece && piece.color === (mode === "bot" ? "w" : myColor)) {
      setSelected(sq);
    } else {
      setSelected(null);
    }
  };

  const files = flipped ? ["h", "g", "f", "e", "d", "c", "b", "a"] : ["a", "b", "c", "d", "e", "f", "g", "h"];
  const ranks = flipped ? ["1", "2", "3", "4", "5", "6", "7", "8"] : ["8", "7", "6", "5", "4", "3", "2", "1"];

  const whitePlayer = players.find((p) => p.userId === state?.whiteUserId);
  const blackPlayer = players.find((p) => p.userId === state?.blackUserId);
  const topColor: "w" | "b" = flipped ? "w" : "b";
  const bottomColor: "w" | "b" = flipped ? "b" : "w";

  const isGameOver = mode === "bot" ? chess.isGameOver() : state?.status !== "playing";
  const statusText = useMemo(() => {
    if (mode === "bot") {
      if (chess.isCheckmate()) return chess.turn() === "w" ? "Bot wins by checkmate" : "You win by checkmate!";
      if (chess.isDraw()) return "Draw!";
      if (chess.inCheck()) return "Check!";
      return chess.turn() === "w" ? "Your move (White)" : "Bot is thinking...";
    }
    if (!state) return "";
    if (state.status === "checkmate") return `${state.winner === "w" ? "White" : "Black"} wins by checkmate!`;
    if (state.status === "timeout") return `${state.winner === "w" ? "White" : "Black"} wins on time!`;
    if (state.status === "resigned") return `${state.winner === "w" ? "White" : "Black"} wins by resignation`;
    if (state.status === "draw" || state.status === "stalemate") return "Game drawn";
    if (state.inCheck) return `${state.turn === "w" ? "White" : "Black"} is in check!`;
    return state.turn === myColor ? "Your turn" : "Opponent's turn";
  }, [mode, chess, state, myColor]);

  const resetBot = () => {
    setLocalChess(new Chess());
    setLocalLastMove(null);
    setLocalHistory([]);
    setLocalCaptured({ w: [], b: [] });
    setSelected(null);
  };

  const renderBar = (color: "w" | "b") => {
    const label =
      mode === "bot"
        ? color === "w"
          ? "You (White)"
          : "Fumik Bot (Black)"
        : color === "w"
        ? whitePlayer?.name || "White"
        : blackPlayer?.name || "Black";
    const active = turn === color && !isGameOver;
    const caps = captured[color] || [];

    return (
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition ${
          active
            ? "bg-[#ff5c28]/15 border-[#ff5c28]/45"
            : "bg-white/[0.03] border-white/5"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
              color === "w" ? "bg-slate-100 border-slate-400" : "bg-slate-900 border-slate-500"
            }`}
          />
          <span className="text-xs sm:text-sm font-semibold text-white truncate">{label}</span>
          {caps.length > 0 && (
            <span className="text-xs text-slate-400 truncate hidden sm:inline">
              {caps.map((p: string) => PIECE_UNICODE[`${color === "w" ? "b" : "w"}${p}`]).join("")}
            </span>
          )}
        </div>
        {mode === "online" && state?.timeControlMs > 0 && (
          <span
            className={`font-mono text-xs sm:text-sm font-bold px-2.5 py-1 rounded-lg ${
              active ? "bg-[#ff5c28] text-[#0b0d12]" : "bg-black/40 text-slate-300"
            }`}
          >
            {formatClock(displayClocks[color])}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_270px] gap-4 lg:gap-6 items-start">
      <div className="flex flex-col gap-2.5 w-full max-w-[580px] mx-auto">
        {renderBar(topColor)}

        <div className="relative aspect-square w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl no-select">
          <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
            {ranks.map((rank, rIdx) =>
              files.map((file, fIdx) => {
                const sq = `${file}${rank}` as Square;
                const isLight = (rIdx + fIdx) % 2 === 0;
                const piece = chess.get(sq);
                const isSel = selected === sq;
                const isTarget = legalTargets.has(sq);
                const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
                const isKingInCheck =
                  chess.inCheck() && piece?.type === "k" && piece.color === chess.turn();

                return (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => handleSquareClick(sq)}
                    className={`relative flex items-center justify-center w-full h-full transition-colors ${
                      isLight ? "bg-[#222a3a]" : "bg-[#111622]"
                    } ${isLast ? "!bg-[#ff5c28]/35" : ""} ${isSel ? "!bg-[#ff5c28]/60" : ""} ${
                      isKingInCheck ? "!bg-rose-500/75" : ""
                    }`}
                    aria-label={sq}
                  >
                    {fIdx === 0 && (
                      <span
                        className={`absolute top-0.5 left-1 text-[9px] font-bold pointer-events-none ${
                          isLight ? "text-[#64748b]" : "text-[#475569]"
                        }`}
                      >
                        {rank}
                      </span>
                    )}
                    {rIdx === 7 && (
                      <span
                        className={`absolute bottom-0.5 right-1 text-[9px] font-bold pointer-events-none ${
                          isLight ? "text-[#64748b]" : "text-[#475569]"
                        }`}
                      >
                        {file}
                      </span>
                    )}

                    {isTarget && !piece && (
                      <span className="w-[24%] h-[24%] rounded-full bg-[#ff5c28]/70 pointer-events-none" />
                    )}
                    {isTarget && piece && (
                      <span className="absolute inset-1 rounded-full border-4 border-[#ff5c28]/70 pointer-events-none" />
                    )}

                    {piece && (
                      <span
                        className={`text-[clamp(1.6rem,7vw,3.6rem)] leading-none select-none pointer-events-none ${
                          piece.color === "w"
                            ? "text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.65)]"
                            : "text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.3)]"
                        }`}
                      >
                        {PIECE_UNICODE[`${piece.color}${piece.type}`]}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {pendingPromo && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-20">
              <div className="bg-[#111520] border border-white/15 rounded-2xl p-4 space-y-3 text-center">
                <p className="text-xs font-semibold text-slate-300">Promote pawn to:</p>
                <div className="flex gap-2">
                  {(["q", "r", "b", "n"] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => commitMove(pendingPromo.from, pendingPromo.to, p)}
                      className="w-12 h-12 rounded-xl bg-white/10 hover:bg-emerald-500 hover:text-slate-950 text-3xl flex items-center justify-center transition"
                    >
                      {PIECE_UNICODE[`${turn}${p}`]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {renderBar(bottomColor)}
      </div>

      {/* Side Panel */}
      <div className="surface-card rounded-2xl p-4 space-y-4 w-full">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Status</div>
          <div className="text-sm font-bold text-white">{statusText}</div>
        </div>

        {mode === "bot" && (
          <div className="space-y-2 pt-1 border-t border-white/[0.06]">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#8b95a7]">
              <span className="flex items-center gap-1"><Cpu className="w-3 h-3 text-[#ff5c28]" /> AI Strength</span>
              <span className="font-mono text-[#ff5c28]">{evalHint > 0 ? `+${(evalHint / 100).toFixed(1)}` : (evalHint / 100).toFixed(1)}</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(["easy", "medium", "hard", "master"] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`py-1.5 rounded-lg text-[10px] font-bold capitalize transition ${
                    difficulty === d ? "bg-[#ff5c28] text-[#0b0d12]" : "bg-white/5 text-slate-400 hover:text-white"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "online" && state?.drawOfferBy && state.drawOfferBy !== myColor && !isGameOver && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 p-3 space-y-2">
            <p className="text-xs text-amber-200 font-medium">Opponent offered a draw</p>
            <div className="flex gap-2">
              <button
                onClick={() => onAction?.("accept_draw")}
                className="flex-1 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold"
              >
                Accept
              </button>
              <button
                onClick={() => onAction?.("decline_draw")}
                className="flex-1 py-1.5 rounded-lg bg-white/10 text-white text-xs font-semibold"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFlipped((f) => !f)}
            className="flex-1 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Flip
          </button>

          {mode === "bot" ? (
            <button
              onClick={resetBot}
              className="flex-1 py-2 px-3 rounded-xl fumik-btn-primary text-xs flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> New Game
            </button>
          ) : isGameOver ? (
            <button
              onClick={onRematch}
              className="flex-1 py-2 px-3 rounded-xl fumik-btn-primary text-xs flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Rematch
            </button>
          ) : (
            myColor !== "spectator" && (
              <>
                <button
                  onClick={() => onAction?.("offer_draw")}
                  className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
                >
                  <Handshake className="w-3.5 h-3.5" /> Draw
                </button>
                <button
                  onClick={() => onAction?.("resign")}
                  className="py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-xs font-semibold text-rose-300 flex items-center gap-1.5 transition"
                >
                  <Flag className="w-3.5 h-3.5" /> Resign
                </button>
              </>
            )
          )}
        </div>

        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            Moves ({history.length})
          </div>
          <div className="max-h-48 overflow-y-auto scrollbar-thin grid grid-cols-2 gap-1 font-mono text-xs">
            {history.length === 0 ? (
              <span className="col-span-2 text-slate-600 text-[11px]">No moves yet</span>
            ) : (
              history.map((san, idx) => (
                <div
                  key={`${idx}-${san}`}
                  className="px-2 py-1 rounded-md bg-white/[0.03] text-slate-300 flex gap-1.5"
                >
                  <span className="text-slate-600">{idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}.` : "…"}</span>
                  <span>{san}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
