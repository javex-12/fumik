"use client";

import { Coins, Droplets, Flag, Minimize2, RotateCcw, Zap } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { sfx } from "@/lib/sfx";

interface Props {
  state: any;
  players: Player[];
  myUserId: string;
  onInput: (data: any) => void;
}

export default function Sabotage99MP({ state, players, myUserId, onInput }: Props) {
  if (!state) return null;

  const myCoins = state.coins?.[myUserId] || 0;
  const myFx = state.effects?.[myUserId];
  const fxActive = Boolean(myFx && myFx.endsAt > Date.now());
  const isFlipped = fxActive && myFx.type === "flip";
  const isInked = fxActive && myFx.type === "ink";
  const isShrunk = fxActive && myFx.type === "shrink";

  const ranked = [...players]
    .map((p) => ({ ...p, pct: Math.round(state.progress?.[p.userId] || 0) }))
    .sort((a, b) => b.pct - a.pct);

  const leaderName = ranked.find((r) => r.userId !== myUserId)?.name || "Leader";

  return (
    <div className={`relative w-full max-w-3xl mx-auto flex flex-col gap-5 items-center transition-transform duration-300 ${isFlipped ? "rotate-180" : ""}`}>
      {isInked && (
        <div className="pointer-events-none fixed inset-0 z-[120] flex items-center justify-center bg-[#07090e]/75 backdrop-blur-md">
          <div className="px-7 py-5 rounded-3xl bg-[#ff5c28] text-[#0b0d12] font-display font-bold text-2xl shadow-2xl">
            INK SPLATTED by {myFx.byName}!
          </div>
        </div>
      )}

      {/* Multi-Lane Speedway */}
      <div className="w-full fumik-panel rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#ff865f] truncate">{state.lastLog}</span>
          <span className="px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 font-mono text-xs font-bold flex items-center gap-1.5 shrink-0">
            <Coins className="w-3.5 h-3.5" /> {myCoins}
          </span>
        </div>

        <div className="relative space-y-3 pt-2">
          {/* Distance markers */}
          <div className="flex justify-between text-[9px] font-mono font-bold text-slate-600 px-1">
            <span>START</span><span>25%</span><span>50%</span><span>75%</span><span className="text-[#18d88b] flex items-center gap-0.5"><Flag className="w-2.5 h-2.5" /> FINISH</span>
          </div>

          {ranked.map((r, i) => (
            <div key={r.userId} className="relative h-11 rounded-2xl bg-[#0a0e16] border border-white/[0.06] overflow-hidden flex items-center px-3">
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                  r.userId === myUserId
                    ? "bg-gradient-to-r from-[#ff5c28]/35 to-[#ff5c28]/70"
                    : i === 0
                    ? "bg-gradient-to-r from-amber-500/25 to-amber-400/55"
                    : "bg-gradient-to-r from-[#18d88b]/20 to-[#18d88b]/45"
                }`}
                style={{ width: `${r.pct}%` }}
              />
              <div className="relative z-10 flex items-center justify-between w-full">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10px] font-bold text-white/70 w-5">#{i + 1}</span>
                  <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${r.avatar || "Atlas"}`}
                    alt=""
                    className="w-6 h-6 rounded-md bg-black/50 shrink-0"
                  />
                  <span className="text-xs font-bold text-white truncate">{r.name}</span>
                </div>
                <span className="font-mono text-xs font-bold text-white">{r.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Boost Pad */}
      <button
        onClick={() => { sfx.tap(); onInput({ action: "boost" }); }}
        className={`rounded-3xl bg-gradient-to-b from-[#ff774a] to-[#e04819] hover:from-[#ff8861] hover:to-[#ff5c28] text-[#0b0d12] font-display font-bold flex items-center justify-center gap-2.5 shadow-[0_12px_35px_rgba(255,92,40,0.35)] active:scale-95 transition ${
          isShrunk ? "w-28 h-12 text-xs" : "w-full max-w-md h-24 text-3xl"
        }`}
      >
        <Zap className="w-7 h-7 fill-current" /> BOOST
      </button>

      {/* Sabotage Arsenal */}
      <div className="w-full fumik-panel rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] px-1">
          <span>Sabotage Arsenal</span>
          <span>Target: <b className="text-rose-400">{leaderName}</b></span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            disabled={myCoins < 10}
            onClick={() => { sfx.ready(); onInput({ action: "sabotage", type: "shrink" }); }}
            className="py-3 px-2 rounded-2xl bg-gradient-to-b from-amber-500/15 to-[#0d111a] border border-amber-400/30 hover:border-amber-400 text-xs font-bold flex flex-col items-center gap-1 disabled:opacity-35 transition"
          >
            <Minimize2 className="w-4 h-4 text-amber-300" />
            <span className="text-white">Shrink</span>
            <span className="font-mono text-[10px] text-amber-300">10c</span>
          </button>
          <button
            disabled={myCoins < 15}
            onClick={() => { sfx.ready(); onInput({ action: "sabotage", type: "ink" }); }}
            className="py-3 px-2 rounded-2xl bg-gradient-to-b from-sky-500/15 to-[#0d111a] border border-sky-400/30 hover:border-sky-400 text-xs font-bold flex flex-col items-center gap-1 disabled:opacity-35 transition"
          >
            <Droplets className="w-4 h-4 text-sky-300" />
            <span className="text-white">Ink Splat</span>
            <span className="font-mono text-[10px] text-sky-300">15c</span>
          </button>
          <button
            disabled={myCoins < 20}
            onClick={() => { sfx.ready(); onInput({ action: "sabotage", type: "flip" }); }}
            className="py-3 px-2 rounded-2xl bg-gradient-to-b from-rose-500/15 to-[#0d111a] border border-rose-500/30 hover:border-rose-400 text-xs font-bold flex flex-col items-center gap-1 disabled:opacity-35 transition"
          >
            <RotateCcw className="w-4 h-4 text-rose-300" />
            <span className="text-white">Flip Screen</span>
            <span className="font-mono text-[10px] text-rose-300">20c</span>
          </button>
        </div>
      </div>
    </div>
  );
}
