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

  // Host polls check_boom so the bomb detonates cleanly when the hidden fuse hits 0
  useEffect(() => {
    if (!state || state.status !== "playing" || !isHost) return;
    const id = window.setInterval(() => {
      onInput({ action: "check_boom" });
    }, 600);
    return () => window.clearInterval(id);
  }, [state?.status, isHost, onInput]);

  if (!state) return null;

  const amAlive = (state.aliveIds || []).includes(myUserId);
  const amHolding = (state.holderIds || []).includes(myUserId);
  const myCards = state.cards?.[myUserId] || { mirror: 0, lock: 0, fake: 0 };
  const isLocked = (state.lockedUntil?.[myUserId] || 0) > Date.now();
  const mirrorOn = Boolean(state.mirrorArmed?.[myUserId]);

  const heatStyle =
    state.heat === "critical"
      ? "bg-rose-500/20 border-rose-500 text-rose-300 animate-pulse"
      : state.heat === "smoking"
      ? "bg-[#ff5c28]/20 border-[#ff5c28] text-[#ff865f]"
      : "bg-amber-400/15 border-amber-400/40 text-amber-200";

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
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-5 items-center">
      {/* Heat Gauge */}
      <div className={`w-full rounded-3xl border-2 p-5 text-center space-y-2 transition ${heatStyle}`}>
        <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.2em]">
          <Flame className="w-4 h-4" />
          <span>Round {state.round} • Fuse {state.heat}</span>
        </div>
        <div className="font-display text-2xl sm:text-3xl font-bold text-white">
          {!amAlive
            ? "You're a Ghost! Tap a survivor to jam them."
            : amHolding
            ? isLocked
              ? "JAMMED! Wait to throw!"
              : "YOU HAVE THE BOMB — TAP A FRIEND!"
            : mirrorOn
            ? "Mirror Armed — safe to bounce!"
            : "Stay ready!"}
        </div>
        <p className="text-xs opacity-90">{state.lastLog}</p>
      </div>

      {/* Player Arena */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-3">
        {players.map((p) => {
          const alive = (state.aliveIds || []).includes(p.userId);
          const holding = (state.holderIds || []).includes(p.userId);
          const locked = (state.lockedUntil?.[p.userId] || 0) > Date.now();
          const shielded = Boolean(state.mirrorArmed?.[p.userId]);
          const isMe = p.userId === myUserId;
          const canTap =
            alive && !isMe && ((amHolding && !isLocked && !holding) || lockMode || !amAlive);

          return (
            <button
              key={p.userId}
              disabled={!canTap}
              onClick={() => handlePlayerTap(p.userId)}
              className={`relative p-4 rounded-2xl border-2 text-center flex flex-col items-center gap-2 transition ${
                !alive
                  ? "bg-black/30 border-white/5 opacity-40"
                  : holding
                  ? "bg-rose-500/20 border-rose-500 shadow-lg shadow-rose-500/20 scale-[1.03]"
                  : canTap
                  ? "bg-[#111622] border-white/15 hover:border-[#ff5c28] hover:scale-[1.03] cursor-pointer"
                  : "bg-[#0f131c] border-white/10"
              }`}
            >
              {holding && (
                <span className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold uppercase flex items-center gap-1">
                  <Flame className="w-3 h-3" /> Bomb
                </span>
              )}
              {!alive && (
                <Ghost className="w-4 h-4 text-slate-400 absolute top-2 right-2" />
              )}
              {shielded && (
                <Shield className="w-4 h-4 text-[#18d88b] absolute top-2 left-2" />
              )}
              {locked && (
                <Lock className="w-4 h-4 text-amber-400 absolute bottom-2 right-2" />
              )}
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.avatar || "Atlas"}`}
                alt={p.name}
                className="w-12 h-12 rounded-xl bg-[#07090e]"
              />
              <span className="text-xs font-bold text-white truncate max-w-full">
                {p.name} {isMe ? "(You)" : ""}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sabotage Card Hand */}
      {amAlive && (
        <div className="w-full fumik-panel rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2">
          <button
            disabled={myCards.mirror <= 0 || mirrorOn}
            onClick={() => { sfx.ready(); onInput({ action: "use_mirror" }); }}
            className="flex-1 min-w-[100px] py-2.5 px-3 rounded-xl bg-[#18d88b]/15 hover:bg-[#18d88b]/25 border border-[#18d88b]/35 text-[#18d88b] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-35 transition"
          >
            <Shield className="w-3.5 h-3.5" /> Mirror ({myCards.mirror})
          </button>
          <button
            disabled={myCards.lock <= 0}
            onClick={() => { sfx.tap(); setLockMode((m) => !m); }}
            className={`flex-1 min-w-[100px] py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-35 transition ${
              lockMode
                ? "bg-amber-400 border-amber-400 text-[#0b0d12]"
                : "bg-amber-400/15 border-amber-400/35 text-amber-300"
            }`}
          >
            <Lock className="w-3.5 h-3.5" /> {lockMode ? "Tap Target!" : `Lock (${myCards.lock})`}
          </button>
          <button
            disabled={myCards.fake <= 0}
            onClick={() => { sfx.tap(); onInput({ action: "use_fake" }); }}
            className="flex-1 min-w-[100px] py-2.5 px-3 rounded-xl bg-[#ff5c28]/15 hover:bg-[#ff5c28]/25 border border-[#ff5c28]/35 text-[#ff865f] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-35 transition"
          >
            <Sparkles className="w-3.5 h-3.5" /> Fake ({myCards.fake})
          </button>
        </div>
      )}

      {lockMode && (
        <div className="text-xs font-bold text-amber-300 flex items-center gap-1">
          <Zap className="w-3.5 h-3.5" /> Tap any living player above to lock their throw button!
        </div>
      )}
    </div>
  );
}
