"use client";

import { useState } from "react";
import { AlertTriangle, Gem, Heart, ShieldAlert } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { sfx } from "@/lib/sfx";

const GEM_STYLE: Record<string, { bg: string; label: string }> = {
  ruby: { bg: "bg-rose-500 text-white", label: "Ruby" },
  emerald: { bg: "bg-[#18d88b] text-[#07110d]", label: "Emerald" },
  sapphire: { bg: "bg-sky-400 text-[#07110d]", label: "Sapphire" },
};

interface Props {
  state: any;
  players: Player[];
  myUserId: string;
  onInput: (data: any) => void;
}

export default function LiarsVaultMP({ state, players, myUserId, onInput }: Props) {
  const [selected, setSelected] = useState<number[]>([]);
  const [claim, setClaim] = useState<"ruby" | "emerald" | "sapphire">("ruby");

  if (!state) return null;

  const activeUid = state.playerOrder?.[state.turnIndex];
  const isMyTurn = state.status === "playing" && activeUid === myUserId;
  const activeName = players.find((p) => p.userId === activeUid)?.name || "Player";
  const myHand: string[] = state.myHand || [];
  const lastDeposit = state.lastDeposit;
  const canCallBs = Boolean(lastDeposit && lastDeposit.senderId !== myUserId && (state.lives?.[myUserId] || 0) > 0);

  const toggleIdx = (idx: number) => {
    setSelected((prev) => {
      if (prev.includes(idx)) return prev.filter((x) => x !== idx);
      if (prev.length >= 2) return [...prev.slice(1), idx];
      return [...prev, idx];
    });
  };

  const submitDeposit = () => {
    if (!selected.length) return;
    sfx.ready();
    onInput({ action: "deposit", indices: selected, claimedGem: claim });
    setSelected([]);
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-5 items-center">
      {/* Players & Lives */}
      <div className="w-full flex flex-wrap justify-center gap-2">
        {(state.playerOrder || []).map((uid: string) => {
          const p = players.find((x) => x.userId === uid);
          const lives = state.lives?.[uid] || 0;
          const isTurn = uid === activeUid && state.status === "playing";
          return (
            <div
              key={uid}
              className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
                lives <= 0
                  ? "bg-black/30 border-white/5 opacity-35"
                  : isTurn
                  ? "bg-[#ff5c28]/15 border-[#ff5c28] text-white"
                  : "bg-[#0f131c] border-white/10 text-slate-300"
              }`}
            >
              <span className="truncate max-w-[90px]">{p?.name || "Player"}</span>
              <span className="flex items-center gap-0.5 text-rose-400">
                {Array.from({ length: lives }).map((_, i) => (
                  <Heart key={i} className="w-3 h-3 fill-current" />
                ))}
              </span>
            </div>
          );
        })}
      </div>

      {/* Vault Center */}
      <div className="w-full fumik-panel rounded-3xl p-6 text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 text-[11px] font-bold uppercase tracking-wider text-[#8b95a7]">
          <Gem className="w-3.5 h-3.5 text-[#ff5c28]" /> Vault Pot: {state.vaultCount} gems
        </div>
        <div className="font-display text-xl sm:text-2xl font-bold text-white">
          {lastDeposit
            ? `${players.find((p) => p.userId === lastDeposit.senderId)?.name || "Someone"} claims ${lastDeposit.claimedCount}× ${lastDeposit.claimedGem.toUpperCase()}`
            : `${isMyTurn ? "Your turn" : `${activeName}'s turn`} — deposit gems`}
        </div>
        <p className="text-xs text-[#ff865f] font-medium">{state.lastLog}</p>

        {canCallBs && (
          <button
            onClick={() => { sfx.countdown(true); onInput({ action: "call_bs" }); }}
            className="mt-2 px-6 py-3 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-display font-bold text-sm inline-flex items-center gap-2 shadow-lg shadow-rose-500/25 transition active:scale-95"
          >
            <ShieldAlert className="w-4 h-4" /> SLAM BS!
          </button>
        )}
      </div>

      {/* My Secret Hand */}
      {(state.lives?.[myUserId] || 0) > 0 && (
        <div className="w-full fumik-panel rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7]">
              Your Secret Hand (pick 1–2)
            </span>
            <span className="text-[11px] font-semibold text-white">
              {isMyTurn ? "Your move!" : `Waiting on ${activeName}`}
            </span>
          </div>

          <div className="flex flex-wrap justify-center gap-2.5">
            {myHand.map((gem, idx) => {
              const st = GEM_STYLE[gem] || GEM_STYLE.ruby;
              const isSel = selected.includes(idx);
              return (
                <button
                  key={`${gem}-${idx}`}
                  onClick={() => isMyTurn && toggleIdx(idx)}
                  className={`w-16 h-20 rounded-2xl font-bold text-xs flex flex-col items-center justify-center gap-1.5 transition ${st.bg} ${
                    isSel ? "ring-4 ring-white -translate-y-2 shadow-xl" : "opacity-85 hover:opacity-100"
                  }`}
                >
                  <Gem className="w-5 h-5" />
                  <span>{st.label}</span>
                </button>
              );
            })}
          </div>

          {isMyTurn && (
            <div className="space-y-3 pt-2 border-t border-white/[0.08]">
              <div className="flex items-center justify-center gap-2">
                <span className="text-[10px] font-bold uppercase text-[#8b95a7]">Claim as:</span>
                {(["ruby", "emerald", "sapphire"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setClaim(g)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize border transition ${
                      claim === g ? "bg-white text-[#0b0d12] border-white" : "bg-white/5 text-slate-300 border-white/10"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <button
                disabled={!selected.length}
                onClick={submitDeposit}
                className="w-full h-11 rounded-xl fumik-btn-primary text-sm flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <AlertTriangle className="w-4 h-4" />
                Deposit {selected.length || ""} Face-Down as {claim.toUpperCase()}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
