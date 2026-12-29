export type C4Cell = 0 | 1 | 2;
export type C4Difficulty = "easy" | "medium" | "hard" | "master";

const ROWS = 6;
const COLS = 7;
const COL_ORDER = [3, 2, 4, 1, 5, 0, 6];

function drop(board: C4Cell[][], col: number, color: 1 | 2) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) {
      const next = board.map((row) => [...row]);
      next[r][col] = color;
      return { board: next, row: r };
    }
  }
  return null;
}

function hasWin(board: C4Cell[][], color: 1 | 2): boolean {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== color) continue;
      if (c + 3 < COLS && board[r][c + 1] === color && board[r][c + 2] === color && board[r][c + 3] === color) return true;
      if (r + 3 < ROWS && board[r + 1][c] === color && board[r + 2][c] === color && board[r + 3][c] === color) return true;
      if (r + 3 < ROWS && c + 3 < COLS && board[r + 1][c + 1] === color && board[r + 2][c + 2] === color && board[r + 3][c + 3] === color) return true;
      if (r + 3 < ROWS && c - 3 >= 0 && board[r + 1][c - 1] === color && board[r + 2][c - 2] === color && board[r + 3][c - 3] === color) return true;
    }
  }
  return false;
}

function scoreWindow(w: C4Cell[], piece: 1 | 2): number {
  const opp: 1 | 2 = piece === 1 ? 2 : 1;
  let mine = 0;
  let theirs = 0;
  let empty = 0;
  for (const v of w) {
    if (v === piece) mine++;
    else if (v === opp) theirs++;
    else empty++;
  }
  if (mine === 4) return 10000;
  if (mine === 3 && empty === 1) return 60;
  if (mine === 2 && empty === 2) return 8;
  if (theirs === 3 && empty === 1) return -85;
  return 0;
}

function evaluate(board: C4Cell[][], piece: 1 | 2): number {
  let score = 0;
  // Center preference
  for (let r = 0; r < ROWS; r++) {
    if (board[r][3] === piece) score += 6;
  }
  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      score += scoreWindow([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]], piece);
    }
  }
  // Vertical
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 3; r++) {
      score += scoreWindow([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]], piece);
    }
  }
  // Diagonals
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      score += scoreWindow([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]], piece);
      score += scoreWindow([board[r + 3][c], board[r + 2][c + 1], board[r + 1][c + 2], board[r][c + 3]], piece);
    }
  }
  return score;
}

function alphabeta(
  board: C4Cell[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botPiece: 1 | 2
): number {
  const humanPiece: 1 | 2 = botPiece === 1 ? 2 : 1;
  if (hasWin(board, botPiece)) return 100000 + depth;
  if (hasWin(board, humanPiece)) return -100000 - depth;

  const valid = COL_ORDER.filter((c) => board[0][c] === 0);
  if (!valid.length || depth === 0) {
    return evaluate(board, botPiece);
  }

  if (maximizing) {
    let val = -Infinity;
    for (const c of valid) {
      const res = drop(board, c, botPiece);
      if (!res) continue;
      val = Math.max(val, alphabeta(res.board, depth - 1, alpha, beta, false, botPiece));
      alpha = Math.max(alpha, val);
      if (alpha >= beta) break;
    }
    return val;
  } else {
    let val = Infinity;
    for (const c of valid) {
      const res = drop(board, c, humanPiece);
      if (!res) continue;
      val = Math.min(val, alphabeta(res.board, depth - 1, alpha, beta, true, botPiece));
      beta = Math.min(beta, val);
      if (alpha >= beta) break;
    }
    return val;
  }
}

export function findBestConnect4Col(
  board: C4Cell[][],
  difficulty: C4Difficulty = "hard",
  botPiece: 1 | 2 = 2
): number {
  const valid = COL_ORDER.filter((c) => board[0][c] === 0);
  if (!valid.length) return 3;
  if (difficulty === "easy" && Math.random() < 0.5) {
    return valid[Math.floor(Math.random() * valid.length)];
  }

  const depth =
    difficulty === "easy" ? 2 : difficulty === "medium" ? 4 : difficulty === "hard" ? 5 : 6;

  let bestCol = valid[0];
  let bestScore = -Infinity;
  for (const c of valid) {
    const res = drop(board, c, botPiece);
    if (!res) continue;
    if (hasWin(res.board, botPiece)) return c;
    const score = alphabeta(res.board, depth - 1, -Infinity, Infinity, false, botPiece);
    if (score > bestScore) {
      bestScore = score;
      bestCol = c;
    }
  }
  return bestCol;
}
