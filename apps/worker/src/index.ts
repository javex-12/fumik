import { DurableObject } from 'cloudflare:workers';
import type {
  ChatMessage,
  ClientRoomMessage,
  MultiplayerGameId,
  Player,
  Room,
  ServerRoomMessage,
} from '@fumik/shared/types';
import { ROOM_CODE_LENGTH } from '@fumik/shared/constants';
import {
  acceptFriendDb,
  getConversationsDb,
  getDirectHistoryDb,
  getFriendsDb,
  recordMatchResultDb,
  registerOrLoginUser,
  saveDirectMessageDb,
  searchUsersDb,
  sendFriendRequestDb,
} from './mongo';
import { generateTriviaQuestions } from './groq';
import { applyChessInput, initChessState } from './games/chess';
import { applyConnect4Input, initConnect4State } from './games/connect4';
import { applyCheckersInput, initCheckersState } from './games/checkers';
import { applyScribbleInput, initScribbleState, sanitizeScribbleForPlayer } from './games/scribble';
import { applyBrainInput, initBrainState, sanitizeBrainForPlayer } from './games/brain';
import { applyWordGuessInput, initWordGuessState, sanitizeWordGuessForPlayer } from './games/wordguess';
import { applyMemoryDuelInput, initMemoryDuelState } from './games/memory';
import { applyScoreRaceInput, initScoreRaceState } from './games/scoreRace';
import { applyHotWireInput, initHotWireState, sanitizeHotWireForPlayer } from './games/hotwire';
import { applyLiarsVaultInput, initLiarsVaultState, sanitizeLiarsVaultForPlayer } from './games/liarsvault';
import { applyHexCollapseInput, initHexCollapseState } from './games/hexcollapse';
import { applySabotage99Input, initSabotage99State } from './games/sabotage99';
import { applySuspensionInput, initSuspensionState, sanitizeSuspensionForPlayer } from './games/suspension';

export interface Env {
  GAME_ROOM: DurableObjectNamespace<GameRoom>;
  PRESENCE_ROOM: DurableObjectNamespace<PresenceRoom>;
  MONGODB_URI?: string;
  GROQ_API_KEY?: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

interface SocketMeta {
  userId: string;
  name: string;
  avatar: string;
}

export class PresenceRoom extends DurableObject<Env> {
  private sockets = new Map<WebSocket, SocketMeta>();
  private lastDmAt = new Map<string, number>();

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return json({ online: this.getOnlineList() });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    const ws = server;
    ws.addEventListener('message', async (evt) => {
      try {
        const msg = JSON.parse(String(evt.data));
        await this.handleMessage(ws, msg);
      } catch {
        this.send(ws, { type: 'error', message: 'Malformed message.' });
      }
    });

    const cleanup = () => {
      this.sockets.delete(ws);
      this.broadcastOnline();
    };
    ws.addEventListener('close', cleanup);
    ws.addEventListener('error', cleanup);

    return new Response(null, { status: 101, webSocket: client });
  }

  private getOnlineList() {
    const map = new Map<string, SocketMeta>();
    for (const meta of this.sockets.values()) {
      map.set(meta.userId, meta);
    }
    return Array.from(map.values());
  }

