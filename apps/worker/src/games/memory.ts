import type { Player } from '@fumik/shared/types';

export interface MemoryCardState {
  id: number;
  iconIdx: number;
  flipped: boolean;
  matchedBy: string | null;
}

export interface MemoryDuelState {
  status: 'playing' | 'gameover';
  cols: number;
  cards: MemoryCardState[];
  playerOrder: string[];
  turnIndex: number;
  pickedIds: number[];
  scores: Record<string, number>;
  winnerUserId?: string;
  mismatchPending: boolean;
}

export function initMemoryDuelState(players: Player[]): MemoryDuelState {
  const active = players.filter((p) => p.isConnected).slice(0, 6);
  const order = (active.length ? active : players.slice(0, 2)).map((p) => p.userId);
  const pairCount = order.length <= 2 ? 8 : order.length <= 4 ? 10 : 12;
  const cols = order.length <= 2 ? 4 : order.length <= 4 ? 5 : 6;

  const items: number[] = [];
  for (let i = 0; i < pairCount; i++) {
    items.push(i, i);
  }
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  const scores: Record<string, number> = {};
  order.forEach((uid) => (scores[uid] = 0));

  return {
    status: 'playing',
    cols,
    cards: items.map((iconIdx, id) => ({ id, iconIdx, flipped: false, matchedBy: null })),
    playerOrder: order,
    turnIndex: 0,
    pickedIds: [],
    scores,
    mismatchPending: false,
  };
}

export function applyMemoryDuelInput(
  state: MemoryDuelState,
  userId: string,
  input: any
): { state: MemoryDuelState; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };

  if (input?.action === 'resolve_mismatch' && state.mismatchPending) {
    const cards = state.cards.map((c) =>
      state.pickedIds.includes(c.id) && !c.matchedBy ? { ...c, flipped: false } : c
    );
    return {
      state: {
        ...state,
        cards,
        pickedIds: [],
        mismatchPending: false,
        turnIndex: (state.turnIndex + 1) % state.playerOrder.length,
      },
      changed: true,
    };
  }

  const currentUid = state.playerOrder[state.turnIndex];
  if (userId !== currentUid || state.mismatchPending) return { state, changed: false };

  const cardId = Number(input?.cardId);
  const card = state.cards.find((c) => c.id === cardId);
  if (!card || card.flipped || card.matchedBy) return { state, changed: false };

  const cards = state.cards.map((c) => (c.id === cardId ? { ...c, flipped: true } : c));
  const pickedIds = [...state.pickedIds, cardId];

  if (pickedIds.length < 2) {
    return { state: { ...state, cards, pickedIds }, changed: true };
  }

  const [a, b] = pickedIds.map((id) => cards.find((c) => c.id === id)!);
  if (a.iconIdx === b.iconIdx) {
    const matchedCards = cards.map((c) =>
      c.id === a.id || c.id === b.id ? { ...c, matchedBy: userId } : c
    );
    const scores = { ...state.scores, [userId]: (state.scores[userId] || 0) + 1 };
    const allMatched = matchedCards.every((c) => c.matchedBy !== null);
    if (allMatched) {
      const winnerUserId = Object.entries(scores).sort((x, y) => y[1] - x[1])[0]?.[0];
      return {
        state: {
          ...state,
          cards: matchedCards,
          pickedIds: [],
          scores,
          status: 'gameover',
          winnerUserId,
        },
        changed: true,
        gameOver: true,
        winnerUserId,
      };
    }
    return {
      state: { ...state, cards: matchedCards, pickedIds: [], scores }, // same player goes again!
      changed: true,
    };
  }

  return {
    state: { ...state, cards, pickedIds, mismatchPending: true },
    changed: true,
  };
}
