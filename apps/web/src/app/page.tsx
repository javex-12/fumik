"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ALL_GAMES, AVATARS } from "@fumik/shared/constants";
import type { GameMeta, MultiplayerGameId } from "@fumik/shared/types";
import { useRealtime } from "@/lib/realtime";
import ToastCenter from "@/components/ToastCenter";
import SocialDrawer from "@/components/SocialDrawer";
import GameArtwork from "@/components/GameArtwork";
import FumikGameShell from "@/components/FumikGameShell";
import ChessBoard from "@/components/games/ChessBoard";
import Connect4Board from "@/components/games/Connect4Board";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bot, Gamepad2, Play, Users, X } from "lucide-react";

const FILTERS = [
  { id: "all", label: "All Games" },
  { id: "multiplayer", label: "Multiplayer" },
  { id: "strategy", label: "Strategy" },
  { id: "arcade", label: "Solo Arcade" },
] as const;

export default function HomePage() {
  const router = useRouter();
  const {
    profileName,
    profileAvatar,
    saveProfile,
    isPresenceConnected,
    onlineCount,
    friendRequests,
    createAndJoinRoom,
    addNotice,
  } = useRealtime();

  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [joinCode, setJoinCode] = useState("");
  const [socialOpen, setSocialOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftAvatar, setDraftAvatar] = useState(profileAvatar);
  const [botGame, setBotGame] = useState<"chess" | "connect4" | null>(null);

  const openProfile = () => {
    setDraftName(profileName);
    setDraftAvatar(profileAvatar || AVATARS[0]);
    setProfileOpen(true);
  };

  const submitProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    saveProfile(draftName.trim(), draftAvatar);
    setProfileOpen(false);
    addNotice("Profile saved", "success");
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (clean.length < 4) {
      addNotice("Enter a valid room code", "error");
      return;
    }
    router.push(`/lobby/${clean}`);
  };

  const launchGame = async (game: GameMeta) => {
    if (game.mode === "arcade") {
      router.push(`/arcade/${game.id}`);
      return;
    }
    await createAndJoinRoom(game.id as MultiplayerGameId);
  };

  const games = ALL_GAMES.filter((g) => {
    if (filter === "all") return true;
    if (filter === "multiplayer") return g.mode === "multiplayer";
    if (filter === "strategy") return g.category === "strategy";
    return g.mode === "arcade";
  });

  if (botGame) {
    return (
      <FumikGameShell
        title={botGame === "chess" ? "Chess" : "Connect 4"}
        subtitle="Practice vs Fumik Bot"
        onBack={() => setBotGame(null)}
        statusPill={
          <span className="px-2 py-0.5 rounded-full bg-[#ff5c28]/15 text-[#ff5c28] text-[10px] font-bold uppercase">
            Solo
          </span>
        }
      >
        <div className="flex-1 flex items-center justify-center">
          {botGame === "chess" ? <ChessBoard mode="bot" /> : <Connect4Board mode="bot" />}
        </div>
      </FumikGameShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-50">
      <ToastCenter />
      <SocialDrawer open={socialOpen} onClose={() => setSocialOpen(false)} />

      {/* Unified Top Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.07] bg-[#07090e]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#ff5c28] flex items-center justify-center shadow-lg shadow-[#ff5c28]/20">
              <Gamepad2 className="w-5 h-5 text-[#0b0d12]" />
            </div>
            <div className="leading-none">
              <div className="font-display font-bold text-lg tracking-tight text-white">Fumik</div>
              <div className="flex items-center gap-1.5 text-[10px] text-[#8b95a7] mt-0.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isPresenceConnected ? "bg-[#18d88b]" : "bg-[#ff5c28] animate-pulse"
                  }`}
                />
                <span>{isPresenceConnected ? `${onlineCount} online` : "Connecting"}</span>
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSocialOpen(true)}
              className="relative h-9 px-3 rounded-xl fumik-btn-ghost text-xs flex items-center gap-1.5"
            >
              <Users className="w-4 h-4 text-[#ff5c28]" />
              <span className="hidden sm:inline">Friends</span>
              {friendRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#ff5c28] text-[#0b0d12] text-[10px] font-bold flex items-center justify-center">
                  {friendRequests.length}
                </span>
              )}
            </button>

            <button
              onClick={openProfile}
              className="h-9 flex items-center gap-2 pl-1.5 pr-3 rounded-xl fumik-btn-ghost"
            >
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profileAvatar || "Atlas"}`}
                alt=""
                className="w-6 h-6 rounded-lg bg-[#0a0e16]"
              />
              <span className="text-xs font-semibold max-w-[92px] truncate hidden sm:inline">
                {profileName || "Profile"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        {/* Clean Hero + Action Strip */}
        <section className="fumik-panel rounded-3xl p-6 sm:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#ff5c28]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff5c28]" />
              Native Game Lounge
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold leading-[1.05] text-white">
              One platform. Every game built right in.
            </h1>
            <p className="text-sm sm:text-[15px] text-[#8b95a7] leading-relaxed">
              Play real-time Chess, Connect 4, Checkers, Canvas Scribble, and AI Trivia with friends — or jump into native solo arcade games with the same unified controls.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto shrink-0">
            <button
              onClick={() => createAndJoinRoom("chess")}
              className="h-12 px-6 rounded-xl fumik-btn-primary text-sm flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" /> Create Room
            </button>

            <form onSubmit={handleJoin} className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="CODE"
                className="h-12 w-full sm:w-32 bg-[#07090e] border border-white/[0.1] focus:border-[#ff5c28] rounded-xl px-3.5 font-mono text-xs font-bold tracking-[0.18em] text-white outline-none text-center uppercase"
              />
              <button
                type="submit"
                className="h-12 px-4 rounded-xl fumik-btn-ghost text-sm flex items-center gap-1 shrink-0"
              >
                Join <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </section>

        {/* Unified Game Grid */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white">Games</h2>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    filter === f.id
                      ? "bg-[#ff5c28] text-[#0b0d12] font-bold"
                      : "bg-white/[0.04] border border-white/[0.07] text-[#8b95a7] hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {games.map((game) => (
              <div
                key={game.id}
                className="fumik-panel fumik-panel-hover rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative h-32 border-b border-white/[0.06] overflow-hidden">
                  <GameArtwork gameId={game.id} />
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-[#07090e]/85 border border-white/10 font-mono text-[10px] font-bold uppercase text-slate-300">
                    {game.mode === "arcade"
                      ? "Solo"
                      : game.minPlayers === game.maxPlayers
                      ? `${game.maxPlayers}P`
                      : `${game.minPlayers}–${game.maxPlayers}P`}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-white leading-snug">{game.name}</h3>
                    <p className="text-xs text-[#8b95a7] mt-1 leading-relaxed">{game.tagline}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => launchGame(game)}
                      className="flex-1 h-9 rounded-xl fumik-btn-primary text-xs flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {game.mode === "arcade" ? "Play" : "Play Online"}
                    </button>

                    {game.supportsBot && (game.id === "chess" || game.id === "connect4") && (
                      <button
                        onClick={() => setBotGame(game.id as "chess" | "connect4")}
                        className="h-9 w-9 rounded-xl fumik-btn-ghost flex items-center justify-center shrink-0"
                        title="Practice vs Bot"
                      >
                        <Bot className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] py-5 px-4 text-center text-[11px] text-[#5e687a]">
        Fumik • Native multiplayer & arcade lounge
      </footer>

      {/* Profile Modal */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[160] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onSubmit={submitProfile}
              className="w-full max-w-md fumik-panel rounded-3xl p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">Player Profile</h3>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="p-1.5 rounded-lg text-[#8b95a7] hover:text-white hover:bg-white/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex justify-center">
                <img
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${draftAvatar}`}
                  alt=""
                  className="w-20 h-20 rounded-2xl bg-[#07090e] border-2 border-[#ff5c28]"
                />
              </div>

              <input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={20}
                placeholder="Display name"
                className="w-full bg-[#07090e] border border-white/10 focus:border-[#ff5c28] rounded-xl px-4 py-3 text-sm font-semibold text-white outline-none"
              />

              <div className="grid grid-cols-8 gap-1.5">
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setDraftAvatar(av)}
                    className={`aspect-square rounded-lg border-2 overflow-hidden transition ${
                      draftAvatar === av ? "border-[#ff5c28] scale-105" : "border-transparent opacity-50 hover:opacity-100"
                    }`}
                  >
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${av}`} alt={av} />
                  </button>
                ))}
              </div>

              <button type="submit" className="w-full h-11 rounded-xl fumik-btn-primary text-sm">
                Save Profile
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
