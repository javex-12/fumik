export type GameStatus = 'lobby' | 'playing' | 'gameover';

export type GameCategory = 'strategy' | 'party' | 'trivia' | 'arcade';

export type MultiplayerGameId =
  | 'chess'
  | 'connect4'
  | 'checkers'
  | 'scribble'
  | 'brain'
  | 'wordguess'
  | 'memory'
  | 'minesweeper'
  | '2048'
  | 'snake'
  | 'skyflap'
  | 'tetris'
  | 'hotwire'
  | 'liarsvault'
  | 'hexcollapse'
  | 'sabotage99'
  | 'suspension';

export type GameType = MultiplayerGameId;

export type ArcadeGameId = '2048' | 'hextris' | 'clumsy-bird';

export interface GameMeta {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: GameCategory;
  mode: 'multiplayer' | 'arcade';
  minPlayers: number;
  maxPlayers: number;
  supportsBot?: boolean;
  requiresAI?: boolean;
  duration: string;
  accent: string;
  gradient: string;
  emoji: string;
  embedPath?: string;
}

export interface Player {
  id: string;
  userId: string;
  name: string;
  avatar: string;
  isHost: boolean;
  score: number;
  isReady: boolean;
  isConnected: boolean;
  niche?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface Room {
  code: string;
  players: Player[];
  currentGame: MultiplayerGameId | null;
  gameStatus: GameStatus;
  gameState: any;
  round: number;
  leaderboard: { userId: string; name: string; avatar: string; score: number }[];
  createdAt: string;
  lastActivity: string;
  adminId?: string;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  avatar?: string;
  message: string;
  timestamp: string;
  system?: boolean;
}

export interface Question {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface OnlineUser {
  userId: string;
  name: string;
  avatar: string;
  isOnline?: boolean;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  senderName?: string;
  senderAvatar?: string;
  text: string;
  type: 'text' | 'invite';
  inviteMeta?: { roomCode: string; gameId?: string; gameName?: string };
  createdAt: string;
}

export interface ConversationSummary {
  conversationId: string;
  peerId: string;
  peerName: string;
  peerAvatar: string;
  lastMessage: string;
  lastMessageAt: string;
}

export type ClientRoomMessage =
  | { type: 'room:join'; userId: string; name: string; avatar: string; isHost?: boolean; initialGame?: MultiplayerGameId }
  | { type: 'room:leave' }
  | { type: 'player:preferences'; niche: string; difficulty: 'easy' | 'medium' | 'hard' }
  | { type: 'player:ready'; ready: boolean }
  | { type: 'room:nudge' }
  | { type: 'chat:send'; message: string }
  | { type: 'game:select'; gameType: MultiplayerGameId }
  | { type: 'game:start'; gameType?: MultiplayerGameId; options?: Record<string, any> }
  | { type: 'game:input'; data: any }
  | { type: 'game:rematch' }
  | { type: 'game:abort' }
  | { type: 'voice:join' }
  | { type: 'voice:leave' }
  | { type: 'voice:mute'; muted: boolean }
  | { type: 'voice:signal'; toUserId: string; signal: any }
  | { type: 'ping' };

export type ServerRoomMessage =
  | { type: 'room:state'; room: Room }
  | { type: 'chat:message'; message: ChatMessage }
  | { type: 'chat:history'; messages: ChatMessage[] }
  | { type: 'game:event'; event: string; payload: any }
  | { type: 'system:notice'; message: string; level?: 'info' | 'success' | 'error' }
  | { type: 'error'; message: string }
  | { type: 'pong' };
