import type { Player } from '@fumik/shared/types';

export interface ScoreRaceEntry {
  score: number;
  progress: number; // 0..100 for races like Minesweeper
  done: boolean;
  won?: boolean;
}

export interface ScoreRaceState {
  status: 'playing' | 'gameover';
  gameId: string;
  durationSec: number;
  endsAt: number;
  seed: number;
  entries: Record<string, ScoreRaceEntry>;
  winnerUserId?: string;
}

export function initScoreRaceState(players: Player[], gameId: string, durationSec = 90): ScoreRaceState {
  const entries: Record<string, ScoreRaceEntry> = {};
  for (const p of players.filter((x) => x.isConnected)) {
    entries[p.userId] = { score: 0, progress: 0, done: false };
  }
  return {
    status: 'playing',
    gameId,
    durationSec,
    endsAt: Date.now() + durationSec * 1000,
    seed: Math.floor(Math.random() * 1_000_000),
    entries,
  };
}

export function applyScoreRaceInput(
  state: ScoreRaceState,
  userId: string,
  input: any
): { state: ScoreRaceState; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };

  if (input?.action === 'finish_race') {
    const ranked = Object.entries(state.entries).sort((a, b) => b[1].score - a[1].score);
    const winnerUserId = ranked[0]?.[0];
    return {
      state: { ...state, status: 'gameover', winnerUserId },
      changed: true,
      gameOver: true,
      winnerUserId,
    };
  }

  const prev = state.entries[userId] || { score: 0, progress: 0, done: false };
  const nextEntry: ScoreRaceEntry = {
    score: Math.max(prev.score, Number(input?.score ?? prev.score)),
    progress: Math.max(prev.progress, Math.min(100, Number(input?.progress ?? prev.progress))),
    done: Boolean(input?.done ?? prev.done),
    won: Boolean(input?.won ?? prev.won),
  };

  const entries = { ...state.entries, [userId]: nextEntry };
  const allDone = Object.values(entries).every((e) => e.done);
  const instantWin = Boolean(nextEntry.won && state.gameId === 'minesweeper');

  if (allDone || instantWin) {
    const ranked = Object.entries(entries).sort((a, b) => b[1].score - a[1].score);
    const winnerUserId = instantWin ? userId : ranked[0]?.[0];
    return {
      state: { ...state, entries, status: 'gameover', winnerUserId },
      changed: true,
      gameOver: true,
      winnerUserId,
    };
  }

  return {
    state: { ...state, entries },
    changed: true,
  };
}
