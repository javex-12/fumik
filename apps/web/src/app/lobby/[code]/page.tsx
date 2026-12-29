"use client";

import { use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MULTIPLAYER_GAMES, getGameMeta } from "@fumik/shared/constants";
import type { MultiplayerGameId } from "@fumik/shared/types";
import { useRealtime } from "@/lib/realtime";
import ToastCenter from "@/components/ToastCenter";
import SocialDrawer from "@/components/SocialDrawer";
import FumikGameShell from "@/components/FumikGameShell";
import GameArtwork from "@/components/GameArtwork";
import ChessBoard from "@/components/games/ChessBoard";
import Connect4Board from "@/components/games/Connect4Board";
import CheckersBoard from "@/components/games/CheckersBoard";
import ScribbleCanvas from "@/components/games/ScribbleCanvas";
import BrainWarView from "@/components/games/BrainWarView";
import { Check, Copy, Crown, MessageSquare, Play, Square, Users } from "lucide-react";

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

  useEffect(() => {
    if (!userId) return;
    connectToRoom(code, initialGame);
  }, [userId, code, initialGame, connectToRoom]);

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
  const activeMeta = getGameMeta(room.currentGame || initialGame);
  const isPlaying = room.gameStatus === "playing" || room.gameStatus === "gameover";
  const sendInput = (data: any) => sendRoom({ type: "game:input", data });
  const rematch = () => sendRoom({ type: "game:rematch" });

  return (
    <FumikGameShell
      title={activeMeta?.name || "Fumik Room"}
      subtitle={`Room ${room.code} • ${room.players.filter((p) => p.isConnected).length} online`}
      onBack={leaveRoom}
      statusPill={
        <span
          className={`w-2 h-2 rounded-full ${isRoomConnected ? "bg-[#18d88b]" : "bg-[#ff5c28] animate-pulse"}`}
        />
      }
      rightSlot={
        <>
          <button
            onClick={copyInvite}
            className="h-9 px-3 rounded-xl bg-[#ff5c28]/15 hover:bg-[#ff5c28]/25 border border-[#ff5c28]/35 text-[#ff865f] text-xs font-bold flex items-center gap-1.5 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Invite"}</span>
          </button>

          <button
            onClick={() => {
              setSocialTab("online");
              setSocialOpen(true);
            }}
            className="w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center"
            title="Friends"
          >
            <Users className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              setSocialTab("chat");
              setSocialOpen(true);
            }}
            className="relative w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center"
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
              className="w-9 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 flex items-center justify-center transition"
              title="Back to lobby"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
        </>
      }
    >
      <ToastCenter />
      <SocialDrawer
        open={socialOpen}
        onClose={() => setSocialOpen(false)}
        defaultTab={socialTab}
        roomCode={room.code}
      />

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
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="fumik-panel rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  Players ({room.players.filter((p) => p.isConnected).length})
                </h2>
                <button
                  onClick={copyInvite}
                  className="text-xs font-bold text-[#ff5c28] hover:text-[#ff7143]"
                >
                  + Invite Link
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {room.players.map((p) => (
                  <div
                    key={p.userId}
                    className={`flex items-center gap-3 p-3 rounded-2xl border ${
                      p.isConnected
                        ? "bg-white/[0.03] border-white/[0.08]"
                        : "bg-black/20 border-transparent opacity-40"
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.avatar || "Atlas"}`}
                        alt=""
                        className="w-10 h-10 rounded-xl bg-[#07090e]"
                      />
                      {p.isHost && (
                        <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 rounded-full bg-[#ff5c28] text-[#0b0d12] flex items-center justify-center">
                          <Crown className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                        {p.name}
                        {p.userId === userId && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8b95a7]">
                        {p.isHost ? "Host" : "Player"} • {p.score} pts
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="fumik-panel rounded-3xl p-5 space-y-4">
              <h2 className="text-base font-bold text-white">
                {isHost ? "Select Game" : "Current Game"}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MULTIPLAYER_GAMES.map((g) => {
                  const selected = (room.currentGame || initialGame) === g.id;
                  return (
                    <button
                      key={g.id}
                      disabled={!isHost}
                      onClick={() => sendRoom({ type: "game:select", gameType: g.id as MultiplayerGameId })}
                      className={`rounded-2xl border overflow-hidden text-left transition ${
                        selected
                          ? "border-[#ff5c28] bg-[#ff5c28]/10"
                          : "border-white/[0.08] bg-white/[0.02] hover:border-white/20"
                      }`}
                    >
                      <div className="h-20 border-b border-white/[0.06] overflow-hidden">
                        <GameArtwork gameId={g.id} />
                      </div>
                      <div className="p-3">
                        <div className="text-sm font-bold text-white">{g.name}</div>
                        <div className="text-[11px] text-[#8b95a7]">{g.duration}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 fumik-panel rounded-3xl overflow-hidden">
            <div className="h-32 border-b border-white/[0.06] overflow-hidden">
              <GameArtwork gameId={activeMeta?.id || "chess"} />
            </div>
            <div className="p-5 space-y-5">
              <div>
                <h3 className="text-xl font-bold text-white">{activeMeta?.name || "Game"}</h3>
                <p className="text-xs text-[#8b95a7] mt-1 leading-relaxed">{activeMeta?.description}</p>
              </div>

              {room.currentGame === "chess" && isHost && (
                <div className="space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7]">
                    Clock Control
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: "1m", val: 1 },
                      { label: "3m", val: 3 },
                      { label: "5m", val: 5 },
                      { label: "Off", val: 0 },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        onClick={() => setChessMinutes(opt.val)}
                        className={`py-2 rounded-xl text-xs font-bold transition ${
                          chessMinutes === opt.val
                            ? "bg-[#ff5c28] text-[#0b0d12]"
                            : "bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {room.currentGame === "brain" && (
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] block mb-1">
                      Category Vote
                    </label>
                    <select
                      value={me?.niche || "mixed trivia"}
                      onChange={(e) =>
                        sendRoom({
                          type: "player:preferences",
                          niche: e.target.value,
                          difficulty: me?.difficulty || "medium",
                        })
                      }
                      className="w-full bg-[#07090e] border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none"
                    >
                      <option value="mixed trivia">Mixed Trivia</option>
                      <option value="science">Science & Space</option>
                      <option value="history">History</option>
                      <option value="geography">Geography</option>
                      <option value="technology">Technology</option>
                      <option value="pop culture">Pop Culture</option>
                      <option value="sports">Sports</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["easy", "medium", "hard"] as const).map((d) => (
                      <button
                        key={d}
                        onClick={() =>
                          sendRoom({
                            type: "player:preferences",
                            niche: me?.niche || "mixed trivia",
                            difficulty: d,
                          })
                        }
                        className={`py-1.5 rounded-lg text-[11px] font-bold capitalize ${
                          (me?.difficulty || "medium") === d
                            ? "bg-[#ff5c28] text-[#0b0d12]"
                            : "bg-white/5 text-slate-400"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isHost ? (
                <button
                  onClick={() =>
                    sendRoom({
                      type: "game:start",
                      gameType: room.currentGame || initialGame,
                      options: room.currentGame === "chess" ? { timeControlMinutes: chessMinutes } : {},
                    })
                  }
                  className="w-full h-12 rounded-xl fumik-btn-primary text-sm flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" /> Start Game
                </button>
              ) : (
                <div className="rounded-xl bg-white/[0.03] border border-dashed border-white/15 p-4 text-center text-xs text-[#8b95a7]">
                  Waiting for host to start...
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </FumikGameShell>
  );
}
