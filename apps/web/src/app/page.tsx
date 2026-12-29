"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ALL_GAMES, AVATARS } from "@fumik/shared/constants";
import type { GameMeta, MultiplayerGameId } from "@fumik/shared/types";
import { useRealtime } from "@/lib/realtime";
import { sfx } from "@/lib/sfx";
import ToastCenter from "@/components/ToastCenter";
import SocialDrawer from "@/components/SocialDrawer";
import GameArtwork from "@/components/GameArtwork";
import FumikGameShell from "@/components/FumikGameShell";
import PreGameModal from "@/components/PreGameModal";
import ChessBoard from "@/components/games/ChessBoard";
import Connect4Board from "@/components/games/Connect4Board";
import CheckersBoard from "@/components/games/CheckersBoard";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Cpu,
  Gamepad2,
  Home,
  Play,
  Plus,
  Search,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "multiplayer", label: "Multiplayer" },
  { id: "ai", label: "vs AI" },
  { id: "strategy", label: "Strategy" },
  { id: "arcade", label: "Solo" },
] as const;

type PendingLaunch =
  | { kind: "solo"; game: GameMeta }
  | { kind: "ai"; gameId: "chess" | "connect4" | "checkers" }
  | { kind: "multiplayer"; game: GameMeta };

export default function HomePage() {
  const router = useRouter();
  const {
    userId,
    socialUserId,
    profileName,
    profileAvatar,
    saveProfile,
    isPresenceConnected,
    onlineCount,
    onlineUsers,
    friendRequests,
    totalUnread,
    createAndJoinRoom,
    addNotice,
  } = useRealtime();

  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [search, setSearch] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joinOpen, setJoinOpen] = useState(false);
  const [socialOpen, setSocialOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftAvatar, setDraftAvatar] = useState(profileAvatar);
  const [botGame, setBotGame] = useState<"chess" | "connect4" | "checkers" | null>(null);
  const [pending, setPending] = useState<PendingLaunch | null>(null);
  const [muted, setMuted] = useState(false);
  const [bests, setBests] = useState({ g2048: 0, snake: 0, tetris: 0, skyflap: 0, wordStreak: 0 });

  useEffect(() => {
    setMuted(localStorage.getItem("fumik_muted") === "1");
    setBests({
      g2048: Number(localStorage.getItem("fumik_best_2048") || 0),
      snake: Number(localStorage.getItem("fumik_best_snake") || 0),
      tetris: Number(localStorage.getItem("fumik_best_tetris") || 0),
      skyflap: Number(localStorage.getItem("fumik_best_skyflap") || 0),
      wordStreak: Number(localStorage.getItem("fumik_word_streak") || 0),
    });
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem("fumik_muted", next ? "1" : "0");
    if (!next) sfx.tap();
  };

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
    sfx.ready();
    addNotice("Profile saved", "success");
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (clean.length < 4) {
      addNotice("Enter a valid room code", "error");
      return;
    }
    setJoinOpen(false);
    router.push(`/lobby/${clean}`);
  };

  const requestLaunchGame = (game: GameMeta) => {
    sfx.tap();
    if (game.mode === "arcade") {
      if (localStorage.getItem(`fumik_skip_rules_${game.id}`) === "1") {
        router.push(`/arcade/${game.id}`);
        return;
      }
      setPending({ kind: "solo", game });
    } else {
      setPending({ kind: "multiplayer", game });
    }
  };

  const requestBotGame = (gameId: "chess" | "connect4" | "checkers") => {
    sfx.tap();
    if (localStorage.getItem(`fumik_skip_rules_${gameId}`) === "1") {
      setBotGame(gameId);
      return;
    }
    setPending({ kind: "ai", gameId });
  };

  const confirmPending = async () => {
    if (!pending) return;
    const p = pending;
    setPending(null);
    if (p.kind === "solo") {
      router.push(`/arcade/${p.game.id}`);
    } else if (p.kind === "ai") {
      setBotGame(p.gameId);
    } else {
      await createAndJoinRoom(p.game.id as MultiplayerGameId);
    }
  };

  const myIds = new Set([userId, socialUserId].filter(Boolean));
  const otherOnline = onlineUsers.filter((u) => !myIds.has(u.userId));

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
    <div className="min-h-screen flex bg-[#07090e] text-slate-50">
      <ToastCenter />
      <SocialDrawer open={socialOpen} onClose={() => setSocialOpen(false)} />
      <PreGameModal
        open={Boolean(pending)}
        gameId={pending ? (pending.kind === "ai" ? pending.gameId : pending.game.id) : null}
        mode={pending?.kind || "solo"}
        onClose={() => setPending(null)}
        onReady={confirmPending}
      />

      {/* Desktop App Rail */}
      <aside className="hidden lg:flex flex-col w-20 xl:w-56 shrink-0 border-r border-white/[0.06] bg-[#0a0d14] sticky top-0 h-screen p-3 xl:p-4 justify-between">
        <div className="space-y-6">
          <Link href="/" className="flex items-center gap-2.5 px-1.5">
            <img src="/icon.svg" alt="Fumik" className="w-9 h-9 rounded-xl shrink-0 shadow-lg shadow-[#ff5c28]/20" />
            <div className="hidden xl:block leading-none">
              <div className="font-display font-bold text-lg text-white">Fumik</div>
              <div className="text-[10px] text-[#8b95a7] flex items-center gap-1 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${isPresenceConnected ? "bg-[#18d88b]" : "bg-[#ff5c28] animate-pulse"}`} />
                {isPresenceConnected ? `${otherOnline.length} other${otherOnline.length === 1 ? "" : "s"} live` : "Linking"}
              </div>
            </div>
          </Link>

          <nav className="space-y-1">
            <button
              onClick={() => setFilter("all")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                filter === "all" ? "bg-[#ff5c28]/15 text-[#ff865f]" : "text-[#8b95a7] hover:bg-white/5 hover:text-white"
              }`}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Home</span>
            </button>
            <button
              onClick={() => setFilter("ai")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                filter === "ai" ? "bg-[#ff5c28]/15 text-[#ff865f]" : "text-[#8b95a7] hover:bg-white/5 hover:text-white"
              }`}
            >
              <Bot className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">vs Smart AI</span>
            </button>
            <button
              onClick={() => setFilter("multiplayer")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                filter === "multiplayer" ? "bg-[#ff5c28]/15 text-[#ff865f]" : "text-[#8b95a7] hover:bg-white/5 hover:text-white"
              }`}
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Multiplayer</span>
            </button>
            <button
              onClick={() => setSocialOpen(true)}
              className="w-full relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#8b95a7] hover:bg-white/5 hover:text-white transition"
            >
              <Users className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Friends & Chat</span>
              {friendRequests.length + totalUnread > 0 && (
                <span className="ml-auto w-4 h-4 rounded-full bg-[#ff5c28] text-[#0b0d12] text-[10px] font-bold flex items-center justify-center">
                  {friendRequests.length + totalUnread}
                </span>
              )}
            </button>
            <button
              onClick={openProfile}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#8b95a7] hover:bg-white/5 hover:text-white transition"
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Profile</span>
            </button>
          </nav>
        </div>

        <button
          onClick={toggleMute}
          className="w-full flex items-center justify-center xl:justify-start gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#8b95a7] hover:bg-white/5 hover:text-white transition"
        >
          {muted ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
          <span className="hidden xl:inline">{muted ? "Sound Off" : "Sound On"}</span>
        </button>
      </aside>

      {/* Main App Workspace */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-6">
        {/* Compact App Top Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-white/[0.06] bg-[#07090e]/90 backdrop-blur-xl px-3.5 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 lg:hidden">
            <img src="/icon.svg" alt="Fumik" className="w-8 h-8 rounded-lg shrink-0" />
            <span className="font-display font-bold text-base">Fumik</span>
            <span className={`w-2 h-2 rounded-full ${isPresenceConnected ? "bg-[#18d88b]" : "bg-[#ff5c28] animate-pulse"}`} />
          </div>

          <div className="flex-1 max-w-md relative">
            <Search className="w-3.5 h-3.5 text-[#5e687a] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search games..."
              className="w-full h-9 bg-[#0f131c] border border-white/[0.08] focus:border-[#ff5c28] rounded-xl pl-9 pr-3 text-xs text-white outline-none transition"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleMute} className="lg:hidden w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center">
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={openProfile}
              className="h-9 flex items-center gap-2 pl-1 pr-2.5 rounded-xl fumik-btn-ghost"
            >
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profileAvatar || "Atlas"}`}
                alt=""
                className="w-7 h-7 rounded-lg bg-[#0a0e16]"
              />
              <span className="text-xs font-semibold max-w-[84px] truncate hidden sm:inline">
                {profileName || "Set Name"}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-5">
          {/* App Quick-Action Bar */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-3 gap-2.5 sm:gap-3.5"
          >
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => { sfx.tap(); createAndJoinRoom("chess"); }}
              className="h-14 sm:h-16 rounded-2xl fumik-btn-primary px-3 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[11px] sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>New Room</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => { sfx.tap(); setJoinOpen(true); }}
              className="h-14 sm:h-16 rounded-2xl fumik-btn-ghost px-3 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[11px] sm:text-sm"
            >
              <ArrowRight className="w-4 h-4 text-[#ff5c28]" />
              <span>Join Code</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => requestBotGame("chess")}
              className="h-14 sm:h-16 rounded-2xl fumik-btn-ghost px-3 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[11px] sm:text-sm"
            >
              <Bot className="w-4 h-4 text-[#18d88b]" />
              <span>vs Smart AI</span>
            </motion.button>
          </motion.section>

          {/* Online Players Strip */}
          {otherOnline.length > 0 && (
            <section className="flex items-center gap-3 overflow-x-auto scrollbar-thin pb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] shrink-0">
                Live
              </span>
              {otherOnline.map((u) => (
                <button
                  key={u.userId}
                  onClick={() => setSocialOpen(true)}
                  className="flex flex-col items-center gap-1 shrink-0 group"
                >
                  <div className="relative">
                    <img
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.avatar || "Atlas"}`}
                      alt={u.name}
                      className="w-10 h-10 rounded-xl bg-[#0f131c] border border-white/10 group-hover:border-[#ff5c28] transition"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#18d88b] border-2 border-[#07090e]" />
                  </div>
                  <span className="text-[10px] text-[#8b95a7] max-w-[48px] truncate">{u.name}</span>
                </button>
              ))}
            </section>
          )}

          {/* Filter Pills + Compact Records */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-0.5">
              {FILTERS.map((f) => {
                const isActive = filter === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => { sfx.tap(); setFilter(f.id); }}
                    className={`relative px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                      isActive ? "text-[#0b0d12] font-bold" : "text-[#8b95a7] hover:text-white"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeFilterPill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-[#ff5c28] shadow-md shadow-[#ff5c28]/25"
                      />
                    )}
                    {!isActive && (
                      <span className="absolute inset-0 rounded-xl bg-white/[0.04] border border-white/[0.07]" />
                    )}
                    <span className="relative z-10">{f.label}</span>
                  </button>
                );
              })}
            </div>

            {(bests.g2048 > 0 || bests.snake > 0 || bests.tetris > 0) && (
              <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono text-[#8b95a7] fumik-panel px-3 py-1.5 rounded-xl">
                <Trophy className="w-3.5 h-3.5 text-[#ff5c28]" />
                <span>2048 <b className="text-white">{bests.g2048}</b></span>
                <span>Snake <b className="text-white">{bests.snake}</b></span>
                <span>Stack <b className="text-white">{bests.tetris}</b></span>
              </div>
            )}
          </div>

          {/* Native Game Grid with Staggered Spring Entrance */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {games.map((game, idx) => (
              <motion.div
                key={game.id}
                layout
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.3,
                  delay: Math.min(idx * 0.03, 0.28),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group fumik-panel fumik-panel-hover rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative h-24 sm:h-32 border-b border-white/[0.06] overflow-hidden">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <GameArtwork gameId={game.id} />
                  </div>
                  <div className="absolute top-2 left-2 flex gap-1">
                    {game.supportsBot && (
                      <span className="px-1.5 py-0.5 rounded bg-[#ff5c28] text-[#0b0d12] font-mono text-[9px] font-bold uppercase">
                        AI
                      </span>
                    )}
                    {game.requiresAI && (
                      <span className="px-1.5 py-0.5 rounded bg-[#18d88b] text-[#07110d] font-mono text-[9px] font-bold uppercase">
                        Groq
                      </span>
                    )}
                  </div>
                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-[#07090e]/85 border border-white/10 font-mono text-[9px] font-bold uppercase text-slate-300">
                    {game.mode === "arcade"
                      ? "Solo"
                      : game.minPlayers === game.maxPlayers
                      ? `${game.maxPlayers}P`
                      : `${game.minPlayers}–${game.maxPlayers}P`}
                  </span>
                </div>

                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white leading-tight truncate">{game.name}</h3>
                    <p className="text-[11px] text-[#8b95a7] mt-0.5 line-clamp-1">{game.tagline}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => requestLaunchGame(game)}
                      className="flex-1 h-9 rounded-xl fumik-btn-primary text-[11px] sm:text-xs flex items-center justify-center gap-1"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Play
                    </button>
                    {game.supportsBot && (game.id === "chess" || game.id === "connect4" || game.id === "checkers") && (
                      <button
                        onClick={() => requestBotGame(game.id as "chess" | "connect4" | "checkers")}
                        className="h-9 px-2.5 rounded-xl fumik-btn-ghost text-[10px] font-bold flex items-center gap-1 shrink-0"
                        title="Play vs Smart AI"
                      >
                        <Bot className="w-3.5 h-3.5 text-[#ff5c28]" />
                        <span className="hidden sm:inline">AI</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </main>
      </div>

      {/* Mobile Bottom App Tab Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t border-white/[0.08] bg-[#0a0d14]/95 backdrop-blur-xl grid grid-cols-5 px-2"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <button
          onClick={() => setFilter("all")}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
            filter === "all" ? "text-[#ff5c28]" : "text-[#8b95a7]"
          }`}
        >
          <Home className="w-4.5 h-4.5" /> Home
        </button>
        <button
          onClick={() => setFilter("ai")}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
            filter === "ai" ? "text-[#ff5c28]" : "text-[#8b95a7]"
          }`}
        >
          <Bot className="w-4.5 h-4.5" /> AI
        </button>
        <button
          onClick={() => createAndJoinRoom("chess")}
          className="flex flex-col items-center justify-center"
          aria-label="New Room"
        >
          <span className="w-10 h-10 rounded-2xl bg-[#ff5c28] text-[#0b0d12] flex items-center justify-center shadow-lg shadow-[#ff5c28]/30">
            <Plus className="w-5 h-5" />
          </span>
        </button>
        <button
          onClick={() => setSocialOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#8b95a7]"
        >
          <Users className="w-4.5 h-4.5" /> Social
          {friendRequests.length + totalUnread > 0 && (
            <span className="absolute top-2 right-4 w-2 h-2 rounded-full bg-[#ff5c28]" />
          )}
        </button>
        <button
          onClick={openProfile}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#8b95a7]"
        >
          <User className="w-4.5 h-4.5" /> Me
        </button>
      </nav>

      {/* Join Code Modal */}
      <AnimatePresence>
        {joinOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setJoinOpen(false)}
            className="fixed inset-0 z-[170] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleJoin}
              className="w-full max-w-xs fumik-panel rounded-3xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">Join Room</h3>
                <button type="button" onClick={() => setJoinOpen(false)} className="text-[#8b95a7] hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                autoFocus
                placeholder="ABCDE"
                className="w-full h-12 bg-[#07090e] border border-white/10 focus:border-[#ff5c28] rounded-xl px-4 font-mono text-center text-lg font-bold tracking-[0.25em] text-white outline-none uppercase"
              />
              <button type="submit" className="w-full h-11 rounded-xl fumik-btn-primary text-sm">
                Enter Room
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile Modal */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProfileOpen(false)}
            className="fixed inset-0 z-[170] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={submitProfile}
              className="w-full max-w-md fumik-panel rounded-3xl p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">Player Profile</h3>
                <button type="button" onClick={() => setProfileOpen(false)} className="p-1.5 rounded-lg text-[#8b95a7] hover:text-white hover:bg-white/5">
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