  private send(ws: WebSocket, payload: unknown) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // socket already closed
    }
  }

  private broadcast(payload: unknown) {
    const raw = JSON.stringify(payload);
    for (const ws of this.sockets.keys()) {
      try {
        ws.send(raw);
      } catch {
        // ignore closed
      }
    }
  }

  private broadcastOnline() {
    const list = this.getOnlineList();
    this.broadcast({ type: 'presence:online', count: list.length, users: list });
  }

  private async handleMessage(ws: WebSocket, msg: any) {
    switch (msg.type) {
      case 'presence:register': {
        const res = await registerOrLoginUser(
          this.env.MONGODB_URI,
          String(msg.username || ''),
          String(msg.token || ''),
          String(msg.avatar || 'Atlas')
        );
        if (!res.ok || !res.userId) {
          this.send(ws, { type: 'presence:registered', ok: false, error: res.error || 'Registration failed.' });
          return;
        }
        this.sockets.set(ws, {
          userId: res.userId,
          name: res.username || msg.username,
          avatar: res.avatar || 'Atlas',
        });
        this.send(ws, {
          type: 'presence:registered',
          ok: true,
          userId: res.userId,
          username: res.username,
          avatar: res.avatar,
        });
        this.broadcastOnline();
        const friendsData = await getFriendsDb(this.env.MONGODB_URI, res.userId);
        this.send(ws, { type: 'presence:friends', ...friendsData });
        break;
      }

      case 'presence:search': {
        const results = await searchUsersDb(this.env.MONGODB_URI, String(msg.query || ''));
        const onlineIds = new Set(this.getOnlineList().map((u) => u.userId));
        this.send(ws, {
          type: 'presence:search-results',
          results: results.map((u) => ({ ...u, isOnline: onlineIds.has(u.userId) })),
        });
        break;
      }

      case 'presence:friends': {
        const meta = this.sockets.get(ws);
        if (!meta) return;
        const data = await getFriendsDb(this.env.MONGODB_URI, meta.userId);
        const onlineIds = new Set(this.getOnlineList().map((u) => u.userId));
        this.send(ws, {
          type: 'presence:friends',
          friends: data.friends.map((f) => ({ ...f, isOnline: onlineIds.has(f.userId) })),
          requests: data.requests,
        });
        break;
      }

      case 'presence:friend-request': {
        const meta = this.sockets.get(ws);
        if (!meta || !msg.toUserId) return;
        await sendFriendRequestDb(this.env.MONGODB_URI, meta.userId, String(msg.toUserId));
        for (const [targetWs, targetMeta] of this.sockets.entries()) {
          if (targetMeta.userId === msg.toUserId) {
            this.send(targetWs, {
              type: 'presence:friend-request',
              fromUserId: meta.userId,
              fromName: meta.name,
              fromAvatar: meta.avatar,
            });
          }
        }
        break;
      }

      case 'presence:accept-friend': {
        const meta = this.sockets.get(ws);
        if (!meta || !msg.fromUserId) return;
        await acceptFriendDb(this.env.MONGODB_URI, meta.userId, String(msg.fromUserId));
        const myFriends = await getFriendsDb(this.env.MONGODB_URI, meta.userId);
        const onlineIds = new Set(this.getOnlineList().map((u) => u.userId));
        this.send(ws, {
          type: 'presence:friends',
          friends: myFriends.friends.map((f) => ({ ...f, isOnline: onlineIds.has(f.userId) })),
          requests: myFriends.requests,
        });
        for (const [targetWs, targetMeta] of this.sockets.entries()) {
          if (targetMeta.userId === msg.fromUserId) {
            this.send(targetWs, {
              type: 'presence:friends-updated',
              message: `${meta.name} accepted your friend request!`,
            });
          }
        }
        break;
      }

      case 'presence:invite': {
        const meta = this.sockets.get(ws);
        if (!meta || !msg.toUserId || !msg.roomCode) return;
        for (const [targetWs, targetMeta] of this.sockets.entries()) {
          if (targetMeta.userId === msg.toUserId) {
            this.send(targetWs, {
              type: 'presence:invite',
              fromName: meta.name,
              roomCode: String(msg.roomCode),
              gameId: msg.gameId ? String(msg.gameId) : undefined,
            });
          }
        }
        break;
      }

      case 'dm:send': {
        const meta = this.sockets.get(ws);
        if (!meta || !msg.toUserId) return;
        const now = Date.now();
        if (now - (this.lastDmAt.get(meta.userId) || 0) < 250) return; // anti-spam
        this.lastDmAt.set(meta.userId, now);

        const text = String(msg.text || '').trim().slice(0, 600);
        const type: 'text' | 'invite' = msg.dmType === 'invite' ? 'invite' : 'text';
        if (!text) return;

        const saved = await saveDirectMessageDb(this.env.MONGODB_URI, {
          senderId: meta.userId,
          recipientId: String(msg.toUserId),
          senderName: meta.name,
          senderAvatar: meta.avatar,
          text,
          type,
          inviteMeta: msg.inviteMeta,
        });

        for (const [targetWs, targetMeta] of this.sockets.entries()) {
          if (targetMeta.userId === meta.userId || targetMeta.userId === String(msg.toUserId)) {
            this.send(targetWs, { type: 'dm:message', message: saved });
          }
        }
        break;
      }

      case 'dm:history': {
        const meta = this.sockets.get(ws);
        if (!meta || !msg.peerId) return;
        const messages = await getDirectHistoryDb(this.env.MONGODB_URI, meta.userId, String(msg.peerId), 50);
        this.send(ws, { type: 'dm:history', peerId: String(msg.peerId), messages });
        break;
      }

      case 'dm:conversations': {
        const meta = this.sockets.get(ws);
        if (!meta) return;
        const conversations = await getConversationsDb(this.env.MONGODB_URI, meta.userId);
        this.send(ws, { type: 'dm:conversations', conversations });
        break;
      }

      case 'dm:typing': {
        const meta = this.sockets.get(ws);
        if (!meta || !msg.toUserId) return;
        for (const [targetWs, targetMeta] of this.sockets.entries()) {
          if (targetMeta.userId === String(msg.toUserId)) {
            this.send(targetWs, { type: 'dm:typing', fromUserId: meta.userId });
          }
        }
        break;
      }

      case 'ping':
        this.send(ws, { type: 'pong' });
        break;
    }
  }
}

