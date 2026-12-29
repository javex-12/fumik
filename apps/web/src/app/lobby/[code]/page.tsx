"use client";

import { use, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ROOM_GAMES, getGameMeta } from "@fumik/shared/constants";
import type { MultiplayerGameId } from "@fumik/shared/types";
import { useRealtime } from "@/lib/realtime";
import { sfx } from "@/lib/sfx";
import ToastCenter from "@/components/ToastCenter";
import SocialDrawer from "@/components/SocialDrawer";
import FumikGameShell from "@/components/FumikGameShell";
import GameArtwork from "@/components/GameArtwork";
import PreGameModal from "@/components/PreGameModal";
import WinCelebration from "@/components/WinCelebration";
import VoiceBar from "@/components/VoiceBar";
import ChessBoard from "@/components/games/ChessBoard";
import Connect4Board from "@/components/games/Connect4Board";
import CheckersBoard from "@/components/games/CheckersBoard";
import ScribbleCanvas from "@/components/games/ScribbleCanvas";
import BrainWarView from "@/components/games/BrainWarView";
import WordStrikeMP from "@/components/games/WordStrikeMP";
import MemoryDuelMP from "@/components/games/MemoryDuelMP";
import ScoreRaceMP from "@/components/games/ScoreRaceMP";
import HotWireMP from "@/components/games/HotWireMP";
import LiarsVaultMP from "@/components/games/LiarsVaultMP";
import HexCollapseMP from "@/components/games/HexCollapseMP";
import Sabotage99MP from "@/components/games/Sabotage99MP";
import SuspensionMP from "@/components/games/SuspensionMP";
import { Bell, BookOpen, Check, Copy, Crown, MessageSquare, Play, Square, Users } from "lucide-react";

