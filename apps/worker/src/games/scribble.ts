import type { Player } from '@fumik/shared/types';

export interface StrokeSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  size: number;
  strokeId: string;
}

export interface ScribbleState {
  status: 'drawing' | 'round_end' | 'gameover';
  round: number;
  maxRounds: number;
  drawerUserId: string;
  wordLength: number;
  hint: string;
  word?: string; // stripped for non-drawers when broadcasting
  guessedUserIds: string[];
  strokes: StrokeSegment[];
  roundEndsAt: number;
  guesses: { userId: string; name: string; text: string; correct: boolean }[];
}

const WORDS = [
  'rocket', 'guitar', 'bicycle', 'volcano', 'penguin', 'rainbow', 'castle',
  'cactus', 'diamond', 'pyramid', 'compass', 'dragon', 'camera', 'balloon',
  'lighthouse', 'submarine', 'telescope', 'helicopter', 'snowflake', 'umbrella',
  'headphones', 'skateboard', 'butterfly', 'pineapple', 'windmill', 'anchor',
  'spaceship', 'kangaroo', 'hamburger', 'waterfall', 'octopus', 'mushroom',
  'trophy', 'fireworks', 'tornado', 'violin', 'jellyfish', 'backpack', 'lantern',
  'sailboat', 'dinosaur', 'coffee', 'mountain', 'scissors', 'island', 'wizard',
];

function maskWord(word: string, revealCount = 0): string {
  return word
    .split('')
    .map((ch, idx) => (ch === ' ' ? ' ' : idx < revealCount ? ch.toUpperCase() : '_'))
    .join(' ');
}

export function initScribbleState(players: Player[], round = 1, maxRounds?: number): ScribbleState {
  const active = players.filter((p) => p.isConnected);
  const drawer = active[(round - 1) % Math.max(1, active.length)] ?? players[0];
  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  const totalRounds = maxRounds ?? Math.max(3, Math.min(8, active.length * 2));

  return {
    status: 'drawing',
    round,
    maxRounds: totalRounds,
    drawerUserId: drawer?.userId ?? '',
    wordLength: word.length,
    hint: maskWord(word, 0),
    word,
    guessedUserIds: [],
    strokes: [],
    roundEndsAt: Date.now() + 75_000,
    guesses: [],
  };
}

export function sanitizeScribbleForPlayer(state: ScribbleState, viewerUserId: string): ScribbleState {
  const canSeeWord = viewerUserId === state.drawerUserId || state.status !== 'drawing';
  return {
    ...state,
    word: canSeeWord ? state.word : undefined,
  };
}

export function applyScribbleInput(
  state: ScribbleState,
  players: Player[],
  userId: string,
  input: any
): { state: ScribbleState; changed: boolean; stroke?: StrokeSegment; cleared?: boolean; roundComplete?: boolean } {
  if (state.status !== 'drawing') return { state, changed: false };
  const player = players.find((p) => p.userId === userId);
  if (!player) return { state, changed: false };

  if (input.action === 'stroke' && userId === state.drawerUserId) {
    const seg: StrokeSegment = {
      x0: Number(input.x0),
      y0: Number(input.y0),
      x1: Number(input.x1),
      y1: Number(input.y1),
      color: String(input.color || '#ffffff').slice(0, 20),
      size: Math.max(1, Math.min(36, Number(input.size) || 4)),
      strokeId: String(input.strokeId || 's'),
    };
    const nextStrokes = state.strokes.length > 2500 ? state.strokes.slice(-2000) : [...state.strokes, seg];
    return {
      state: { ...state, strokes: nextStrokes },
      changed: true,
      stroke: seg,
    };
  }

  if (input.action === 'clear' && userId === state.drawerUserId) {
    return { state: { ...state, strokes: [] }, changed: true, cleared: true };
  }

  if (input.action === 'undo' && userId === state.drawerUserId) {
    const lastId = state.strokes[state.strokes.length - 1]?.strokeId;
    if (!lastId) return { state, changed: false };
    return {
      state: { ...state, strokes: state.strokes.filter((s) => s.strokeId !== lastId) },
      changed: true,
    };
  }

  if (input.action === 'guess' && userId !== state.drawerUserId) {
    const text = String(input.text || '').trim().slice(0, 60);
    if (!text) return { state, changed: false };

    const isCorrect = !!state.word && text.toLowerCase() === state.word.toLowerCase();
    const alreadyGuessed = state.guessedUserIds.includes(userId);

    if (isCorrect && !alreadyGuessed) {
      const remaining = Math.max(5, Math.floor((state.roundEndsAt - Date.now()) / 1000));
      player.score += 60 + remaining;
      const drawer = players.find((p) => p.userId === state.drawerUserId);
      if (drawer) drawer.score += 35;

      const guessedUserIds = [...state.guessedUserIds, userId];
      const guesses = [...state.guesses.slice(-25), { userId, name: player.name, text: 'guessed the word!', correct: true }];

      const guessersNeeded = players.filter((p) => p.isConnected && p.userId !== state.drawerUserId).length;
      const roundComplete = guessedUserIds.length >= Math.max(1, guessersNeeded);

      return {
        state: {
          ...state,
          guessedUserIds,
          guesses,
          status: roundComplete ? 'round_end' : 'drawing',
        },
        changed: true,
        roundComplete,
      };
    }

    return {
      state: {
        ...state,
        guesses: [...state.guesses.slice(-25), { userId, name: player.name, text, correct: false }],
      },
      changed: true,
    };
  }

  if (input.action === 'next_round' || input.action === 'timeout') {
    return { state: { ...state, status: 'round_end' }, changed: true, roundComplete: true };
  }

  return { state, changed: false };
}
