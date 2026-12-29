import type { Player } from '@fumik/shared/types';

export const C4_ROWS = 6;
export const C4_COLS = 7;

export interface Connect4State {
  board: (0 | 1 | 2)[][]; // 0 empty, 1 red, 2 yellow
  turn: 1 | 2;
  player1UserId: string;
  player2UserId: string;
  status: 'playing' | 'won' | 'draw';
  winner: 1 | 2 | 'draw' | null;
  winCells: [number, number][];
  lastDrop: { row: number; col: number } | null;
}

export function initConnect4State(players: Player[]): Connect4State {
  const active = players.filter((p) => p.isConnected).slice(0, 2);
  return {
    board: Array.from({ length: C4_ROWS }, () => Array(C4_COLS).fill(0)),
    turn: 1,
    player1UserId: active[0]?.userId ?? players[0]?.userId ?? '',
    player2UserId: active[1]?.userId ?? players[1]?.userId ?? '',
    status: 'playing',
    winner: null,
    winCells: [],
    lastDrop: null,
  };
}

function findWinCells(board: (0 | 1 | 2)[][], row: number, col: number, color: 1 | 2): [number, number][] | null {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (const [dr, dc] of dirs) {
    const cells: [number, number][] = [[row, col]];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < C4_ROWS && c >= 0 && c < C4_COLS && board[r][c] === color) {
        cells.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

export function applyConnect4Input(
  state: Connect4State,
  userId: string,
  input: any
): { state: Connect4State; changed: boolean; error?: string; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };
  const col = Number(input?.col);
  if (!Number.isInteger(col) || col < 0 || col >= C4_COLS) {
    return { state, changed: false, error: 'Invalid column.' };
  }

  const slot: 1 | 2 | null =
    state.player1UserId === userId ? 1 : state.player2UserId === userId ? 2 : null;
  if (!slot) return { state, changed: false, error: 'You are spectating.' };
  if (slot !== state.turn) return { state, changed: false, error: 'Not your turn.' };

  let targetRow = -1;
  for (let r = C4_ROWS - 1; r >= 0; r--) {
    if (state.board[r][col] === 0) {
      targetRow = r;
      break;
    }
  }
  if (targetRow === -1) return { state, changed: false, error: 'Column is full.' };

  const board = state.board.map((r) => [...r]);
  board[targetRow][col] = slot;

  const winCells = findWinCells(board, targetRow, col, slot);
  if (winCells) {
    return {
      state: {
        ...state,
        board,
        status: 'won',
        winner: slot,
        winCells,
        lastDrop: { row: targetRow, col },
      },
      changed: true,
      gameOver: true,
      winnerUserId: slot === 1 ? state.player1UserId : state.player2UserId,
    };
  }

  const isDraw = board.every((r) => r.every((c) => c !== 0));
  if (isDraw) {
    return {
      state: { ...state, board, status: 'draw', winner: 'draw', lastDrop: { row: targetRow, col } },
      changed: true,
      gameOver: true,
    };
  }

  return {
    state: {
      ...state,
      board,
      turn: slot === 1 ? 2 : 1,
      lastDrop: { row: targetRow, col },
    },
    changed: true,
  };
}
