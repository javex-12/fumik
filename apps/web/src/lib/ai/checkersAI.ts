export type ChPiece = 0 | 1 | 2 | 3 | 4; // 1=red, 2=bot(white/slate), 3=redK, 4=botK
export type ChMove = { fromR: number; fromC: number; toR: number; toC: number; midR?: number; midC?: number };

const isOwner = (p: ChPiece, s: 1 | 2) => (s === 1 ? p === 1 || p === 3 : p === 2 || p === 4);
const isKing = (p: ChPiece) => p === 3 || p === 4;

function dirs(p: ChPiece): [number, number][] {
  if (isKing(p)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  if (p === 1) return [[-1, -1], [-1, 1]];
  if (p === 2) return [[1, -1], [1, 1]];
  return [];
}

export function getCheckersMoves(board: ChPiece[][], side: 1 | 2): ChMove[] {
  const captures: ChMove[] = [];
  const simples: ChMove[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!isOwner(p, side)) continue;
      for (const [dr, dc] of dirs(p)) {
        const mr = r + dr;
        const mc = c + dc;
        const tr = r + dr * 2;
        const tc = c + dc * 2;
        if (
          tr >= 0 && tr < 8 && tc >= 0 && tc < 8 &&
          board[tr][tc] === 0 &&
          board[mr][mc] !== 0 &&
          !isOwner(board[mr][mc], side)
        ) {
          captures.push({ fromR: r, fromC: c, toR: tr, toC: tc, midR: mr, midC: mc });
        } else if (mr >= 0 && mr < 8 && mc >= 0 && mc < 8 && board[mr][mc] === 0) {
          simples.push({ fromR: r, fromC: c, toR: mr, toC: mc });
        }
      }
    }
  }
  return captures.length ? captures : simples;
}

export function applyChMove(board: ChPiece[][], move: ChMove): { board: ChPiece[][]; promoted: boolean } {
  const next = board.map((r) => [...r]);
  const piece = next[move.fromR][move.fromC];
  next[move.fromR][move.fromC] = 0;
  if (move.midR !== undefined && move.midC !== undefined) {
    next[move.midR][move.midC] = 0;
  }
  let placed: ChPiece = piece;
  let promoted = false;
  if (piece === 1 && move.toR === 0) { placed = 3; promoted = true; }
  if (piece === 2 && move.toR === 7) { placed = 4; promoted = true; }
  next[move.toR][move.toC] = placed;
  return { board: next, promoted };
}

function evaluateCheckers(board: ChPiece[][]): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p === 2) score += 100 + r * 6;
      else if (p === 4) score += 185;
      else if (p === 1) score -= 100 + (7 - r) * 6;
      else if (p === 3) score -= 185;
    }
  }
  return score;
}

function alphabeta(board: ChPiece[][], depth: number, alpha: number, beta: number, maximizing: boolean): number {
  const moves = getCheckersMoves(board, maximizing ? 2 : 1);
  if (!moves.length) return maximizing ? -10000 - depth : 10000 + depth;
  if (depth === 0) return evaluateCheckers(board);

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const { board: next } = applyChMove(board, m);
      best = Math.max(best, alphabeta(next, depth - 1, alpha, beta, false));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const { board: next } = applyChMove(board, m);
      best = Math.min(best, alphabeta(next, depth - 1, alpha, beta, true));
      beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return best;
  }
}

export function findBestCheckersMove(board: ChPiece[][], depth = 4): ChMove | null {
  const moves = getCheckersMoves(board, 2);
  if (!moves.length) return null;
  let bestMove = moves[0];
  let bestVal = -Infinity;
  for (const m of moves) {
    const { board: next } = applyChMove(board, m);
    const val = alphabeta(next, depth - 1, -Infinity, Infinity, false) + Math.random() * 2;
    if (val > bestVal) {
      bestVal = val;
      bestMove = m;
    }
  }
  return bestMove;
}
