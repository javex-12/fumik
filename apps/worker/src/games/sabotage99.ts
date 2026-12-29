import type { Player } from '@fumik/shared/types';

export type SabotageType = 'flip' | 'ink' | 'shrink';

export interface SabotageEffect {
  type: SabotageType;
  endsAt: number;
  byName: string;
}

export interface Sabotage99State {
  status: 'playing' | 'gameover';
  progress: Record<string, number>; // 0..100
  coins: Record<string, number>;
  effects: Record<string, SabotageEffect | null>;
  lastLog: string;
  winnerUserId?: string;
}

export const SABOTAGE_COSTS: Record<SabotageType, number> = {
  shrink: 10,
  ink: 15,
  flip: 20,
};

export function initSabotage99State(players: Player[]): Sabotage99State {
  const progress: Record<string, number> = {};
  const coins: Record<string, number> = {};
  const effects: Record<string, SabotageEffect | null> = {};
  for (const p of players.filter((x) => x.isConnected)) {
    progress[p.userId] = 0;
    coins[p.userId] = 15; // Start with enough coins for early mayhem!
    effects[p.userId] = null;
  }
  return {
    status: 'playing',
    progress,
    coins,
    effects,
    lastLog: 'GO! Tap BOOST and sabotage 1st place!',
  };
}

export function applySabotage99Input(
  state: Sabotage99State,
  players: Player[],
  userId: string,
  input: any
): { state: Sabotage99State; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };
  const nameOf = (uid: string) => players.find((p) => p.userId === uid)?.name || 'Player';
  const now = Date.now();

  if (input?.action === 'boost') {
    const activeFx = state.effects[userId];
    const hasShrink = activeFx && activeFx.type === 'shrink' && activeFx.endsAt > now;
    const gain = hasShrink ? 1.4 : 2.5;
    const nextProg = Math.min(100, (state.progress[userId] || 0) + gain);
    const nextCoins = Math.min(99, (state.coins[userId] || 0) + 2);
    const progress = { ...state.progress, [userId]: nextProg };
    const coins = { ...state.coins, [userId]: nextCoins };

    if (nextProg >= 100) {
      return {
        state: {
          ...state,
          progress,
          coins,
          status: 'gameover',
          winnerUserId: userId,
          lastLog: `${nameOf(userId)} crossed the finish line!`,
        },
        changed: true,
        gameOver: true,
        winnerUserId: userId,
      };
    }

    return { state: { ...state, progress, coins }, changed: true };
  }

  if (input?.action === 'sabotage') {
    const type: SabotageType = input.type;
    const cost = SABOTAGE_COSTS[type];
    if (!cost || (state.coins[userId] || 0) < cost) return { state, changed: false };

    // Always targets the current leader (excluding self)
    const rivals = Object.entries(state.progress)
      .filter(([uid]) => uid !== userId)
      .sort((a, b) => b[1] - a[1]);
    if (!rivals.length) return { state, changed: false };
    const targetId = rivals[0][0];

    const coins = { ...state.coins, [userId]: (state.coins[userId] || 0) - cost };
    const effects = {
      ...state.effects,
      [targetId]: {
        type,
        endsAt: now + (type === 'flip' ? 4000 : 3500),
        byName: nameOf(userId),
      },
    };
    const progress = {
      ...state.progress,
      [targetId]: Math.max(0, (state.progress[targetId] || 0) - 4),
    };

    return {
      state: {
        ...state,
        coins,
        effects,
        progress,
        lastLog: `${nameOf(userId)} hit ${nameOf(targetId)} with ${type.toUpperCase()}!`,
      },
      changed: true,
    };
  }

  return { state, changed: false };
}
