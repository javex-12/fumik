import type { Player } from '@fumik/shared/types';

export interface Connect4State {
  rows: number;
  cols: number;
  board: number[][]; // 0 empty, 1..6 player slot
  turn: number; // 1..playerOrder.length
  playerOrder: string[]; // userIds in turn order
  status: 'playing' | 'won' | 'draw';
  winner: number | 'draw' | null;
  winnerUserId?: string;
  winCells: [number, number][];
  lastDrop: { row: number; col: number } | null;
}

export function getConnect4Dims(playerCount: number): { rows: number; cols: number } {
  if (playerCount <= 2) return { rows: 6, cols: 7 };
  if (playerCount === 3) return { rows: 7, cols: 9 };
  if (playerCount === 4) return { rows: 8, cols: 10 };
  return { rows: 9, cols: 12 }; // 5–6+ players
}

export function initConnect4State(players: Player[]): Connect4State {
  const active = players.filter((p) => p.isConnected).slice(0, 6);
  const playerOrder = (active.length ? active : players.slice(0, 2)).map((p) => p.userId);
  const { rows, cols } = getConnect4Dims(playerOrder.length);

  return {
    rows,
    cols,
    board: Array.from({ length: rows }, () => Array(cols).fill(0)),
    turn: 1,
    playerOrder,
    status: 'playing',
    winner: null,
    winCells: [],
    lastDrop: null,
  };
}

function findWinCells(
  board: number[][],
  rows: number,
  cols: number,
  row: number,
  col: number,
  slot: number
): [number, number][] | null {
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
      while (r >= 0 && r < rows && c >= 0 && c < cols && board[r][c] === slot) {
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
  if (!Number.isInteger(col) || col < 0 || col >= state.cols) {
    return { state, changed: false, error: 'Invalid column.' };
  }

  const slotIndex = state.playerOrder.indexOf(userId);
  if (slotIndex === -1) return { state, changed: false, error: 'You are spectating.' };
  const slot = slotIndex + 1;
  if (slot !== state.turn) return { state, changed: false, error: 'Not your turn.' };

  let targetRow = -1;
  for (let r = state.rows - 1; r >= 0; r--) {
    if (state.board[r][col] === 0) {
      targetRow = r;
      break;
    }
  }
  if (targetRow === -1) return { state, changed: false, error: 'Column is full.' };

  const board = state.board.map((r) => [...r]);
  board[targetRow][col] = slot;

  const winCells = findWinCells(board, state.rows, state.cols, targetRow, col, slot);
  if (winCells) {
    const winnerUserId = state.playerOrder[slot - 1];
    return {
      state: {
        ...state,
        board,
        status: 'won',
        winner: slot,
        winnerUserId,
        winCells,
        lastDrop: { row: targetRow, col },
      },
      changed: true,
      gameOver: true,
      winnerUserId,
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

  const nextTurn = (slot % state.playerOrder.length) + 1;
  return {
    state: {
      ...state,
      board,
      turn: nextTurn,
      lastDrop: { row: targetRow, col },
    },
    changed: true,
  };
}
