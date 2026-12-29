"use client";

import { useEffect, useState } from "react";
import { Flame, Ghost, Lock, Shield, Sparkles, Zap } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { sfx } from "@/lib/sfx";

interface Props {
  state: any;
  players: Player[];
  myUserId: string;
  isHost: boolean;
  onInput: (data: any) => void;
}

export default function HotWireMP({ state, players, myUserId, isHost, onInput }: Props) {
  const [lockMode, setLockMode] = useState(false);

  useEffect(() => {
    if (!state || state.status !== "playing" || !isHost) return;
    const id = window.setInterval(() => onInput({ action: "check_boom" }), 600);
    return () => window.clearInterval(id);
  }, [state?.status, isHost, onInput]);

  if (!state) return null;

  const amAlive = (state.aliveIds || []).includes(myUserId);
  const amHolding = (state.holderIds || []).includes(myUserId);
  const myCards = state.cards?.[myUserId] || { mirror: 0, lock: 0, fake: 0 };
  const isLocked = (state.lockedUntil?.[myUserId] || 0) > Date.now();
  const mirrorOn = Boolean(state.mirrorArmed?.[myUserId]);

  const heatMeta =
    state.heat === "critical"
      ? { color: "#f43f5e", label: "CRITICAL", ring: "ring-rose-500/70 shadow-[0_0_60px_rgba(244,63,94,0.35)]", pct: 92 }
      : state.heat === "smoking"
      ? { color: "#ff5c28", label: "SMOKING", ring: "ring-[#ff5c28]/60 shadow-[0_0_45px_rgba(255,92,40,0.28)]", pct: 60 }
      : { color: "#facc15", label: "ARMED", ring: "ring-amber-400/40 shadow-[0_0_30px_rgba(250,204,21,0.18)]", pct: 28 };

  const handlePlayerTap = (targetId: string) => {
    if (!amAlive) {
      sfx.tap();
      onInput({ action: "ghost_jam", targetId });
      return;
    }
    if (lockMode) {
      sfx.tap();
      onInput({ action: "use_lock", targetId });
      setLockMode(false);
      return;
    }
    if (amHolding && !isLocked && targetId !== myUserId) {
      sfx.tap();
      onInput({ action: "pass", targetId });
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-5 items-center">
      {/* Tactical Bomb Core */}
      <div className={`w-full rounded-3xl bg-gradient-to-b from-[#141a28] to-[#0a0d15] border border-white/10 ring-2 p-5 sm:p-6 transition-all ${heatMeta.ring}`}>
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* Animated Fuse Gauge */}
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke={heatMeta.color}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${heatMeta.pct * 2.64} 264`}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <Flame className={`w-7 h-7 ${state.heat === "critical" ? "animate-bounce" : ""}`} style={{ color: heatMeta.color }} />
              <span className="font-mono text-[9px] font-bold tracking-widest mt-0.5" style={{ color: heatMeta.color }}>
                {heatMeta.label}
              </span>
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/[0.06] font-mono text-[10px] font-bold uppercase tracking-widest text-slate-300">
              Round {state.round} • {(state.holderIds || []).length > 1 ? "DOUBLE FUSE" : "SINGLE FUSE"}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              {!amAlive
                ? "Ghost Mode — Jam a Survivor"
                : amHolding
                ? isLocked
                  ? "Throw Jammed!"
                  : "Pass the Bomb!"
                : mirrorOn
                ? "Mirror Shield Active"
                : "Watch the Fuse"}
            </h2>
            <p className="text-xs font-medium text-[#ff865f]">{state.lastLog}</p>
          </div>
        </div>
      </div>

      {/* Player Ring Grid */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-3">
        {players.map((p) => {
          const alive = (state.aliveIds || []).includes(p.userId);
          const holding = (state.holderIds || []).includes(p.userId);
          const locked = (state.lockedUntil?.[p.userId] || 0) > Date.now();
          const shielded = Boolean(state.mirrorArmed?.[p.userId]);
          const isMe = p.userId === myUserId;
          const canTap = alive && !isMe && ((amHolding && !isLocked && !holding) || lockMode || !amAlive);

          return (
            <button
              key={p.userId}
              disabled={!canTap}
              onClick={() => handlePlayerTap(p.userId)}
              className={`relative rounded-2xl p-4 border transition-all flex flex-col items-center gap-2.5 ${
                !alive
                  ? "bg-black/40 border-white/[0.04] opacity-40 grayscale"
                  : holding
                  ? "bg-gradient-to-b from-rose-500/25 to-[#120b10] border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.3)] scale-[1.03]"
                  : canTap
                  ? "bg-[#111622] border-white/15 hover:border-[#ff5c28] hover:bg-[#192235] cursor-pointer active:scale-95"
                  : "bg-[#0e131e] border-white/[0.07]"
              }`}
            >
              <div className="absolute top-2.5 left-2.5 flex gap-1">
                {shielded && (
                  <span className="w-6 h-6 rounded-lg bg-[#18d88b]/20 border border-[#18d88b]/40 flex items-center justify-center">
                    <Shield className="w-3.5 h-3.5 text-[#18d88b]" />
                  </span>
                )}
                {locked && (
                  <span className="w-6 h-6 rounded-lg bg-amber-400/20 border border-amber-400/40 flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                  </span>
                )}
              </div>
              {holding && (
                <span className="absolute -top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-rose-500 text-white font-mono text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 shadow">
                  <Flame className="w-2.5 h-2.5" /> Live
                </span>
              )}
              {!alive && <Ghost className="w-4 h-4 text-slate-400 absolute top-2.5 right-2.5" />}

              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.avatar || "Atlas"}`}
                alt={p.name}
                className={`w-14 h-14 rounded-2xl bg-[#07090e] border-2 ${holding ? "border-rose-500" : isMe ? "border-[#ff5c28]" : "border-white/10"}`}
              />
              <div className="text-center min-w-0 w-full">
                <div className="text-xs font-bold text-white truncate">{p.name}</div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  {canTap ? (lockMode ? "Tap to Lock" : !amAlive ? "Tap to Jam" : "Throw Here") : isMe ? "You" : alive ? "Safe" : "Ghost"}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tactical Card Deck */}
      {amAlive && (
        <div className="w-full grid grid-cols-3 gap-2.5">
          <button
            disabled={myCards.mirror <= 0 || mirrorOn}
            onClick={() => { sfx.ready(); onInput({ action: "use_mirror" }); }}
            className="rounded-2xl p-3 bg-gradient-to-b from-[#132620] to-[#0c1614] border border-[#18d88b]/35 hover:border-[#18d88b] text-left flex flex-col gap-1 disabled:opacity-35 transition"
          >
            <div className="flex items-center justify-between">
              <Shield className="w-4 h-4 text-[#18d88b]" />
              <span className="font-mono text-xs font-bold text-[#18d88b]">×{myCards.mirror}</span>
            </div>
            <div className="text-xs font-bold text-white">Mirror</div>
            <div className="text-[10px] text-slate-400">Bounce bomb back</div>
          </button>

          <button
            disabled={myCards.lock <= 0}
            onClick={() => { sfx.tap(); setLockMode((m) => !m); }}
            className={`rounded-2xl p-3 bg-gradient-to-b border text-left flex flex-col gap-1 disabled:opacity-35 transition ${
              lockMode
                ? "from-amber-400/30 to-amber-950/30 border-amber-400"
                : "from-[#261f12] to-[#14110b] border-amber-400/35 hover:border-amber-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <Lock className="w-4 h-4 text-amber-300" />
              <span className="font-mono text-xs font-bold text-amber-300">×{myCards.lock}</span>
            </div>
            <div className="text-xs font-bold text-white">{lockMode ? "Select Target" : "Lock"}</div>
            <div className="text-[10px] text-slate-400">Jam rival 2.2s</div>
          </button>

          <button
            disabled={myCards.fake <= 0}
            onClick={() => { sfx.tap(); onInput({ action: "use_fake" }); }}
            className="rounded-2xl p-3 bg-gradient-to-b from-[#2a1712] to-[#140d0b] border border-[#ff5c28]/35 hover:border-[#ff5c28] text-left flex flex-col gap-1 disabled:opacity-35 transition"
          >
            <div className="flex items-center justify-between">
              <Sparkles className="w-4 h-4 text-[#ff5c28]" />
              <span className="font-mono text-xs font-bold text-[#ff5c28]">×{myCards.fake}</span>
            </div>
            <div className="text-xs font-bold text-white">Fake Toss</div>
            <div className="text-[10px] text-slate-400">Bait their shield</div>
          </button>
        </div>
      )}

      {lockMode && (
        <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5" /> Tap any survivor card above to lock their throw!
        </div>
      )}
    </div>
  );
}
