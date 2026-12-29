import type { Player } from '@fumik/shared/types';

export type GemType = 'ruby' | 'emerald' | 'sapphire';

export interface VaultDeposit {
  senderId: string;
  claimedGem: GemType;
  claimedCount: number;
  actualGems: GemType[];
}

export interface VaultReveal {
  senderId: string;
  callerId: string;
  claimedGem: GemType;
  claimedCount: number;
  actualGems: GemType[];
  wasHonest: boolean;
  loserId: string;
  revealedAt: number;
}

export interface LiarsVaultState {
  status: 'playing' | 'gameover';
  playerOrder: string[];
  turnIndex: number;
  lives: Record<string, number>;
  hands: Record<string, GemType[]>;
  vaultCount: number;
  lastDeposit: VaultDeposit | null;
  lastReveal: VaultReveal | null;
  lastLog: string;
  winnerUserId?: string;
}

const GEMS: GemType[] = ['ruby', 'emerald', 'sapphire'];

function drawHand(n = 5): GemType[] {
  return Array.from({ length: n }, () => GEMS[Math.floor(Math.random() * GEMS.length)]);
}

export function initLiarsVaultState(players: Player[]): LiarsVaultState {
  const order = players.filter((p) => p.isConnected).slice(0, 8).map((p) => p.userId);
  const lives: Record<string, number> = {};
  const hands: Record<string, GemType[]> = {};
  for (const uid of order) {
    lives[uid] = 3;
    hands[uid] = drawHand(5);
  }
  return {
    status: 'playing',
    playerOrder: order,
    turnIndex: 0,
    lives,
    hands,
    vaultCount: 0,
    lastDeposit: null,
    lastReveal: null,
    lastLog: 'Vault opened! Deposit gems & bluff wisely.',
  };
}

export function sanitizeLiarsVaultForPlayer(state: LiarsVaultState, viewerUserId: string) {
  const publicHandCounts: Record<string, number> = {};
  for (const [uid, h] of Object.entries(state.hands)) {
    publicHandCounts[uid] = h.length;
  }
  return {
    status: state.status,
    playerOrder: state.playerOrder,
    turnIndex: state.turnIndex,
    lives: state.lives,
    myHand: state.hands[viewerUserId] || [],
    handCounts: publicHandCounts,
    vaultCount: state.vaultCount,
    lastDeposit: state.lastDeposit
      ? {
          senderId: state.lastDeposit.senderId,
          claimedGem: state.lastDeposit.claimedGem,
          claimedCount: state.lastDeposit.claimedCount,
        }
      : null,
    lastReveal: state.lastReveal,
    lastLog: state.lastLog,
    winnerUserId: state.winnerUserId,
  };
}

function nextAliveIndex(state: LiarsVaultState, fromIdx: number, lives: Record<string, number>) {
  const n = state.playerOrder.length;
  for (let i = 1; i <= n; i++) {
    const idx = (fromIdx + i) % n;
    if ((lives[state.playerOrder[idx]] || 0) > 0) return idx;
  }
  return fromIdx;
}

export function applyLiarsVaultInput(
  state: LiarsVaultState,
  players: Player[],
  userId: string,
  input: any
): { state: LiarsVaultState; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };
  const nameOf = (uid: string) => players.find((p) => p.userId === uid)?.name || 'Player';

  if (input?.action === 'deposit') {
    const activeUid = state.playerOrder[state.turnIndex];
    if (userId !== activeUid) return { state, changed: false };
    const indices: number[] = Array.isArray(input.indices) ? input.indices.slice(0, 2) : [];
    const claimedGem: GemType = GEMS.includes(input.claimedGem) ? input.claimedGem : 'ruby';
    const hand = [...(state.hands[userId] || [])];
    if (indices.length === 0) return { state, changed: false };

    const uniqueSorted = Array.from(new Set(indices))
      .filter((i) => Number.isInteger(i) && i >= 0 && i < hand.length)
      .sort((a, b) => b - a);
    if (!uniqueSorted.length) return { state, changed: false };

    const actualGems: GemType[] = [];
    for (const idx of uniqueSorted) {
      actualGems.push(hand.splice(idx, 1)[0]);
    }
    // Refill hand if empty
    const refilled = hand.length === 0 ? drawHand(5) : hand;
    const hands = { ...state.hands, [userId]: refilled };

    const turnIndex = nextAliveIndex(state, state.turnIndex, state.lives);
    return {
      state: {
        ...state,
        hands,
        turnIndex,
        vaultCount: state.vaultCount + actualGems.length,
        lastReveal: null,
        lastDeposit: {
          senderId: userId,
          claimedGem,
          claimedCount: actualGems.length,
          actualGems,
        },
        lastLog: `${nameOf(userId)} claimed ${actualGems.length}× ${claimedGem.toUpperCase()}!`,
      },
      changed: true,
    };
  }

  if (input?.action === 'call_bs') {
    if (!state.lastDeposit) return { state, changed: false };
    if (userId === state.lastDeposit.senderId) return { state, changed: false };
    if ((state.lives[userId] || 0) <= 0) return { state, changed: false };

    const { senderId, claimedGem, actualGems } = state.lastDeposit;
    const wasHonest = actualGems.every((g) => g === claimedGem);
    const loserId = wasHonest ? userId : senderId;
    const lives = { ...state.lives, [loserId]: Math.max(0, (state.lives[loserId] || 1) - 1) };

    const hands = { ...state.hands };
    if ((lives[loserId] || 0) > 0) {
      hands[loserId] = drawHand(5);
    }

    const survivors = state.playerOrder.filter((uid) => (lives[uid] || 0) > 0);
    const log = wasHonest
      ? `HONEST! ${nameOf(senderId)} told the truth — ${nameOf(userId)} lost a life!`
      : `CAUGHT LYING! ${nameOf(senderId)} actually dropped ${actualGems.join(', ').toUpperCase()} and lost a life!`;

    const lastReveal: VaultReveal = {
      senderId,
      callerId: userId,
      claimedGem,
      claimedCount: state.lastDeposit.claimedCount,
      actualGems,
      wasHonest,
      loserId,
      revealedAt: Date.now(),
    };

    if (survivors.length <= 1) {
      const winnerUserId = survivors[0] || userId;
      return {
        state: {
          ...state,
          lives,
          hands,
          vaultCount: 0,
          lastDeposit: null,
          lastReveal,
          status: 'gameover',
          winnerUserId,
          lastLog: log,
        },
        changed: true,
        gameOver: true,
        winnerUserId,
      };
    }

    const turnIndex = nextAliveIndex(state, state.turnIndex, lives);
    return {
      state: {
        ...state,
        lives,
        hands,
        vaultCount: 0,
        lastDeposit: null,
        lastReveal,
        turnIndex,
        lastLog: log,
      },
      changed: true,
    };
  }

  return { state, changed: false };
}