export class GameRoom extends DurableObject<Env> {
  private room: Room | null = null;
  private chat: ChatMessage[] = [];
  private sockets = new Map<WebSocket, string>(); // ws -> userId

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.blockConcurrencyWhile(async () => {
      this.room = (await this.ctx.storage.get<Room>('room')) || null;
      this.chat = (await this.ctx.storage.get<ChatMessage[]>('chat')) || [];
    });
  }

  private async persist() {
    if (this.room) {
      this.room.lastActivity = new Date().toISOString();
      await this.ctx.storage.put('room', this.room);
    }
    if (this.chat.length > 60) {
      this.chat = this.chat.slice(-60);
    }
    await this.ctx.storage.put('chat', this.chat);
  }

  private send(ws: WebSocket, msg: ServerRoomMessage) {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // closed
    }
  }

  private broadcastRoomState() {
    if (!this.room) return;
    for (const [ws, userId] of this.sockets.entries()) {
      const sanitized = this.sanitizeRoomForViewer(this.room, userId);
      this.send(ws, { type: 'room:state', room: sanitized });
    }
  }

  private broadcastEvent(event: string, payload: any, excludeUserId?: string) {
    for (const [ws, uid] of this.sockets.entries()) {
      if (excludeUserId && uid === excludeUserId) continue;
      this.send(ws, { type: 'game:event', event, payload });
    }
  }

  private broadcastChat(message: ChatMessage) {
    for (const ws of this.sockets.keys()) {
      this.send(ws, { type: 'chat:message', message });
    }
  }

  private sanitizeRoomForViewer(room: Room, viewerUserId: string): Room {
    let gameState = room.gameState;
    if (room.currentGame === 'scribble' && gameState) {
      gameState = sanitizeScribbleForPlayer(gameState, viewerUserId);
    } else if (room.currentGame === 'brain' && gameState) {
      gameState = sanitizeBrainForPlayer(gameState);
    } else if (room.currentGame === 'wordguess' && gameState) {
      gameState = sanitizeWordGuessForPlayer(gameState, viewerUserId);
    } else if (room.currentGame === 'hotwire' && gameState) {
      gameState = sanitizeHotWireForPlayer(gameState);
    } else if (room.currentGame === 'liarsvault' && gameState) {
      gameState = sanitizeLiarsVaultForPlayer(gameState, viewerUserId);
    } else if (room.currentGame === 'suspension' && gameState) {
      gameState = sanitizeSuspensionForPlayer(gameState, viewerUserId);
    }
    const leaderboard = [...room.players]
      .sort((a, b) => b.score - a.score)
      .map((p) => ({ userId: p.userId, name: p.name, avatar: p.avatar, score: p.score }));
    return { ...room, gameState, leaderboard };
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const code = url.searchParams.get('code') || 'ROOM1';

    if (request.method === 'GET' && request.headers.get('Upgrade') !== 'websocket') {
      return json({ exists: !!this.room, room: this.room ? this.sanitizeRoomForViewer(this.room, '') : null });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    server.addEventListener('message', async (evt) => {
      try {
        const msg = JSON.parse(String(evt.data)) as ClientRoomMessage;
        await this.handleMessage(server, code, msg);
      } catch {
        this.send(server, { type: 'error', message: 'Invalid message payload.' });
      }
    });

    const onDisconnect = async () => {
      const uid = this.sockets.get(server);
      this.sockets.delete(server);
      if (this.room && uid) {
        const player = this.room.players.find((p) => p.userId === uid);
        if (player) {
          const stillConnected = Array.from(this.sockets.values()).includes(uid);
          if (!stillConnected) {
            player.isConnected = false;
            if (player.isHost) {
              const nextHost = this.room.players.find((p) => p.isConnected);
              if (nextHost) {
                player.isHost = false;
                nextHost.isHost = true;
              }
            }
          }
        }
        await this.persist();
        this.broadcastRoomState();
      }
    };

    server.addEventListener('close', onDisconnect);
    server.addEventListener('error', onDisconnect);

    return new Response(null, { status: 101, webSocket: client });
  }

  private async handleMessage(ws: WebSocket, code: string, msg: ClientRoomMessage) {
    if (msg.type === 'ping') {
      this.send(ws, { type: 'pong' });
      return;
    }

    if (msg.type === 'room:join') {
      const userId = String(msg.userId || '').trim();
      const name = String(msg.name || 'Player').trim().slice(0, 20);
      const avatar = String(msg.avatar || 'Atlas');
      if (!userId) {
        this.send(ws, { type: 'error', message: 'Missing userId.' });
        return;
      }

      this.sockets.set(ws, userId);

      if (!this.room) {
        this.room = {
          code,
          players: [],
          currentGame: msg.initialGame || 'chess',
          gameStatus: 'lobby',
          gameState: null,
          round: 0,
          leaderboard: [],
          createdAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
          adminId: userId,
        };
      }

      let player = this.room.players.find((p) => p.userId === userId);
      if (player) {
        player.isConnected = true;
        player.name = name || player.name;
        player.avatar = avatar || player.avatar;
      } else {
        const hasHost = this.room.players.some((p) => p.isHost && p.isConnected);
        player = {
          id: userId,
          userId,
          name,
          avatar,
          isHost: !hasHost,
          score: 0,
          isReady: false,
          isConnected: true,
          niche: 'mixed trivia',
          difficulty: 'medium',
        };
        this.room.players.push(player);
      }

      await this.persist();
      this.send(ws, { type: 'chat:history', messages: this.chat });
      this.broadcastRoomState();
      return;
    }

    const userId = this.sockets.get(ws);
    if (!this.room || !userId) return;
    const player = this.room.players.find((p) => p.userId === userId);

    switch (msg.type) {
      case 'room:leave': {
        this.room.players = this.room.players.filter((p) => p.userId !== userId);
        this.sockets.delete(ws);
        if (player?.isHost) {
          const nextHost = this.room.players.find((p) => p.isConnected);
          if (nextHost) nextHost.isHost = true;
        }
        await this.persist();
        this.broadcastRoomState();
        ws.close(1000, 'Left room');
        break;
      }

      case 'player:preferences': {
        if (player) {
          player.niche = msg.niche;
          player.difficulty = msg.difficulty;
          await this.persist();
          this.broadcastRoomState();
        }
        break;
      }

      case 'player:ready': {
        if (player) {
          player.isReady = Boolean(msg.ready);
          await this.persist();
          this.broadcastRoomState();
          const connected = this.room.players.filter((p) => p.isConnected);
          if (connected.length > 0 && connected.every((p) => p.isReady) && this.room.gameStatus === 'lobby') {
            this.broadcastEvent('room:all_ready', { gameType: this.room.currentGame || 'chess' });
          }
        }
        break;
      }

      case 'room:nudge': {
        if (!player?.isHost) return;
        this.broadcastEvent('room:nudge', { fromName: player.name });
        break;
      }

      case 'chat:send': {
        if (!player) return;
        const text = String(msg.message || '').trim().slice(0, 280);
        if (!text) return;
        const entry: ChatMessage = {
          id: crypto.randomUUID(),
          playerId: userId,
          playerName: player.name,
          avatar: player.avatar,
          message: text,
          timestamp: new Date().toISOString(),
        };
        this.chat.push(entry);
        await this.persist();
        this.broadcastChat(entry);
        break;
      }

      case 'game:select': {
        if (!player?.isHost) return;
        this.room.currentGame = msg.gameType;
        await this.persist();
        this.broadcastRoomState();
        break;
      }

      case 'game:start': {
        if (!player?.isHost) {
          this.send(ws, { type: 'error', message: 'Only the host can start the game.' });
          return;
        }
        const gameType: MultiplayerGameId = msg.gameType || this.room.currentGame || 'chess';
        await this.startGame(gameType, msg.options || {});
        break;
      }

      case 'game:rematch': {
        if (!this.room.currentGame) return;
        await this.startGame(this.room.currentGame, {});
        break;
      }

      case 'game:abort': {
        if (!player?.isHost) return;
        this.room.gameStatus = 'lobby';
        this.room.gameState = null;
        await this.persist();
        this.broadcastRoomState();
        break;
      }

      case 'game:input': {
        await this.handleGameInput(ws, userId, msg.data);
        break;
      }

      case 'voice:join': {
        this.broadcastEvent('voice:peer-joined', { userId, name: player?.name || 'Player' }, userId);
        break;
      }

      case 'voice:leave': {
        this.broadcastEvent('voice:peer-left', { userId }, userId);
        break;
      }

      case 'voice:mute': {
        this.broadcastEvent('voice:peer-mute', { userId, muted: Boolean(msg.muted) }, userId);
        break;
      }

      case 'voice:signal': {
        const targetId = String(msg.toUserId || '');
        if (!targetId) break;
        for (const [targetWs, uid] of this.sockets.entries()) {
          if (uid === targetId) {
            this.send(targetWs, {
              type: 'game:event',
              event: 'voice:signal',
              payload: { fromUserId: userId, signal: msg.signal },
            });
          }
        }
        break;
      }
    }
  }

  private async startGame(gameType: MultiplayerGameId, options: Record<string, any>) {
    if (!this.room) return;
    this.room.currentGame = gameType;
    this.room.gameStatus = 'playing';
    this.room.round = 1;

    switch (gameType) {
      case 'chess': {
        const minutes = Number(options.timeControlMinutes ?? 5);
        this.room.gameState = initChessState(this.room.players, minutes);
        break;
      }
      case 'connect4': {
        this.room.gameState = initConnect4State(this.room.players);
        break;
      }
      case 'checkers': {
        this.room.gameState = initCheckersState(this.room.players);
        break;
      }
      case 'scribble': {
        this.room.players.forEach((p) => (p.score = 0));
        this.room.gameState = initScribbleState(this.room.players, 1);
        break;
      }
      case 'brain': {
        this.room.players.forEach((p) => (p.score = 0));
        const active = this.room.players.filter((p) => p.isConnected);
        const categories = Array.from(new Set(active.map((p) => p.niche || 'mixed trivia')));
        const difficulties = Array.from(new Set(active.map((p) => p.difficulty || 'medium')));
        const questions = await generateTriviaQuestions(this.env.GROQ_API_KEY, categories, 8, difficulties);
        this.room.gameState = initBrainState(questions);
        break;
      }
      case 'wordguess': {
        this.room.gameState = initWordGuessState(this.room.players);
        break;
      }
      case 'memory': {
        this.room.gameState = initMemoryDuelState(this.room.players);
        break;
      }
      case 'minesweeper':
      case '2048':
      case 'snake':
      case 'skyflap':
      case 'tetris': {
        const dur = gameType === 'minesweeper' ? 180 : 90;
        this.room.gameState = initScoreRaceState(this.room.players, gameType, dur);
        break;
      }
      case 'hotwire': {
        this.room.gameState = initHotWireState(this.room.players);
        break;
      }
      case 'liarsvault': {
        this.room.gameState = initLiarsVaultState(this.room.players);
        break;
      }
      case 'hexcollapse': {
        this.room.gameState = initHexCollapseState(this.room.players);
        break;
      }
      case 'sabotage99': {
        this.room.gameState = initSabotage99State(this.room.players);
        break;
      }
      case 'suspension': {
        this.room.gameState = initSuspensionState(this.room.players);
        break;
      }
    }

    await this.persist();
    this.broadcastRoomState();
  }

  private async handleGameInput(ws: WebSocket, userId: string, data: any) {
    if (!this.room || !this.room.currentGame || !this.room.gameState) return;
    const game = this.room.currentGame;
    const participants = this.room.players.map((p) => p.userId);

    if (game === 'chess') {
      const res = applyChessInput(this.room.gameState, userId, data);
      if (res.error) return this.send(ws, { type: 'error', message: res.error });
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'chess', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'connect4') {
      const res = applyConnect4Input(this.room.gameState, userId, data);
      if (res.error) return this.send(ws, { type: 'error', message: res.error });
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'connect4', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'checkers') {
      const res = applyCheckersInput(this.room.gameState, userId, data);
      if (res.error) return this.send(ws, { type: 'error', message: res.error });
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'checkers', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'scribble') {
      if (data?.action === 'start_next_round') {
        const cur = this.room.gameState;
        if (cur.round >= cur.maxRounds) {
          this.room.gameState = { ...cur, status: 'gameover' };
          this.room.gameStatus = 'gameover';
        } else {
          this.room.gameState = initScribbleState(this.room.players, cur.round + 1, cur.maxRounds);
        }
        await this.persist();
        this.broadcastRoomState();
        return;
      }

      const res = applyScribbleInput(this.room.gameState, this.room.players, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.stroke) {
          this.broadcastEvent('scribble:stroke', res.stroke, userId);
          await this.ctx.storage.put('room', this.room);
          return;
        }
        if (res.cleared) {
          this.broadcastEvent('scribble:clear', {});
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'brain') {
      const res = applyBrainInput(this.room.gameState, this.room.players, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'brain', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'wordguess') {
      const res = applyWordGuessInput(this.room.gameState, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'wordguess', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'memory') {
      const res = applyMemoryDuelInput(this.room.gameState, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'memory', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'minesweeper' || game === '2048' || game === 'snake' || game === 'skyflap' || game === 'tetris') {
      const res = applyScoreRaceInput(this.room.gameState, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, game, res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'hotwire') {
      const res = applyHotWireInput(this.room.gameState, this.room.players, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'hotwire', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'liarsvault') {
      const res = applyLiarsVaultInput(this.room.gameState, this.room.players, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'liarsvault', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'hexcollapse') {
      const res = applyHexCollapseInput(this.room.gameState, this.room.players, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'hexcollapse', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'sabotage99') {
      const res = applySabotage99Input(this.room.gameState, this.room.players, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'sabotage99', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
      return;
    }

    if (game === 'suspension') {
      const res = applySuspensionInput(this.room.gameState, this.room.players, userId, data);
      if (res.changed) {
        this.room.gameState = res.state;
        if (res.gameOver) {
          this.room.gameStatus = 'gameover';
          if (res.winnerUserId) {
            const w = this.room.players.find((p) => p.userId === res.winnerUserId);
            if (w) w.score += 1;
          }
          this.ctx.waitUntil(recordMatchResultDb(this.env.MONGODB_URI, 'suspension', res.winnerUserId, participants));
        }
        await this.persist();
        this.broadcastRoomState();
      }
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return json({
        ok: true,
        runtime: 'cloudflare-workers-do',
        mongoConfigured: Boolean(env.MONGODB_URI),
        groqConfigured: Boolean(env.GROQ_API_KEY),
      });
    }

    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      const code = generateRoomCode();
      return json({ code });
    }

    const roomCheck = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]+)$/i);
    if (roomCheck && request.method === 'GET') {
      const code = roomCheck[1].toUpperCase();
      const id = env.GAME_ROOM.idFromName(code);
      const stub = env.GAME_ROOM.get(id);
      return stub.fetch(new Request(`https://do/info?code=${code}`));
    }

    if (url.pathname === '/ws/presence') {
      const id = env.PRESENCE_ROOM.idFromName('global');
      const stub = env.PRESENCE_ROOM.get(id);
      return stub.fetch(request);
    }

    const wsRoomMatch = url.pathname.match(/^\/ws\/room\/([A-Z0-9]+)$/i);
    if (wsRoomMatch) {
      const code = wsRoomMatch[1].toUpperCase();
      const id = env.GAME_ROOM.idFromName(code);
      const stub = env.GAME_ROOM.get(id);
      const nextUrl = new URL(request.url);
      nextUrl.searchParams.set('code', code);
      return stub.fetch(new Request(nextUrl.toString(), request));
    }

    return json({ error: 'Not found' }, 404);
  },
};
