import { Chess } from 'chess.js';
import type { Player } from '@fumik/shared/types';

export interface ChessState {
  fen: string;
  turn: 'w' | 'b';
  whiteUserId: string;
  blackUserId: string;
  history: string[];
  lastMove: { from: string; to: string } | null;
  status: 'playing' | 'checkmate' | 'stalemate' | 'draw' | 'resigned' | 'timeout';
  winner: 'w' | 'b' | 'draw' | null;
  inCheck: boolean;
  clocks: { w: number; b: number }; // milliseconds remaining
  timeControlMs: number;
  lastTickAt: number;
  drawOfferBy: 'w' | 'b' | null;
  captured: { w: string[]; b: string[] };
}

export function initChessState(players: Player[], timeControlMinutes = 5): ChessState {
  const active = players.filter((p) => p.isConnected).slice(0, 2);
  const shuffled = Math.random() > 0.5 ? active : [...active].reverse();
  const whiteUserId = shuffled[0]?.userId ?? players[0]?.userId ?? '';
  const blackUserId = shuffled[1]?.userId ?? players[1]?.userId ?? '';
  const timeControlMs = timeControlMinutes > 0 ? timeControlMinutes * 60 * 1000 : 0;

  return {
    fen: new Chess().fen(),
    turn: 'w',
    whiteUserId,
    blackUserId,
    history: [],
    lastMove: null,
    status: 'playing',
    winner: null,
    inCheck: false,
    clocks: { w: timeControlMs, b: timeControlMs },
    timeControlMs,
    lastTickAt: Date.now(),
    drawOfferBy: null,
    captured: { w: [], b: [] },
  };
}

export function applyChessInput(
  state: ChessState,
  userId: string,
  input: any
): { state: ChessState; changed: boolean; error?: string; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') {
    return { state, changed: false, error: 'Game is already over.' };
  }

  const playerColor: 'w' | 'b' | null =
    state.whiteUserId === userId ? 'w' : state.blackUserId === userId ? 'b' : null;
  if (!playerColor) {
    return { state, changed: false, error: 'You are spectating this match.' };
  }

  const now = Date.now();
  const next: ChessState = {
    ...state,
    clocks: { ...state.clocks },
    captured: { w: [...state.captured.w], b: [...state.captured.b] },
    history: [...state.history],
  };

  // Update active clock if timed
  if (next.timeControlMs > 0) {
    const elapsed = Math.max(0, now - next.lastTickAt);
    next.clocks[next.turn] = Math.max(0, next.clocks[next.turn] - elapsed);
    next.lastTickAt = now;
    if (next.clocks[next.turn] === 0) {
      next.status = 'timeout';
      next.winner = next.turn === 'w' ? 'b' : 'w';
      const winnerUserId = next.winner === 'w' ? next.whiteUserId : next.blackUserId;
      return { state: next, changed: true, gameOver: true, winnerUserId };
    }
  }

  if (input.action === 'resign') {
    next.status = 'resigned';
    next.winner = playerColor === 'w' ? 'b' : 'w';
    const winnerUserId = next.winner === 'w' ? next.whiteUserId : next.blackUserId;
    return { state: next, changed: true, gameOver: true, winnerUserId };
  }

  if (input.action === 'offer_draw') {
    next.drawOfferBy = playerColor;
    return { state: next, changed: true };
  }

  if (input.action === 'accept_draw' && next.drawOfferBy && next.drawOfferBy !== playerColor) {
    next.status = 'draw';
    next.winner = 'draw';
    next.drawOfferBy = null;
    return { state: next, changed: true, gameOver: true };
  }

  if (input.action === 'decline_draw') {
    next.drawOfferBy = null;
    return { state: next, changed: true };
  }

  if (input.action === 'move') {
    if (next.turn !== playerColor) {
      return { state, changed: false, error: 'Not your turn.' };
    }

    const chess = new Chess(next.fen);
    try {
      const move = chess.move({
        from: input.from,
        to: input.to,
        promotion: input.promotion || 'q',
      });
      if (!move) return { state, changed: false, error: 'Illegal move.' };

      if (move.captured) {
        next.captured[playerColor].push(move.captured);
      }

      next.fen = chess.fen();
      next.turn = chess.turn();
      next.history.push(move.san);
      next.lastMove = { from: move.from, to: move.to };
      next.inCheck = chess.inCheck();
      next.drawOfferBy = null;
      next.lastTickAt = now;

      if (chess.isCheckmate()) {
        next.status = 'checkmate';
        next.winner = playerColor;
        const winnerUserId = playerColor === 'w' ? next.whiteUserId : next.blackUserId;
        return { state: next, changed: true, gameOver: true, winnerUserId };
      }
      if (chess.isStalemate()) {
        next.status = 'stalemate';
        next.winner = 'draw';
        return { state: next, changed: true, gameOver: true };
      }
      if (chess.isDraw()) {
        next.status = 'draw';
        next.winner = 'draw';
        return { state: next, changed: true, gameOver: true };
      }

      return { state: next, changed: true };
    } catch {
      return { state, changed: false, error: 'Invalid move.' };
    }
  }

  return { state, changed: false };
}