export default function LobbyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const searchParams = useSearchParams();
  const initialGame = (searchParams.get("game") as MultiplayerGameId) || "chess";

  const {
    userId,
    room,
    isRoomConnected,
    connectToRoom,
    sendRoom,
    leaveRoom,
    lastGameEvent,
    addNotice,
    chatMessages,
  } = useRealtime();

  const [socialOpen, setSocialOpen] = useState(false);
  const [socialTab, setSocialTab] = useState<"online" | "friends" | "chat">("chat");
  const [copied, setCopied] = useState(false);
  const [chessMinutes, setChessMinutes] = useState(5);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [gameQueue, setGameQueue] = useState<MultiplayerGameId[]>([]);
  const lastSeqRef = useRef(0);

  const toggleQueueGame = (id: MultiplayerGameId) => {
    setGameQueue((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const launchNextInQueue = () => {
    if (!isHost) return;
    if (gameQueue.length > 0) {
      const [nextGame, ...rest] = gameQueue;
      setGameQueue(rest);
      sendRoom({
        type: "game:start",
        gameType: nextGame,
        options: nextGame === "chess" ? { timeControlMinutes: chessMinutes } : {},
      });
    } else {
      sendRoom({ type: "game:abort" });
    }
  };

  useEffect(() => {
    if (!userId) return;
    connectToRoom(code, initialGame);
  }, [userId, code, initialGame, connectToRoom]);

  // Handle all-ready countdown & host nudge events
  useEffect(() => {
    if (!lastGameEvent || lastGameEvent.seq === lastSeqRef.current) return;
    lastSeqRef.current = lastGameEvent.seq;

    if (lastGameEvent.event === "room:nudge") {
      sfx.tap();
      addNotice(`${lastGameEvent.payload?.fromName || "Host"} nudged you — tap Ready!`, "info");
    }

    if (lastGameEvent.event === "room:all_ready") {
      setCountdown(3);
      sfx.countdown(false);
    }
  }, [lastGameEvent, addNotice]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      sfx.countdown(true);
      setCountdown(null);
      const me = room?.players.find((p) => p.userId === userId);
      if (me?.isHost && room?.gameStatus === "lobby") {
        sendRoom({
          type: "game:start",
          gameType: room.currentGame || initialGame,
          options: room.currentGame === "chess" ? { timeControlMinutes: chessMinutes } : {},
        });
      }
      return;
    }
    const t = window.setTimeout(() => {
      sfx.countdown(false);
      setCountdown((c) => (c !== null ? c - 1 : null));
    }, 850);
    return () => window.clearTimeout(t);
  }, [countdown, room, userId, sendRoom, initialGame, chessMinutes]);

  const copyInvite = async () => {
    try {
      const url = `${window.location.origin}/lobby/${code.toUpperCase()}?game=${room?.currentGame || initialGame}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      addNotice("Invite link copied", "success");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      addNotice("Could not copy link", "error");
    }
  };

  if (!room) {
    return (
      <FumikGameShell title={`Room ${code.toUpperCase()}`} subtitle="Connecting..." onBack={leaveRoom}>
        <ToastCenter />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          <div className="w-9 h-9 rounded-full border-2 border-[#ff5c28] border-t-transparent animate-spin" />
          <p className="text-sm text-[#8b95a7]">Joining room {code.toUpperCase()}...</p>
        </div>
      </FumikGameShell>
    );
  }

  const me = room.players.find((p) => p.userId === userId);
  const isHost = Boolean(me?.isHost);
  const connectedPlayers = room.players.filter((p) => p.isConnected);
  const readyCount = connectedPlayers.filter((p) => p.isReady).length;
  const allReady = connectedPlayers.length > 0 && readyCount === connectedPlayers.length;
  const activeMeta = getGameMeta(room.currentGame || initialGame);
  const isPlaying = room.gameStatus === "playing" || room.gameStatus === "gameover";
  const sendInput = (data: any) => sendRoom({ type: "game:input", data });
  const rematch = () => sendRoom({ type: "game:rematch" });

  // Smart filtering based on how many connected players are in the room
  const playerCount = connectedPlayers.length;
  const compatibleGames = ROOM_GAMES.filter((g) => g.maxPlayers >= playerCount);
  const incompatibleGames = ROOM_GAMES.filter((g) => g.maxPlayers < playerCount);
  const activeTooSmall = activeMeta ? activeMeta.maxPlayers < playerCount : false;

  // Determine winner across all 12 game engines for the celebration overlay
  let winnerUserId: string | undefined;
  let isDrawGame = false;
  if (room.gameStatus === "gameover" && room.gameState) {
    const gs = room.gameState;
    if (room.currentGame === "chess") {
      if (gs.winner === "draw") isDrawGame = true;
      else winnerUserId = gs.winner === "w" ? gs.whiteUserId : gs.blackUserId;
    } else if (room.currentGame === "connect4") {
      if (gs.winner === "draw") isDrawGame = true;
      else winnerUserId = gs.winnerUserId || gs.playerOrder?.[Number(gs.winner) - 1];
    } else if (room.currentGame === "checkers") {
      winnerUserId = gs.winner === 1 ? gs.redUserId : gs.blackUserId;
    } else if (gs.winnerUserId) {
      winnerUserId = gs.winnerUserId;
    } else {
      winnerUserId = [...room.players].sort((a, b) => b.score - a.score)[0]?.userId;
    }
  }
  const winnerPlayer = winnerUserId ? room.players.find((p) => p.userId === winnerUserId) : undefined;

  const toggleReady = () => {
    const next = !me?.isReady;
    if (next) sfx.ready();
    else sfx.tap();
    sendRoom({ type: "player:ready", ready: next });
  };

  return (
    <FumikGameShell
      title={activeMeta?.name || "Fumik Room"}
      subtitle={`Room ${room.code} • ${connectedPlayers.length} online`}
      onBack={leaveRoom}
      statusPill={
        <span className={`w-2 h-2 rounded-full ${isRoomConnected ? "bg-[#18d88b]" : "bg-[#ff5c28] animate-pulse"}`} />
      }
      rightSlot={
        <>
          <VoiceBar />
          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={() => setRulesOpen(true)}
              className="w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center"
              title="Rules"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              onClick={copyInvite}
              className="h-9 px-3 rounded-xl bg-[#ff5c28]/15 hover:bg-[#ff5c28]/25 border border-[#ff5c28]/35 text-[#ff865f] text-xs font-bold flex items-center gap-1.5 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Invite"}</span>
            </button>
            <button
              onClick={() => { setSocialTab("online"); setSocialOpen(true); }}
              className="w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center"
              title="Friends"
            >
              <Users className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => { setSocialTab("chat"); setSocialOpen(true); }}
            className="relative w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center shrink-0"
            title="Chat"
          >
            <MessageSquare className="w-4 h-4" />
            {chatMessages.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#ff5c28]" />
            )}
          </button>
          {isPlaying && isHost && (
            <button
              onClick={() => sendRoom({ type: "game:abort" })}
              className="hidden md:flex w-9 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 items-center justify-center transition"
              title="Back to lobby"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
        </>
      }
      mobileBarSlot={
        <div className="flex items-center gap-1.5 w-full justify-between">
          <div className="flex items-center gap-1.5">
            <button
              onClick={copyInvite}
              className="h-8 px-2.5 rounded-lg bg-[#ff5c28]/15 border border-[#ff5c28]/35 text-[#ff865f] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? "Copied" : "Invite"}
            </button>
            <button
              onClick={() => setRulesOpen(true)}
              className="h-8 px-2.5 rounded-lg fumik-btn-ghost text-[11px] flex items-center gap-1 whitespace-nowrap"
            >
              <BookOpen className="w-3 h-3" /> Rules
            </button>
            <button
              onClick={() => { setSocialTab("online"); setSocialOpen(true); }}
              className="h-8 px-2.5 rounded-lg fumik-btn-ghost text-[11px] flex items-center gap-1 whitespace-nowrap"
            >
              <Users className="w-3 h-3" /> Friends
            </button>
          </div>
          {isPlaying && isHost && (
            <button
              onClick={() => sendRoom({ type: "game:abort" })}
              className="h-8 px-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Square className="w-3 h-3 fill-current" /> End
            </button>
          )}
        </div>
      }
    >
      <ToastCenter />
      <SocialDrawer open={socialOpen} onClose={() => setSocialOpen(false)} defaultTab={socialTab} roomCode={room.code} />
      <PreGameModal
        open={rulesOpen}
        gameId={room.currentGame || initialGame}
        mode="multiplayer"
        onClose={() => setRulesOpen(false)}
        onReady={() => {
          setRulesOpen(false);
          if (!me?.isReady) sendRoom({ type: "player:ready", ready: true });
        }}
      />

      {/* Synced 3-2-1 Countdown Overlay */}
      {countdown !== null && (
        <div className="fixed inset-0 z-[190] bg-[#07090e]/85 backdrop-blur-md flex flex-col items-center justify-center gap-3">
          <div className="text-xs font-bold uppercase tracking-[0.3em] text-[#ff5c28]">Everyone Ready</div>
          <div className="font-display text-8xl font-bold text-white">{countdown > 0 ? countdown : "GO!"}</div>
        </div>
      )}

      {/* Win State Celebration Overlay */}
      {room.gameStatus === "gameover" && (
        <WinCelebration
          winnerName={winnerPlayer?.name || "Champion"}
          winnerAvatar={winnerPlayer?.avatar}
          gameName={activeMeta?.name || "Game"}
          isDraw={isDrawGame}
          leaderboard={room.players}
          onRematch={rematch}
          onBackToLobby={isHost ? launchNextInQueue : undefined}
        />
      )}

      {isPlaying ? (
        <div className="flex-1 flex items-center justify-center w-full">
          {room.currentGame === "chess" && (
            <ChessBoard
              mode="online"
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              onMove={(from, to, promotion) => sendInput({ action: "move", from, to, promotion })}
              onAction={(action) => sendInput({ action })}
              onRematch={rematch}
            />
          )}
          {room.currentGame === "connect4" && (
            <Connect4Board
              mode="online"
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              onDrop={(col) => sendInput({ col })}
              onRematch={rematch}
            />
          )}
          {room.currentGame === "checkers" && (
            <CheckersBoard
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              onMove={(fromR, fromC, toR, toC) => sendInput({ fromR, fromC, toR, toC })}
              onRematch={rematch}
            />
          )}
          {room.currentGame === "scribble" && (
            <ScribbleCanvas
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              isHost={isHost}
              lastEvent={lastGameEvent}
              onInput={sendInput}
              onRematch={rematch}
            />
          )}
          {room.currentGame === "brain" && (
            <BrainWarView
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              isHost={isHost}
              onInput={sendInput}
              onRematch={rematch}
            />
          )}
          {room.currentGame === "wordguess" && (
            <WordStrikeMP
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              onGuess={(word) => sendInput({ word })}
              onRematch={rematch}
            />
          )}
          {room.currentGame === "memory" && (
            <MemoryDuelMP
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              isHost={isHost}
              onInput={sendInput}
              onRematch={rematch}
            />
          )}
          {(room.currentGame === "2048" ||
            room.currentGame === "snake" ||
            room.currentGame === "skyflap" ||
            room.currentGame === "tetris" ||
            room.currentGame === "minesweeper") && (
            <ScoreRaceMP
              gameId={room.currentGame}
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              isHost={isHost}
              onInput={sendInput}
              onRematch={rematch}
            />
          )}
          {room.currentGame === "hotwire" && (
            <HotWireMP
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              isHost={isHost}
              onInput={sendInput}
            />
          )}
          {room.currentGame === "liarsvault" && (
            <LiarsVaultMP
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              onInput={sendInput}
            />
          )}
          {room.currentGame === "hexcollapse" && (
            <HexCollapseMP
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              onInput={sendInput}
            />
          )}
          {room.currentGame === "sabotage99" && (
            <Sabotage99MP
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              onInput={sendInput}
            />
          )}
          {room.currentGame === "suspension" && (
            <SuspensionMP
              state={room.gameState}
              players={room.players}
              myUserId={userId}
              isHost={isHost}
              onInput={sendInput}
            />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="fumik-panel rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-white">
                    Players ({connectedPlayers.length})
                  </h2>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    allReady ? "bg-[#18d88b]/20 text-[#18d88b]" : "bg-[#ff5c28]/15 text-[#ff865f]"
                  }`}>
                    {readyCount}/{connectedPlayers.length} Ready
                  </span>
                </div>
                {isHost && !allReady && connectedPlayers.length > 1 && (
                  <button
                    onClick={() => sendRoom({ type: "room:nudge" })}
                    className="px-2.5 py-1 rounded-lg fumik-btn-ghost text-[11px] font-semibold flex items-center gap-1"
                  >
                    <Bell className="w-3 h-3 text-[#ff5c28]" /> Nudge
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {room.players.map((p) => (
                  <div
                    key={p.userId}
                    className={`flex items-center gap-3 p-3 rounded-2xl border transition ${
                      !p.isConnected
                        ? "bg-black/20 border-transparent opacity-40"
                        : p.isReady
                        ? "bg-[#18d88b]/10 border-[#18d88b]/40"
                        : "bg-white/[0.03] border-white/[0.08]"
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.avatar || "Atlas"}`}
                        alt=""
                        className="w-10 h-10 rounded-xl bg-[#07090e]"
                      />
                      {p.isHost && (
                        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#ff5c28] text-[#0b0d12] flex items-center justify-center">
                          <Crown className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                        {p.name}
                        {p.userId === userId && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300">You</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8b95a7]">{p.isHost ? "Host" : "Player"} • {p.score} pts</div>
                    </div>
                    <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                      p.isReady ? "bg-[#18d88b] text-[#07110d]" : "bg-white/5 text-slate-500"
                    }`}>
                      {p.isReady ? "Ready" : "Waiting"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="fumik-panel rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-white">
                  {isHost ? "Select Game" : "Current Game"}
                </h2>
                <span className="text-[11px] font-semibold text-[#18d88b]">
                  {compatibleGames.length} fit{compatibleGames.length === 1 ? "s" : ""} {playerCount}P
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {compatibleGames.map((g) => {
                  const selected = (room.currentGame || initialGame) === g.id;
                  return (
                    <div
                      key={g.id}
                      className={`rounded-2xl border overflow-hidden text-left transition ${
                        selected ? "border-[#ff5c28] bg-[#ff5c28]/10" : "border-white/[0.08] bg-white/[0.02] hover:border-white/20"
                      }`}
                    >
                      <button
                        disabled={!isHost}
                        onClick={() => sendRoom({ type: "game:select", gameType: g.id as MultiplayerGameId })}
                        className="w-full text-left"
                      >
                        <div className="h-18 sm:h-20 border-b border-white/[0.06] overflow-hidden">
                          <GameArtwork gameId={g.id} />
                        </div>
                        <div className="p-2.5 pb-1.5">
                          <div className="text-xs sm:text-sm font-bold text-white truncate">{g.name}</div>
                          <div className="text-[10px] text-[#8b95a7]">{g.minPlayers}–{g.maxPlayers}P • {g.duration}</div>
                        </div>
                      </button>
                      {isHost && (
                        <div className="px-2.5 pb-2.5">
                          <button
                            onClick={() => toggleQueueGame(g.id as MultiplayerGameId)}
                            className={`w-full py-1 rounded-lg text-[10px] font-bold transition ${
                              gameQueue.includes(g.id as MultiplayerGameId)
                                ? "bg-[#18d88b] text-[#07110d]"
                                : "bg-white/5 hover:bg-white/10 text-slate-300"
                            }`}
                          >
                            {gameQueue.includes(g.id as MultiplayerGameId)
                              ? `Queued #${gameQueue.indexOf(g.id as MultiplayerGameId) + 1}`
                              : "+ Add to Playlist"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {incompatibleGames.length > 0 && (
                <div className="pt-2 border-t border-white/[0.06] space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#5e687a]">
                    Too many players ({playerCount} in room)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {incompatibleGames.map((g) => (
                      <span
                        key={g.id}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.05] text-[10px] text-[#5e687a]"
                      >
                        {g.name} (max {g.maxPlayers}P)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 fumik-panel rounded-3xl overflow-hidden">
            <div className="h-28 border-b border-white/[0.06] overflow-hidden">
              <GameArtwork gameId={activeMeta?.id || "chess"} />
            </div>
            <div className="p-5 space-y-4">
              <div>
                <h3 className="text-xl font-bold text-white">{activeMeta?.name || "Game"}</h3>
                <p className="text-xs text-[#8b95a7] mt-1 leading-relaxed">{activeMeta?.description}</p>
              </div>

              {room.currentGame === "chess" && isHost && (
                <div className="grid grid-cols-4 gap-1.5">
                  {[{ label: "1m", val: 1 }, { label: "3m", val: 3 }, { label: "5m", val: 5 }, { label: "Off", val: 0 }].map((opt) => (
                    <button
                      key={opt.val}
                      onClick={() => setChessMinutes(opt.val)}
                      className={`py-2 rounded-xl text-xs font-bold transition ${
                        chessMinutes === opt.val ? "bg-[#ff5c28] text-[#0b0d12]" : "bg-white/5 text-slate-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={toggleReady}
                className={`w-full h-12 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                  me?.isReady
                    ? "bg-[#18d88b] text-[#07110d]"
                    : "fumik-btn-primary"
                }`}
              >
                <Check className="w-4 h-4" />
                {me?.isReady ? "Ready! (Tap to cancel)" : "I'm Ready"}
              </button>

              {isHost && (
                <button
                  disabled={activeTooSmall}
                  onClick={() =>
                    sendRoom({
                      type: "game:start",
                      gameType: room.currentGame || initialGame,
                      options: room.currentGame === "chess" ? { timeControlMinutes: chessMinutes } : {},
                    })
                  }
                  className="w-full h-10 rounded-xl fumik-btn-ghost text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {activeTooSmall ? `Pick a game for ${playerCount}P` : "Force Start Now"}
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </FumikGameShell>
  );
}
