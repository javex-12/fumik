import type { Player } from '@fumik/shared/types';

export type CheckersPiece = 0 | 1 | 2 | 3 | 4; // 1=red, 2=black, 3=red king, 4=black king

export interface CheckersState {
  board: CheckersPiece[][];
  turn: 1 | 2;
  redUserId: string;
  blackUserId: string;
  mustContinueFrom: { r: number; c: number } | null;
  status: 'playing' | 'won';
  winner: 1 | 2 | null;
  lastMove: { from: [number, number]; to: [number, number] } | null;
  counts: { red: number; black: number };
}

function createInitialBoard(): CheckersPiece[][] {
  const board: CheckersPiece[][] = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) board[r][c] = 2; // black top
    }
  }
  for (let r = 5; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) board[r][c] = 1; // red bottom
    }
  }
  return board;
}

const isOwner = (piece: CheckersPiece, side: 1 | 2) =>
  side === 1 ? piece === 1 || piece === 3 : piece === 2 || piece === 4;
const isKing = (piece: CheckersPiece) => piece === 3 || piece === 4;

function getPieceDirs(piece: CheckersPiece): [number, number][] {
  if (isKing(piece)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  if (piece === 1) return [[-1, -1], [-1, 1]];
  if (piece === 2) return [[1, -1], [1, 1]];
  return [];
}

function getCapturesFrom(board: CheckersPiece[][], r: number, c: number, side: 1 | 2) {
  const piece = board[r][c];
  const jumps: { toR: number; toC: number; midR: number; midC: number }[] = [];
  for (const [dr, dc] of getPieceDirs(piece)) {
    const midR = r + dr;
    const midC = c + dc;
    const toR = r + dr * 2;
    const toC = c + dc * 2;
    if (
      toR >= 0 && toR < 8 && toC >= 0 && toC < 8 &&
      board[toR][toC] === 0 &&
      board[midR][midC] !== 0 &&
      !isOwner(board[midR][midC], side)
    ) {
      jumps.push({ toR, toC, midR, midC });
    }
  }
  return jumps;
}

function sideHasAnyCapture(board: CheckersPiece[][], side: 1 | 2): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (isOwner(board[r][c], side) && getCapturesFrom(board, r, c, side).length > 0) {
        return true;
      }
    }
  }
  return false;
}

function countPieces(board: CheckersPiece[][]) {
  let red = 0;
  let black = 0;
  for (const row of board) {
    for (const p of row) {
      if (isOwner(p, 1)) red++;
      if (isOwner(p, 2)) black++;
    }
  }
  return { red, black };
}

export function initCheckersState(players: Player[]): CheckersState {
  const active = players.filter((p) => p.isConnected).slice(0, 2);
  return {
    board: createInitialBoard(),
    turn: 1,
    redUserId: active[0]?.userId ?? players[0]?.userId ?? '',
    blackUserId: active[1]?.userId ?? players[1]?.userId ?? '',
    mustContinueFrom: null,
    status: 'playing',
    winner: null,
    lastMove: null,
    counts: { red: 12, black: 12 },
  };
}

export function applyCheckersInput(
  state: CheckersState,
  userId: string,
  input: any
): { state: CheckersState; changed: boolean; error?: string; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };
  const side: 1 | 2 | null =
    state.redUserId === userId ? 1 : state.blackUserId === userId ? 2 : null;
  if (!side) return { state, changed: false, error: 'You are spectating.' };
  if (side !== state.turn) return { state, changed: false, error: 'Not your turn.' };

  const fromR = Number(input?.fromR);
  const fromC = Number(input?.fromC);
  const toR = Number(input?.toR);
  const toC = Number(input?.toC);
  if ([fromR, fromC, toR, toC].some((v) => !Number.isInteger(v) || v < 0 || v > 7)) {
    return { state, changed: false, error: 'Invalid coordinates.' };
  }

  if (state.mustContinueFrom && (fromR !== state.mustContinueFrom.r || fromC !== state.mustContinueFrom.c)) {
    return { state, changed: false, error: 'Must continue jumping with the same piece.' };
  }

  const piece = state.board[fromR][fromC];
  if (!isOwner(piece, side) || state.board[toR][toC] !== 0) {
    return { state, changed: false, error: 'Illegal move.' };
  }

  const mustCapture = sideHasAnyCapture(state.board, side);
  const captures = getCapturesFrom(state.board, fromR, fromC, side);
  const chosenCapture = captures.find((j) => j.toR === toR && j.toC === toC);

  const board = state.board.map((r) => [...r]);

  if (chosenCapture) {
    board[fromR][fromC] = 0;
    board[chosenCapture.midR][chosenCapture.midC] = 0;
    let placed: CheckersPiece = piece;
    let promoted = false;
    if (side === 1 && toR === 0 && piece === 1) { placed = 3; promoted = true; }
    if (side === 2 && toR === 7 && piece === 2) { placed = 4; promoted = true; }
    board[toR][toC] = placed;

    const counts = countPieces(board);
    if (counts.red === 0 || counts.black === 0) {
      const winner: 1 | 2 = counts.red === 0 ? 2 : 1;
      return {
        state: { ...state, board, counts, status: 'won', winner, mustContinueFrom: null, lastMove: { from: [fromR, fromC], to: [toR, toC] } },
        changed: true,
        gameOver: true,
        winnerUserId: winner === 1 ? state.redUserId : state.blackUserId,
      };
    }

    const followUp = !promoted && getCapturesFrom(board, toR, toC, side).length > 0;
    return {
      state: {
        ...state,
        board,
        counts,
        turn: followUp ? side : side === 1 ? 2 : 1,
        mustContinueFrom: followUp ? { r: toR, c: toC } : null,
        lastMove: { from: [fromR, fromC], to: [toR, toC] },
      },
      changed: true,
    };
  }

  if (mustCapture) {
    return { state, changed: false, error: 'A capture is available — you must jump!' };
  }

  const dirs = getPieceDirs(piece);
  const validSimple = dirs.some(([dr, dc]) => fromR + dr === toR && fromC + dc === toC);
  if (!validSimple) {
    return { state, changed: false, error: 'Illegal move.' };
  }

  board[fromR][fromC] = 0;
  let placed: CheckersPiece = piece;
  if (side === 1 && toR === 0 && piece === 1) placed = 3;
  if (side === 2 && toR === 7 && piece === 2) placed = 4;
  board[toR][toC] = placed;

  return {
    state: {
      ...state,
      board,
      turn: side === 1 ? 2 : 1,
      mustContinueFrom: null,
      lastMove: { from: [fromR, fromC], to: [toR, toC] },
    },
    changed: true,
  };
}
