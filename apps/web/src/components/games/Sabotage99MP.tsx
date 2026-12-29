"use client";

import { Coins, Droplets, Minimize2, RotateCcw, Zap } from "lucide-react";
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

  return (
    <div
      className={`relative w-full max-w-2xl mx-auto flex flex-col gap-5 items-center transition-transform duration-300 ${
        isFlipped ? "rotate-180" : ""
      }`}
    >
      {/* Ink Splat Sabotage Overlay */}
      {isInked && (
        <div className="pointer-events-none fixed inset-0 z-[120] flex items-center justify-center bg-[#07090e]/60 backdrop-blur-md">
          <div className="px-6 py-4 rounded-3xl bg-[#ff5c28] text-[#0b0d12] font-display font-bold text-2xl">
            INK SPLATTED by {myFx.byName}!
          </div>
        </div>
      )}

      {/* Race Track */}
      <div className="w-full fumik-panel rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#ff5c28]">
            {state.lastLog}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 text-amber-300 font-mono text-xs font-bold flex items-center gap-1">
            <Coins className="w-3.5 h-3.5" /> {myCoins}
          </span>
        </div>

        <div className="space-y-2.5">
          {ranked.map((r, i) => (
            <div key={r.userId} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-white truncate">
                  #{i + 1} {r.name} {r.userId === myUserId ? "(You)" : ""}
                </span>
                <span className="font-mono text-[#18d88b]">{r.pct}%</span>
              </div>
              <div className="h-3 rounded-full bg-[#0a0e16] overflow-hidden border border-white/5">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    r.userId === myUserId ? "bg-[#ff5c28]" : i === 0 ? "bg-amber-400" : "bg-[#18d88b]"
                  }`}
                  style={{ width: `${r.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tap Boost Button */}
      <button
        onClick={() => { sfx.tap(); onInput({ action: "boost" }); }}
        className={`rounded-3xl fumik-btn-primary font-display font-bold flex items-center justify-center gap-2 shadow-2xl shadow-[#ff5c28]/25 active:scale-95 transition ${
          isShrunk ? "w-28 h-12 text-xs" : "w-full max-w-sm h-24 text-2xl"
        }`}
      >
        <Zap className="w-6 h-6 fill-current" /> BOOST!
      </button>

      {/* Sabotage Shop (targets 1st place automatically!) */}
      <div className="w-full fumik-panel rounded-2xl p-3 space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] text-center">
          Sabotage 1st Place
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            disabled={myCoins < 10}
            onClick={() => { sfx.ready(); onInput({ action: "sabotage", type: "shrink" }); }}
            className="py-2.5 px-2 rounded-xl bg-white/5 hover:bg-amber-400/20 border border-white/10 text-xs font-bold flex flex-col items-center gap-1 disabled:opacity-35 transition"
          >
            <Minimize2 className="w-4 h-4 text-amber-400" />
            <span>Shrink</span>
            <span className="font-mono text-[10px] text-[#8b95a7]">10c</span>
          </button>
          <button
            disabled={myCoins < 15}
            onClick={() => { sfx.ready(); onInput({ action: "sabotage", type: "ink" }); }}
            className="py-2.5 px-2 rounded-xl bg-white/5 hover:bg-sky-400/20 border border-white/10 text-xs font-bold flex flex-col items-center gap-1 disabled:opacity-35 transition"
          >
            <Droplets className="w-4 h-4 text-sky-400" />
            <span>Ink Splat</span>
            <span className="font-mono text-[10px] text-[#8b95a7]">15c</span>
          </button>
          <button
            disabled={myCoins < 20}
            onClick={() => { sfx.ready(); onInput({ action: "sabotage", type: "flip" }); }}
            className="py-2.5 px-2 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-xs font-bold flex flex-col items-center gap-1 disabled:opacity-35 transition"
          >
            <RotateCcw className="w-4 h-4 text-rose-400" />
            <span>Flip</span>
            <span className="font-mono text-[10px] text-[#8b95a7]">20c</span>
          </button>
        </div>
      </div>
    </div>
  );
}
