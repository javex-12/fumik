import type { GameMeta, MultiplayerGameId } from './types';

export const ROOM_CODE_LENGTH = 5;
export const MAX_PLAYERS = 12;
export const INACTIVITY_TIMEOUT = 30 * 60 * 1000;
export const RECONNECT_WINDOW = 2 * 60 * 1000;

export const AVATARS = [
  'Atlas', 'Nova', 'Koda', 'Vex', 'Luna', 'Orion', 'Milo', 'Zara',
  'Kai', 'Sora', 'Remy', 'Nyx', 'Echo', 'Blaze', 'Sage', 'Juno'
];

export const MULTIPLAYER_GAMES: GameMeta[] = [
  {
    id: 'chess',
    name: 'Chess',
    tagline: 'Classic strategy with live clocks',
    description: 'Authoritative multiplayer chess with legal move highlights, clocks, promotion, captured pieces, and instant rematch.',
    category: 'strategy',
    mode: 'multiplayer',
    minPlayers: 2,
    maxPlayers: 2,
    supportsBot: true,
    duration: '3–15 min',
    accent: '#10b981',
    gradient: 'from-emerald-600/30 via-emerald-900/20 to-slate-950',
    emoji: '♟️',
  },
  {
    id: 'connect4',
    name: 'Connect 4',
    tagline: 'Four in a row wins',
    description: 'Fast head-to-head vertical strategy with animated gravity drops, winning line highlights, and series scoring.',
    category: 'strategy',
    mode: 'multiplayer',
    minPlayers: 2,
    maxPlayers: 2,
    supportsBot: true,
    duration: '2–5 min',
    accent: '#f59e0b',
    gradient: 'from-amber-500/30 via-amber-900/20 to-slate-950',
    emoji: '🔴',
  },
  {
    id: 'checkers',
    name: 'Checkers',
    tagline: 'Jump, capture, crown your kings',
    description: 'Sharp 8x8 draughts with forced captures, multi-jump combos, king promotion, and server-validated turns.',
    category: 'strategy',
    mode: 'multiplayer',
    minPlayers: 2,
    maxPlayers: 2,
    supportsBot: false,
    duration: '5–10 min',
    accent: '#ef4444',
    gradient: 'from-rose-500/30 via-rose-900/20 to-slate-950',
    emoji: '⛀',
  },
  {
    id: 'scribble',
    name: 'Canvas Scribble',
    tagline: 'Real-time drawing & guessing',
    description: 'Draw freehand on a live synced canvas with colors, brushes, and undo while friends race to guess the word.',
    category: 'party',
    mode: 'multiplayer',
    minPlayers: 2,
    maxPlayers: 12,
    duration: '5–8 min',
    accent: '#a855f7',
    gradient: 'from-purple-500/30 via-purple-900/20 to-slate-950',
    emoji: '🎨',
  },
  {
    id: 'brain',
    name: 'Brain War',
    tagline: 'AI-powered speed trivia',
    description: 'Live trivia generated fresh by Groq AI with category voting, difficulty mix, streak bonuses, and final podium.',
    category: 'trivia',
    mode: 'multiplayer',
    minPlayers: 1,
    maxPlayers: 12,
    requiresAI: true,
    duration: '4–6 min',
    accent: '#3b82f6',
    gradient: 'from-blue-500/30 via-blue-900/20 to-slate-950',
    emoji: '🧠',
  },
];

export const ARCADE_GAMES: GameMeta[] = [
  {
    id: '2048',
    name: '2048',
    tagline: 'Slide & merge to 2048',
    description: 'The iconic open-source sliding tile puzzle running natively inside Fumik. Use arrow keys or swipe.',
    category: 'arcade',
    mode: 'arcade',
    minPlayers: 1,
    maxPlayers: 1,
    duration: 'Endless',
    accent: '#f97316',
    gradient: 'from-orange-500/30 via-amber-900/20 to-slate-950',
    emoji: '🔢',
    embedPath: '/games/2048/index.html',
  },
  {
    id: 'hextris',
    name: 'Hextris',
    tagline: 'Fast hexagonal puzzle action',
    description: 'Rotate the hexagon to match falling colored bars before the stack overflows. Great on desktop & mobile.',
    category: 'arcade',
    mode: 'arcade',
    minPlayers: 1,
    maxPlayers: 1,
    duration: 'Endless',
    accent: '#06b6d4',
    gradient: 'from-cyan-500/30 via-cyan-900/20 to-slate-950',
    emoji: '⬡',
    embedPath: '/games/hextris/index.html',
  },
  {
    id: 'clumsy-bird',
    name: 'Clumsy Bird',
    tagline: 'Classic arcade flyer',
    description: 'Tap or press Space to thread the pipes and beat your personal best right inside Fumik.',
    category: 'arcade',
    mode: 'arcade',
    minPlayers: 1,
    maxPlayers: 1,
    duration: 'Quick',
    accent: '#84cc16',
    gradient: 'from-lime-500/30 via-green-900/20 to-slate-950',
    emoji: '🐦',
    embedPath: '/games/clumsy-bird/index.html',
  },
];

export const ALL_GAMES: GameMeta[] = [...MULTIPLAYER_GAMES, ...ARCADE_GAMES];

export const GAME_TYPES: Record<MultiplayerGameId, string> = {
  chess: 'Chess',
  connect4: 'Connect 4',
  checkers: 'Checkers',
  scribble: 'Canvas Scribble',
  brain: 'Brain War',
};

export function getGameMeta(id: string | null | undefined): GameMeta | undefined {
  return ALL_GAMES.find((g) => g.id === id);
}
