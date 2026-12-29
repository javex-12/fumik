"use client";

import { useEffect, useState } from "react";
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
import CheckersBoard from "@/components/games/CheckersBoard";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bot, Cpu, Flame, Gamepad2, Play, Search, Trophy, Users, X } from "lucide-react";

const FILTERS = [
  { id: "all", label: "All (12)" },
  { id: "multiplayer", label: "Multiplayer" },
  { id: "ai", label: "vs Smart AI" },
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
  const [search, setSearch] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [socialOpen, setSocialOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftAvatar, setDraftAvatar] = useState(profileAvatar);
  const [botGame, setBotGame] = useState<"chess" | "connect4" | "checkers" | null>(null);
  const [bests, setBests] = useState({ g2048: 0, snake: 0, tetris: 0, skyflap: 0, wordStreak: 0 });

  useEffect(() => {
    setBests({
      g2048: Number(localStorage.getItem("fumik_best_2048") || 0),
      snake: Number(localStorage.getItem("fumik_best_snake") || 0),
      tetris: Number(localStorage.getItem("fumik_best_tetris") || 0),
      skyflap: Number(localStorage.getItem("fumik_best_skyflap") || 0),
      wordStreak: Number(localStorage.getItem("fumik_word_streak") || 0),
    });
  }, []);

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

  const q = search.trim().toLowerCase();
  const games = ALL_GAMES.filter((g) => {
    if (q && !g.name.toLowerCase().includes(q) && !g.tagline.toLowerCase().includes(q)) return false;
    if (filter === "all") return true;
    if (filter === "multiplayer") return g.mode === "multiplayer";
    if (filter === "ai") return Boolean(g.supportsBot);
    if (filter === "strategy") return g.category === "strategy";
    return g.mode === "arcade";
  });

  if (botGame) {
    const title = botGame === "chess" ? "Chess" : botGame === "connect4" ? "Connect 4" : "Checkers";
    return (
      <FumikGameShell
        title={title}
        subtitle="Play vs Fumik Smart AI"
        onBack={() => setBotGame(null)}
        statusPill={
          <span className="px-2 py-0.5 rounded-full bg-[#ff5c28]/15 text-[#ff5c28] text-[10px] font-bold uppercase flex items-center gap-1">
            <Cpu className="w-2.5 h-2.5" /> AI
          </span>
        }
      >
        <div className="flex-1 flex items-center justify-center">
          {botGame === "chess" && <ChessBoard mode="bot" />}
          {botGame === "connect4" && <Connect4Board mode="bot" />}
          {botGame === "checkers" && <CheckersBoard mode="bot" />}
        </div>
      </FumikGameShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-50">
      <ToastCenter />
      <SocialDrawer open={socialOpen} onClose={() => setSocialOpen(false)} />

      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.07] bg-[#07090e]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#ff5c28] flex items-center justify-center shadow-lg shadow-[#ff5c28]/25">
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

          <div className="hidden md:flex flex-1 max-w-sm mx-4 relative">
            <Search className="w-4 h-4 text-[#5e687a] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 12 native games..."
              className="w-full h-10 bg-[#0f131c] border border-white/[0.08] focus:border-[#ff5c28] rounded-xl pl-10 pr-4 text-xs text-white outline-none transition"
            />
          </div>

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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-7">
        {/* Hero */}
        <section className="fumik-panel rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff5c28]/15 border border-[#ff5c28]/25 text-[#ff865f] text-[11px] font-bold uppercase tracking-wider">
              <Cpu className="w-3.5 h-3.5" /> 12 Built-in Games • Smart AI Opponents
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold leading-[1.05] text-white">
              One platform. Play friends or outsmart the AI.
            </h1>
            <p className="text-sm sm:text-[15px] text-[#8b95a7] leading-relaxed">
              Every game runs natively inside Fumik with the same fast controls — Alpha-Beta AI for Chess, Connect 4 & Checkers, real-time multiplayer rooms, and instant solo classics.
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

        {/* Smart AI Spotlight + Personal Records */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 fumik-panel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#ff5c28] flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5" /> Instant Play vs Smart AI
              </div>
              <div className="text-sm sm:text-base font-bold text-white">
                Alpha-Beta engines with Easy, Medium, Hard & Master modes
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["chess", "connect4", "checkers"] as const).map((id) => (
                <button
                  key={id}
                  onClick={() => setBotGame(id)}
                  className="px-3.5 py-2 rounded-xl fumik-btn-ghost hover:border-[#ff5c28] text-xs font-bold capitalize flex items-center gap-1.5"
                >
                  <Cpu className="w-3.5 h-3.5 text-[#ff5c28]" /> {id}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 fumik-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] flex items-center gap-1">
                <Trophy className="w-3 h-3 text-[#ff5c28]" /> Your Best
              </div>
              <div className="text-xs text-[#8b95a7] mt-1 font-mono flex flex-wrap gap-x-3 gap-y-1">
                <span>2048: <b className="text-white">{bests.g2048}</b></span>
                <span>Snake: <b className="text-white">{bests.snake}</b></span>
                <span>Stack: <b className="text-white">{bests.tetris}</b></span>
              </div>
            </div>
            {bests.wordStreak > 0 && (
              <div className="px-2.5 py-1.5 rounded-xl bg-[#ff5c28]/15 text-[#ff865f] text-xs font-bold flex items-center gap-1 shrink-0">
                <Flame className="w-3.5 h-3.5" /> {bests.wordStreak}
              </div>
            )}
          </div>
        </section>

        {/* Mobile Search */}
        <div className="md:hidden relative">
          <Search className="w-4 h-4 text-[#5e687a] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 12 native games..."
            className="w-full h-11 bg-[#0f131c] border border-white/[0.08] focus:border-[#ff5c28] rounded-xl pl-10 pr-4 text-xs text-white outline-none"
          />
        </div>

        {/* Game Grid */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white">Game Library</h2>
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
                  <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                    {game.supportsBot && (
                      <span className="px-2 py-0.5 rounded-md bg-[#ff5c28] text-[#0b0d12] font-mono text-[10px] font-bold uppercase">
                        AI
                      </span>
                    )}
                    {game.requiresAI && (
                      <span className="px-2 py-0.5 rounded-md bg-[#18d88b] text-[#07110d] font-mono text-[10px] font-bold uppercase">
                        Groq AI
                      </span>
                    )}
                  </div>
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

                    {game.supportsBot && (game.id === "chess" || game.id === "connect4" || game.id === "checkers") && (
                      <button
                        onClick={() => setBotGame(game.id as "chess" | "connect4" | "checkers")}
                        className="h-9 px-2.5 rounded-xl fumik-btn-ghost flex items-center justify-center gap-1 text-[11px] font-bold shrink-0"
                        title="Play vs Smart AI"
                      >
                        <Bot className="w-3.5 h-3.5 text-[#ff5c28]" /> AI
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {games.length === 0 && (
            <div className="fumik-panel rounded-2xl p-10 text-center text-sm text-[#8b95a7]">
              No games match &ldquo;{search}&rdquo;.
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-white/[0.06] py-5 px-4 text-center text-[11px] text-[#5e687a]">
        Fumik • 12 native games • Cloudflare Workers + Durable Objects + MongoDB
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
