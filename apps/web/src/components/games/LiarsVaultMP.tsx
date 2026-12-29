"use client";

import { useState } from "react";
import { Gem, Heart, ShieldAlert, Vault } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { sfx } from "@/lib/sfx";

const GEM_STYLE: Record<string, { frame: string; text: string; label: string; glow: string }> = {
  ruby: { frame: "from-rose-500/35 via-rose-900/50 to-[#140b0e] border-rose-400/60", text: "text-rose-300", label: "Ruby", glow: "shadow-rose-500/20" },
  emerald: { frame: "from-[#18d88b]/30 via-emerald-950/60 to-[#0a1410] border-[#18d88b]/60", text: "text-[#18d88b]", label: "Emerald", glow: "shadow-emerald-500/20" },
  sapphire: { frame: "from-sky-400/30 via-sky-950/60 to-[#0a1118] border-sky-400/60", text: "text-sky-300", label: "Sapphire", glow: "shadow-sky-500/20" },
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

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-5 items-center">
      {/* Players around the table */}
      <div className="w-full flex flex-wrap justify-center gap-2.5">
        {(state.playerOrder || []).map((uid: string) => {
          const p = players.find((x) => x.userId === uid);
          const lives = state.lives?.[uid] || 0;
          const isTurn = uid === activeUid && state.status === "playing";
          return (
            <div
              key={uid}
              className={`px-3 py-2 rounded-2xl border flex items-center gap-2.5 transition ${
                lives <= 0
                  ? "bg-black/30 border-white/5 opacity-35 grayscale"
                  : isTurn
                  ? "bg-[#1a1f2e] border-[#ff5c28] shadow-[0_0_20px_rgba(255,92,40,0.25)]"
                  : "bg-[#0f131c] border-white/[0.08]"
              }`}
            >
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.avatar || "Atlas"}`}
                alt=""
                className="w-7 h-7 rounded-lg bg-[#07090e]"
              />
              <div>
                <div className="text-xs font-bold text-white leading-none">{p?.name || "Player"}</div>
                <div className="flex items-center gap-0.5 text-rose-400 mt-1">
                  {Array.from({ length: lives }).map((_, i) => (
                    <Heart key={i} className="w-2.5 h-2.5 fill-current" />
                  ))}
                  {lives === 0 && <span className="text-[9px] text-slate-500">OUT</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Dramatic BS Reveal Banner */}
      {state.lastReveal && (
        <div className={`w-full rounded-3xl border-2 p-4 text-center space-y-3 ${
          state.lastReveal.wasHonest
            ? "bg-[#18d88b]/12 border-[#18d88b]/50"
            : "bg-rose-500/15 border-rose-500/60"
        }`}>
          <div className={`text-xs font-bold uppercase tracking-[0.2em] ${
            state.lastReveal.wasHonest ? "text-[#18d88b]" : "text-rose-400"
          }`}>
            {state.lastReveal.wasHonest ? "Honest Deposit! Caller Lost 1 Heart" : "Busted Lying! Sender Lost 1 Heart"}
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-xs text-slate-300">
              Claimed <b>{state.lastReveal.claimedCount}× {state.lastReveal.claimedGem.toUpperCase()}</b> → Actually:
            </span>
            {(state.lastReveal.actualGems || []).map((g: string, i: number) => {
              const st = GEM_STYLE[g] || GEM_STYLE.ruby;
              return (
                <span key={i} className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold uppercase inline-flex items-center gap-1 ${st.frame} ${st.text}`}>
                  <Gem className="w-3 h-3" /> {st.label}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* High-Stakes Felt Vault Table */}
      <div className="w-full rounded-[2rem] border border-amber-400/20 bg-[radial-gradient(circle_at_center,#172033_0%,#0b0f18_75%)] p-6 sm:p-8 text-center space-y-4 shadow-2xl">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/50 border border-white/10 font-mono text-xs font-bold text-amber-300">
          <Vault className="w-3.5 h-3.5" /> POT: {state.vaultCount} GEMS
        </div>

        <div className="space-y-1.5">
          <div className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {lastDeposit ? (
              <>
                <span className="text-[#ff865f]">
                  {players.find((p) => p.userId === lastDeposit.senderId)?.name || "Rival"}
                </span>{" "}
                claims {lastDeposit.claimedCount}× {lastDeposit.claimedGem.toUpperCase()}
              </>
            ) : isMyTurn ? (
              "Your move — bluff or play straight"
            ) : (
              `Waiting on ${activeName}`
            )}
          </div>
          <p className="text-xs text-slate-300">
            {canCallBs
              ? "Don't believe them? Call BS! — or pick 1–2 gems below to keep playing."
              : state.lastLog}
          </p>
        </div>

        {canCallBs && (
          <button
            onClick={() => { sfx.countdown(true); onInput({ action: "call_bs" }); }}
            className="px-8 py-3.5 rounded-2xl bg-gradient-to-b from-rose-400 to-rose-600 hover:from-rose-300 hover:to-rose-500 text-white font-display font-bold text-base inline-flex items-center gap-2 shadow-[0_10px_30px_rgba(244,63,94,0.4)] active:scale-95 transition"
          >
            <ShieldAlert className="w-5 h-5" /> CALL BS!
          </button>
        )}
      </div>

      {/* Secret Metallic Gem Hand */}
      {(state.lives?.[myUserId] || 0) > 0 && (
        <div className="w-full fumik-panel rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#8b95a7]">
              Private Hand • Pick 1 or 2
            </span>
            <span className={`text-[11px] font-bold ${isMyTurn ? "text-[#18d88b]" : "text-slate-500"}`}>
              {isMyTurn ? "Your turn" : "Stand by"}
            </span>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {myHand.map((gem, idx) => {
              const st = GEM_STYLE[gem] || GEM_STYLE.ruby;
              const isSel = selected.includes(idx);
              return (
                <button
                  key={`${gem}-${idx}`}
                  onClick={() => isMyTurn && toggleIdx(idx)}
                  className={`w-[72px] h-24 rounded-2xl border-2 bg-gradient-to-b flex flex-col items-center justify-center gap-2 transition shadow-lg ${st.frame} ${st.glow} ${
                    isSel ? "ring-4 ring-white -translate-y-2.5 scale-105" : "hover:-translate-y-1 opacity-90"
                  }`}
                >
                  <Gem className={`w-6 h-6 ${st.text}`} />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-white">{st.label}</span>
                </button>
              );
            })}
          </div>

          {isMyTurn && (
            <div className="pt-3 border-t border-white/[0.08] flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-1.5 bg-[#07090e] p-1 rounded-xl border border-white/[0.08]">
                {(["ruby", "emerald", "sapphire"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setClaim(g)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                      claim === g ? "bg-white text-[#0b0d12]" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <button
                disabled={!selected.length}
                onClick={() => {
                  sfx.ready();
                  onInput({ action: "deposit", indices: selected, claimedGem: claim });
                  setSelected([]);
                }}
                className="flex-1 w-full h-11 rounded-xl fumik-btn-primary text-xs sm:text-sm disabled:opacity-40"
              >
                Deposit {selected.length || ""} Face-Down as {claim.toUpperCase()}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
