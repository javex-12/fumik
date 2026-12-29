import type { Player } from '@fumik/shared/types';

export interface HotWireCards {
  mirror: number;
  lock: number;
  fake: number;
}

export interface HotWireState {
  status: 'playing' | 'gameover';
  aliveIds: string[];
  holderIds: string[]; // supports Double Fuse (2 bombs) on 6+ players
  bombEndsAt: number; // hidden from client during sanitize!
  bombDurationMs: number;
  startedAt: number;
  round: number;
  lockedUntil: Record<string, number>;
  mirrorArmed: Record<string, boolean>;
  cards: Record<string, HotWireCards>;
  lastLog: string;
  fakeFlashAt?: number;
  winnerUserId?: string;
}

function makeFuseMs(): number {
  return 9000 + Math.floor(Math.random() * 11000); // 9s - 20s hidden fuse
}

export function initHotWireState(players: Player[]): HotWireState {
  const aliveIds = players.filter((p) => p.isConnected).map((p) => p.userId);
  const startCount = aliveIds.length >= 6 ? 2 : 1;
  const shuffled = [...aliveIds].sort(() => Math.random() - 0.5);
  const holderIds = shuffled.slice(0, Math.min(startCount, aliveIds.length));
  const dur = makeFuseMs();

  const cards: Record<string, HotWireCards> = {};
  for (const uid of aliveIds) {
    cards[uid] = { mirror: 1, lock: 1, fake: 1 };
  }

  return {
    status: 'playing',
    aliveIds,
    holderIds,
    bombEndsAt: Date.now() + dur,
    bombDurationMs: dur,
    startedAt: Date.now(),
    round: 1,
    lockedUntil: {},
    mirrorArmed: {},
    cards,
    lastLog: startCount === 2 ? 'DOUBLE FUSE! Two bombs are live!' : 'Bomb armed! Pass it fast!',
  };
}

export function sanitizeHotWireForPlayer(state: HotWireState) {
  const now = Date.now();
  const elapsed = Math.max(0, now - state.startedAt);
  const ratio = state.bombDurationMs > 0 ? elapsed / state.bombDurationMs : 0;
  const heat: 'warm' | 'smoking' | 'critical' =
    ratio >= 0.72 ? 'critical' : ratio >= 0.4 ? 'smoking' : 'warm';

  return {
    status: state.status,
    aliveIds: state.aliveIds,
    holderIds: state.holderIds,
    round: state.round,
    heat,
    lockedUntil: state.lockedUntil,
    mirrorArmed: state.mirrorArmed,
    cards: state.cards,
    lastLog: state.lastLog,
    fakeFlashAt: state.fakeFlashAt,
    winnerUserId: state.winnerUserId,
    expired: state.status === 'playing' && now >= state.bombEndsAt,
  };
}

