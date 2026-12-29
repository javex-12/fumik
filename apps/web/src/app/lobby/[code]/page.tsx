"use client";

import { use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MULTIPLAYER_GAMES, getGameMeta } from "@fumik/shared/constants";
import type { MultiplayerGameId } from "@fumik/shared/types";
import { useRealtime } from "@/lib/realtime";
import ToastCenter from "@/components/ToastCenter";
import SocialDrawer from "@/components/SocialDrawer";
import ChessBoard from "@/components/games/ChessBoard";
import Connect4Board from "@/components/games/Connect4Board";
import CheckersBoard from "@/components/games/CheckersBoard";
import ScribbleCanvas from "@/components/games/ScribbleCanvas";
import BrainWarView from "@/components/games/BrainWarView";
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  MessageSquare,
  Play,
  Square,
  Users,
} from "lucide-react";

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
      addNotice("Invite link copied!", "success");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      addNotice("Could not copy link.", "error");
    }
  };

  if (!room) {
    return (
      <div className="min-h-screen bg-[#090b10] flex flex-col items-center justify-center p-6 text-center gap-4">
        <ToastCenter />
        <div className="w-10 h-10 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
        <div className="text-sm font-semibold text-slate-300">Connecting to room {code.toUpperCase()}...</div>
        <button
          onClick={leaveRoom}
          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300"
        >
          Back to Library
        </button>
      </div>
    );
  }

  const me = room.players.find((p) => p.userId === userId);
  const isHost = Boolean(me?.isHost);
  const activeMeta = getGameMeta(room.currentGame || initialGame);
  const isPlaying = room.gameStatus === "playing" || room.gameStatus === "gameover";
  const sendInput = (data: any) => sendRoom({ type: "game:input", data });
  const rematch = () => sendRoom({ type: "game:rematch" });

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-50 flex flex-col">
      <ToastCenter />
      <SocialDrawer
        open={socialOpen}
        onClose={() => setSocialOpen(false)}
        defaultTab={socialTab}
        roomCode={room.code}
      />

      {/* Unified Game Frame Header */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#090b10]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={leaveRoom}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition shrink-0"
              title="Leave room"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs sm:text-sm tracking-wider text-white">
                  {room.code}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${isRoomConnected ? "bg-emerald-400" : "bg-amber-400 animate-pulse"}`}
                />
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {activeMeta?.name || "Lobby"} • {room.players.filter((p) => p.isConnected).length} online
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={copyInvite}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? "Copied" : "Invite"}</span>
            </button>

            <button
              onClick={() => {
                setSocialTab("online");
                setSocialOpen(true);
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition"
              title="Invite friends"
            >
              <Users className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setSocialTab("chat");
                setSocialOpen(true);
              }}
              className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition"
              title="Room chat"
            >
              <MessageSquare className="w-4 h-4" />
              {chatMessages.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400" />
              )}
            </button>

            {isPlaying && isHost && (
              <button
                onClick={() => sendRoom({ type: "game:abort" })}
                className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 transition"
                title="Back to lobby"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {isPlaying ? (
          <div className="w-full">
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Players & Game Selector */}
            <div className="lg:col-span-8 space-y-6">
              <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-bold">
                    Players ({room.players.filter((p) => p.isConnected).length})
                  </h2>
                  <button
                    onClick={copyInvite}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    + Share invite link
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {room.players.map((p) => (
                    <div
                      key={p.userId}
                      className={`flex items-center gap-3 p-3 rounded-2xl border ${
                        p.isConnected
                          ? "bg-white/[0.03] border-white/10"
                          : "bg-black/20 border-transparent opacity-40"
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.avatar || "Atlas"}`}
                          alt=""
                          className="w-11 h-11 rounded-xl bg-slate-900"
                        />
                        {p.isHost && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                            <Crown className="w-3 h-3" />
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
                        <div className="text-[11px] text-slate-400">
                          {p.isHost ? "Host" : "Player"} • {p.score} pts
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Game Picker */}
              <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
                <h2 className="text-base sm:text-lg font-bold">
                  {isHost ? "Choose a Game" : "Selected Game"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {MULTIPLAYER_GAMES.map((g) => {
                    const selected = (room.currentGame || initialGame) === g.id;
                    return (
                      <button
                        key={g.id}
                        disabled={!isHost}
                        onClick={() => sendRoom({ type: "game:select", gameType: g.id as MultiplayerGameId })}
                        className={`p-4 rounded-2xl border text-left transition ${
                          selected
                            ? "bg-emerald-500/15 border-emerald-400"
                            : "bg-white/[0.02] border-white/10 hover:border-white/25"
                        } ${!isHost ? "cursor-default" : ""}`}
                      >
                        <div className="text-2xl mb-2">{g.emoji}</div>
                        <div className="text-sm font-bold text-white">{g.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{g.duration}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Launch Panel */}
            <aside className="lg:col-span-4 surface-card rounded-3xl p-6 space-y-5">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-3xl mx-auto">
                  {activeMeta?.emoji || "🎮"}
                </div>
                <h3 className="text-xl font-bold">{activeMeta?.name || "Game"}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{activeMeta?.description}</p>
              </div>

              {room.currentGame === "chess" && isHost && (
                <div className="space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Clock Time Control
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: "1m", val: 1 },
                      { label: "3m", val: 3 },
                      { label: "5m", val: 5 },
                      { label: "None", val: 0 },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        onClick={() => setChessMinutes(opt.val)}
                        className={`py-2 rounded-xl text-xs font-bold transition ${
                          chessMinutes === opt.val
                            ? "bg-emerald-500 text-slate-950"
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
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Your Category Vote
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
                      className="w-full bg-[#090b10] border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none"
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
                            ? "bg-blue-500 text-white"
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
                  className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/20"
                >
                  <Play className="w-4 h-4 fill-current" /> Start Game
                </button>
              ) : (
                <div className="rounded-2xl bg-white/[0.03] border border-dashed border-white/15 p-4 text-center text-xs text-slate-400">
                  Waiting for the host to start...
                </div>
              )}
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
