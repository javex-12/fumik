import type { Player } from '@fumik/shared/types';

export type LetterState = 'correct' | 'present' | 'absent';

export interface WordGuessPlayerState {
  guesses: string[];
  evals: LetterState[][];
  solved: boolean;
  failed: boolean;
  finishedAt?: number;
}

export interface WordGuessState {
  status: 'playing' | 'gameover';
  target: string; // stripped from non-finished viewers!
  players: Record<string, WordGuessPlayerState>;
  winnerUserId?: string;
  startedAt: number;
}

const WORDS = [
  'CRANE', 'SLATE', 'TRACE', 'FLAME', 'BLAZE', 'PRISM', 'SHARK', 'CROWN', 'GHOST', 'BRAIN',
  'STONE', 'CLOUD', 'STORM', 'SPARK', 'DRIVE', 'GLIDE', 'CHESS', 'QUEST', 'SWIFT', 'TRACK',
  'PIXEL', 'LASER', 'ORBIT', 'COMET', 'PULSE', 'SHIFT', 'BOOST', 'MATCH', 'FRAME', 'LIGHT',
  'WATER', 'EARTH', 'HEART', 'DREAM', 'MAGIC', 'SMILE', 'MUSIC', 'WORLD', 'PEACE', 'POWER',
  'SOUND', 'SPEED', 'SPACE', 'SCORE', 'ROUND', 'STAGE', 'START', 'BONUS', 'RIVAL', 'ARENA',
  'VALOR', 'FORCE', 'NIGHT', 'FLASH', 'STEEL', 'FROST', 'DRIFT', 'CHAIN', 'BLOCK', 'STACK',
];

function evalGuess(guess: string, target: string): LetterState[] {
  const result: LetterState[] = Array(5).fill('absent');
  const counts: Record<string, number> = {};
  for (const ch of target) counts[ch] = (counts[ch] || 0) + 1;
  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      result[i] = 'correct';
      counts[guess[i]]--;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] !== 'correct' && counts[guess[i]] > 0) {
      result[i] = 'present';
      counts[guess[i]]--;
    }
  }
  return result;
}

export function initWordGuessState(players: Player[]): WordGuessState {
  const target = WORDS[Math.floor(Math.random() * WORDS.length)];
  const map: Record<string, WordGuessPlayerState> = {};
  for (const p of players.filter((x) => x.isConnected)) {
    map[p.userId] = { guesses: [], evals: [], solved: false, failed: false };
  }
  return {
    status: 'playing',
    target,
    players: map,
    startedAt: Date.now(),
  };
}

export function sanitizeWordGuessForPlayer(state: WordGuessState, viewerUserId: string) {
  const viewer = state.players[viewerUserId];
  const reveal = state.status === 'gameover' || Boolean(viewer?.solved) || Boolean(viewer?.failed);
  const publicPlayers: Record<string, { evals: LetterState[][]; solved: boolean; failed: boolean; guesses?: string[] }> = {};
  for (const [uid, ps] of Object.entries(state.players)) {
    publicPlayers[uid] = {
      evals: ps.evals,
      solved: ps.solved,
      failed: ps.failed,
      guesses: uid === viewerUserId ? ps.guesses : undefined,
    };
  }
  return {
    status: state.status,
    target: reveal ? state.target : undefined,
    players: publicPlayers,
    winnerUserId: state.winnerUserId,
    startedAt: state.startedAt,
  };
}

export function applyWordGuessInput(
  state: WordGuessState,
  userId: string,
  input: any
): { state: WordGuessState; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };
  const ps = state.players[userId];
  if (!ps || ps.solved || ps.failed) return { state, changed: false };

  const word = String(input?.word || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
  if (word.length !== 5) return { state, changed: false };

  const ev = evalGuess(word, state.target);
  const solved = word === state.target;
  const guesses = [...ps.guesses, word];
  const evals = [...ps.evals, ev];
  const failed = !solved && guesses.length >= 6;

  const players = {
    ...state.players,
    [userId]: {
      guesses,
      evals,
      solved,
      failed,
      finishedAt: solved || failed ? Date.now() : undefined,
    },
  };

  let winnerUserId = state.winnerUserId;
  if (solved && !winnerUserId) {
    winnerUserId = userId;
  }

  const allDone = Object.values(players).every((p) => p.solved || p.failed);
  const gameOver = solved || allDone;

  return {
    state: {
      ...state,
      players,
      winnerUserId,
      status: gameOver ? 'gameover' : 'playing',
    },
    changed: true,
    gameOver,
    winnerUserId,
  };
}