export function applyHotWireInput(
  state: HotWireState,
  players: Player[],
  userId: string,
  input: any
): { state: HotWireState; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };
  const now = Date.now();
  const nameOf = (uid: string) => players.find((p) => p.userId === uid)?.name || 'Player';

  // Detonate check (triggered by client tick or any action past fuse)
  if (input?.action === 'check_boom' || now >= state.bombEndsAt) {
    if (now < state.bombEndsAt) return { state, changed: false };
    const doomed = new Set(state.holderIds);
    const nextAlive = state.aliveIds.filter((uid) => !doomed.has(uid));
    const names = state.holderIds.map(nameOf).join(' & ');

    if (nextAlive.length <= 1) {
      const winnerUserId = nextAlive[0] || state.aliveIds[0];
      return {
        state: {
          ...state,
          aliveIds: nextAlive,
          holderIds: [],
          status: 'gameover',
          winnerUserId,
          lastLog: `BOOM! ${names} exploded!`,
        },
        changed: true,
        gameOver: true,
        winnerUserId,
      };
    }

    const dur = makeFuseMs();
    const startCount = nextAlive.length >= 6 ? 2 : 1;
    const nextHolders = [...nextAlive].sort(() => Math.random() - 0.5).slice(0, startCount);

    // Survivors get a bonus random card
    const nextCards: Record<string, HotWireCards> = { ...state.cards };
    for (const uid of nextAlive) {
      const cur = nextCards[uid] || { mirror: 0, lock: 0, fake: 0 };
      const pick = ['mirror', 'lock', 'fake'][Math.floor(Math.random() * 3)] as keyof HotWireCards;
      nextCards[uid] = { ...cur, [pick]: Math.min(3, cur[pick] + 1) };
    }

    return {
      state: {
        ...state,
        aliveIds: nextAlive,
        holderIds: nextHolders,
        bombEndsAt: now + dur,
        bombDurationMs: dur,
        startedAt: now,
        round: state.round + 1,
        cards: nextCards,
        mirrorArmed: {},
        lastLog: `BOOM! ${names} is out! Round ${state.round + 1} armed!`,
      },
      changed: true,
    };
  }

  // Ghost sabotage (eliminated players can jam a survivor briefly!)
  if (!state.aliveIds.includes(userId)) {
    if (input?.action === 'ghost_jam') {
      const targetId = String(input.targetId || '');
      if (!state.aliveIds.includes(targetId)) return { state, changed: false };
      return {
        state: {
          ...state,
          lockedUntil: { ...state.lockedUntil, [targetId]: now + 1500 },
          lastLog: `Ghost ${nameOf(userId)} jammed ${nameOf(targetId)}!`,
        },
        changed: true,
      };
    }
    return { state, changed: false };
  }

  const myCards = state.cards[userId] || { mirror: 0, lock: 0, fake: 0 };

  if (input?.action === 'use_mirror' && myCards.mirror > 0) {
    return {
      state: {
        ...state,
        mirrorArmed: { ...state.mirrorArmed, [userId]: true },
        cards: { ...state.cards, [userId]: { ...myCards, mirror: myCards.mirror - 1 } },
        lastLog: `${nameOf(userId)} armed a Mirror shield!`,
      },
      changed: true,
    };
  }

  if (input?.action === 'use_lock' && myCards.lock > 0) {
    const targetId = String(input.targetId || '');
    if (!state.aliveIds.includes(targetId) || targetId === userId) return { state, changed: false };
    return {
      state: {
        ...state,
        lockedUntil: { ...state.lockedUntil, [targetId]: now + 2200 },
        cards: { ...state.cards, [userId]: { ...myCards, lock: myCards.lock - 1 } },
        lastLog: `${nameOf(userId)} LOCKED ${nameOf(targetId)}'s throw!`,
      },
      changed: true,
    };
  }

  if (input?.action === 'use_fake' && myCards.fake > 0) {
    return {
      state: {
        ...state,
        cards: { ...state.cards, [userId]: { ...myCards, fake: myCards.fake - 1 } },
        fakeFlashAt: now,
        lastLog: `${nameOf(userId)} pulled a FAKE TOSS!`,
      },
      changed: true,
    };
  }

  if (input?.action === 'pass') {
    if (!state.holderIds.includes(userId)) return { state, changed: false };
    if ((state.lockedUntil[userId] || 0) > now) return { state, changed: false };

    const targetId = String(input.targetId || '');
    if (!state.aliveIds.includes(targetId) || targetId === userId) return { state, changed: false };
    if (state.holderIds.includes(targetId)) return { state, changed: false };

    // Mirror bounce!
    if (state.mirrorArmed[targetId]) {
      return {
        state: {
          ...state,
          mirrorArmed: { ...state.mirrorArmed, [targetId]: false },
          lastLog: `REFLECTED! ${nameOf(targetId)}'s Mirror bounced it back to ${nameOf(userId)}!`,
        },
        changed: true,
      };
    }

    const holderIds = state.holderIds.map((h) => (h === userId ? targetId : h));
    return {
      state: {
        ...state,
        holderIds,
        lastLog: `${nameOf(userId)} threw the bomb to ${nameOf(targetId)}!`,
      },
      changed: true,
    };
  }

  return { state, changed: false };
}
