"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ALL_GAMES, AVATARS } from "@fumik/shared/constants";
import type { GameMeta, MultiplayerGameId } from "@fumik/shared/types";
import { useRealtime } from "@/lib/realtime";
import ToastCenter from "@/components/ToastCenter";
import SocialDrawer from "@/components/SocialDrawer";
import ChessBoard from "@/components/games/ChessBoard";
import Connect4Board from "@/components/games/Connect4Board";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Gamepad2,
  Play,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";

const TABS = [
  { id: "all", label: "All Games" },
  { id: "strategy", label: "Strategy" },
  { id: "party", label: "Party & Trivia" },
  { id: "arcade", label: "Instant Arcade" },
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

  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");
  const [joinCode, setJoinCode] = useState("");
  const [socialOpen, setSocialOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftAvatar, setDraftAvatar] = useState(profileAvatar);
  const [botGame, setBotGame] = useState<"chess" | "connect4" | null>(null);

  const openProfile = () => {
    setDraftName(profileName);
    setDraftAvatar(profileAvatar || AVATARS[0]);
    setProfileModalOpen(true);
  };

  const submitProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    saveProfile(draftName.trim(), draftAvatar);
    setProfileModalOpen(false);
    addNotice("Profile updated!", "success");
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (clean.length < 4) {
      addNotice("Enter a valid room code.", "error");
      return;
    }
    router.push(`/lobby/${clean}`);
  };

  const handlePlayGame = async (game: GameMeta) => {
    if (game.mode === "arcade") {
      router.push(`/arcade/${game.id}`);
      return;
    }
    await createAndJoinRoom(game.id as MultiplayerGameId);
  };

  const filteredGames = ALL_GAMES.filter((g) => {
    if (tab === "all") return true;
    if (tab === "strategy") return g.category === "strategy";
    if (tab === "party") return g.category === "party" || g.category === "trivia";
    return g.category === "arcade";
  });

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-50 flex flex-col">
      <ToastCenter />
      <SocialDrawer open={socialOpen} onClose={() => setSocialOpen(false)} />

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#090b10]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Gamepad2 className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="font-display font-bold text-lg tracking-tight leading-none">Fumik</div>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isPresenceConnected ? "bg-emerald-400" : "bg-amber-400 animate-pulse"
                  }`}
                />
                <span>{isPresenceConnected ? `${onlineCount} online` : "Cloudflare edge ready"}</span>
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSocialOpen(true)}
              className="relative px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Users className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Friends</span>
              {friendRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center">
                  {friendRequests.length}
                </span>
              )}
            </button>

            <button
              onClick={openProfile}
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
            >
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profileAvatar || "Atlas"}`}
                alt=""
                className="w-7 h-7 rounded-lg bg-slate-900"
              />
              <span className="text-xs font-semibold max-w-[90px] truncate hidden sm:inline">
                {profileName || "Set Name"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Hero */}
        <section className="relative rounded-3xl border border-white/10 bg-gradient-to-br from-[#121a28] via-[#0e1320] to-[#090b10] p-6 sm:p-10 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[11px] font-semibold">
                <Zap className="w-3 h-3" /> Instant Multiplayer • Zero Cold Start
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                Real games, built right inside{" "}
                <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                  Fumik.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                Challenge friends in Chess, Connect 4, Checkers, Canvas Scribble, and AI Trivia — or jump straight into instant arcade classics without leaving the app.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <button
                onClick={() => createAndJoinRoom("chess")}
                className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/20 shrink-0"
              >
                <Play className="w-4 h-4 fill-current" /> Create Room
              </button>

              <form onSubmit={handleJoin} className="flex gap-2">
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="ROOM CODE"
                  className="w-full sm:w-36 bg-[#090b10] border border-white/15 focus:border-emerald-400 rounded-2xl px-4 py-3.5 font-mono text-xs font-bold tracking-widest text-white outline-none text-center uppercase"
                />
                <button
                  type="submit"
                  className="px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm flex items-center gap-1 transition shrink-0"
                >
                  Join <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Filter Bar + Game Grid */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" /> Game Library
            </h2>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    tab === t.id
                      ? "bg-white text-slate-950"
                      : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredGames.map((game) => (
              <motion.div
                key={game.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className={`group rounded-2xl border border-white/10 bg-gradient-to-br ${game.gradient} p-5 flex flex-col justify-between gap-5 hover:border-white/25 transition`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center text-2xl">
                      {game.emoji}
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                      {game.mode === "arcade"
                        ? "Solo • Instant"
                        : game.minPlayers === game.maxPlayers
                        ? `${game.maxPlayers}P`
                        : `${game.minPlayers}–${game.maxPlayers}P`}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white leading-tight">{game.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{game.tagline}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePlayGame(game)}
                    className="flex-1 py-2.5 rounded-xl bg-white hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {game.mode === "arcade" ? "Play Now" : "Play Online"}
                  </button>

                  {game.supportsBot && (game.id === "chess" || game.id === "connect4") && (
                    <button
                      onClick={() => setBotGame(game.id as "chess" | "connect4")}
                      className="p-2.5 rounded-xl bg-black/40 hover:bg-white/15 border border-white/10 text-slate-200 transition"
                      title="Practice vs Bot"
                    >
                      <Bot className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-6 px-4 text-center text-xs text-slate-600">
        Fumik • Powered by Cloudflare Workers, Durable Objects & MongoDB
      </footer>

      {/* Profile Modal */}
      <AnimatePresence>
        {profileModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[160] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onSubmit={submitProfile}
              className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111520] p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">Your Player Profile</h3>
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex justify-center">
                <img
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${draftAvatar}`}
                  alt=""
                  className="w-24 h-24 rounded-2xl bg-slate-900 border-2 border-emerald-400"
                />
              </div>

              <input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={20}
                placeholder="Choose a display name"
                className="w-full bg-[#090b10] border border-white/10 focus:border-emerald-400 rounded-xl px-4 py-3 text-sm font-semibold text-white outline-none"
              />

              <div className="grid grid-cols-8 gap-1.5">
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setDraftAvatar(av)}
                    className={`aspect-square rounded-lg border-2 overflow-hidden transition ${
                      draftAvatar === av ? "border-emerald-400 scale-105" : "border-transparent opacity-50 hover:opacity-100"
                    }`}
                  >
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${av}`} alt={av} />
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
              >
                Save Profile
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instant Practice vs Bot Modal */}
      <AnimatePresence>
        {botGame && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[160] bg-[#090b10]/95 backdrop-blur-md flex flex-col overflow-y-auto"
          >
            <div className="sticky top-0 z-10 border-b border-white/10 bg-[#090b10]/90 backdrop-blur px-4 sm:px-6 h-14 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Bot className="w-4 h-4 text-emerald-400" />
                {botGame === "chess" ? "Chess vs Fumik Bot" : "Connect 4 vs Fumik Bot"}
              </div>
              <button
                onClick={() => setBotGame(null)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Exit
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
              {botGame === "chess" ? <ChessBoard mode="bot" /> : <Connect4Board mode="bot" />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
