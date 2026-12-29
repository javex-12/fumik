"use client";

import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Crown, RotateCcw, Shuffle, Trophy } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { sfx } from "@/lib/sfx";

interface WinCelebrationProps {
  winnerName: string;
  winnerAvatar?: string;
  gameName: string;
  isDraw?: boolean;
  leaderboard: Player[];
  onRematch: () => void;
  onBackToLobby?: () => void;
}

const CONFETTI_COLORS = ["#ff5c28", "#18d88b", "#f8fafc", "#facc15", "#38bdf8", "#fb7185"];

export default function WinCelebration({
  winnerName,
  winnerAvatar,
  gameName,
  isDraw = false,
  leaderboard,
  onRematch,
  onBackToLobby,
}: WinCelebrationProps) {
  useEffect(() => {
    sfx.win();
  }, []);

  const particles = useMemo(
    () =>
      Array.from({ length: 42 }).map((_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        delay: Math.random() * 0.45,
        duration: 1.8 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 140,
        rotate: Math.random() * 540,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 6 + Math.random() * 6,
      })),
    []
  );

  const sorted = [...leaderboard].sort((a, b) => b.score - a.score).slice(0, 5);

  return (
    <div className="fixed inset-0 z-[185] bg-[#07090e]/85 backdrop-blur-md flex items-center justify-center p-4 overflow-hidden">
      {/* Confetti Burst */}
      {!isDraw && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {particles.map((p) => (
            <motion.span
              key={p.id}
              initial={{ y: -24, x: 0, opacity: 1, rotate: 0 }}
              animate={{ y: "105vh", x: p.drift, opacity: [1, 1, 0], rotate: p.rotate }}
              transition={{ duration: p.duration, delay: p.delay, ease: "easeOut" }}
              style={{
                position: "absolute",
                left: p.left,
                top: 0,
                width: p.size,
                height: p.size * 0.65,
                borderRadius: 2,
                backgroundColor: p.color,
              }}
            />
          ))}
        </div>
      )}

      <motion.div
        initial={{ scale: 0.88, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 20, stiffness: 260 }}
        className="relative z-10 w-full max-w-md fumik-panel rounded-3xl p-6 sm:p-7 text-center space-y-5 shadow-2xl border-white/15"
      >
        <div className="relative mx-auto w-20 h-20">
          {winnerAvatar && !isDraw ? (
            <img
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${winnerAvatar}`}
              alt={winnerName}
              className="w-20 h-20 rounded-2xl bg-[#0a0e16] border-2 border-[#ff5c28] shadow-xl shadow-[#ff5c28]/25"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-[#ff5c28]/15 border border-[#ff5c28]/40 flex items-center justify-center">
              <Trophy className="w-10 h-10 text-[#ff5c28]" />
            </div>
          )}
          {!isDraw && (
            <span className="absolute -top-2.5 -right-2.5 w-8 h-8 rounded-full bg-[#ff5c28] text-[#0b0d12] flex items-center justify-center shadow-lg rotate-12">
              <Crown className="w-4 h-4" />
            </span>
          )}
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#ff5c28]">
            {isDraw ? "Match Drawn" : `${gameName} Champion`}
          </div>
          <h2 className="font-display text-3xl font-bold text-white mt-1">
            {isDraw ? "Tie Game!" : `${winnerName} Wins!`}
          </h2>
        </div>

        {sorted.length > 0 && (
          <div className="space-y-1.5 text-left">
            {sorted.map((p, i) => (
              <div
                key={p.userId}
                className={`flex items-center justify-between px-3.5 py-2 rounded-xl border ${
                  i === 0 && !isDraw
                    ? "bg-[#ff5c28]/15 border-[#ff5c28]/35"
                    : "bg-white/[0.03] border-white/5"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-xs font-bold text-[#8b95a7] w-5">#{i + 1}</span>
                  <span className="text-xs font-semibold text-white truncate">{p.name}</span>
                </div>
                <span className="font-mono text-xs font-bold text-[#18d88b]">{p.score} pts</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2.5 pt-1">
          <button
            onClick={onRematch}
            className="flex-1 h-12 rounded-xl fumik-btn-primary text-sm flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Rematch
          </button>
          {onBackToLobby && (
            <button
              onClick={onBackToLobby}
              className="flex-1 h-12 rounded-xl fumik-btn-ghost text-xs flex items-center justify-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" /> Switch Game
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
