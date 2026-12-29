"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert, Wrench } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { sfx } from "@/lib/sfx";

interface Props {
  state: any;
  players: Player[];
  myUserId: string;
  isHost: boolean;
  onInput: (data: any) => void;
}

export default function SuspensionMP({ state, players, myUserId, isHost, onInput }: Props) {
  const [secsLeft, setSecsLeft] = useState(120);

  useEffect(() => {
    if (!state?.meltdownAt || state?.status === "gameover") return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((state.meltdownAt - Date.now()) / 1000));
      setSecsLeft(rem);
      if (rem === 0 && isHost) onInput({ action: "check_meltdown" });
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [state?.meltdownAt, state?.status, isHost, onInput]);

  if (!state) return null;

  const isSab = state.myRole === "saboteur";
  const amAlive = (state.aliveIds || []).includes(myUserId);
  const fixedCount = (state.nodes || []).filter((n: any) => n.fixed).length;
  const pct = Math.min(100, Math.round((secsLeft / 120) * 100));

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-5 items-center">
      {/* Classified Reactor Core Header */}
      <div className="w-full rounded-3xl border border-white/10 bg-gradient-to-b from-[#141a28] to-[#0a0d15] p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xl">
        <div className="flex items-center gap-4">
          {/* Meltdown Ring */}
          <div className="relative w-18 h-18 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke={secsLeft <= 30 ? "#f43f5e" : "#18d88b"}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${pct * 2.64} 264`}
              />
            </svg>
            <span className="absolute font-mono text-sm font-bold text-white">{secsLeft}s</span>
          </div>

          <div>
            <div className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
              isSab ? "bg-rose-500/20 text-rose-400" : "bg-[#18d88b]/20 text-[#18d88b]"
            }`}>
              Classified • {isSab ? "Saboteur" : "Crew"}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-1">
              {isSab ? "Sabotage nodes & stay undetected" : "Restore all 6 reactor nodes"}
            </h2>
            <p className="text-xs text-[#ff865f] mt-0.5">{state.lastLog}</p>
          </div>
        </div>

        <div className="text-center shrink-0">
          <div className="font-mono text-2xl font-bold text-[#18d88b]">{fixedCount}/6</div>
          <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Online</div>
        </div>
      </div>

      {state.status === "voting" ? (
        <div className="w-full fumik-panel rounded-3xl p-6 space-y-5 border-rose-500/30">
          <div className="text-center space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-rose-400">Emergency Meeting</div>
            <h3 className="font-display text-2xl font-bold text-white">
              Vote to Eject ({state.voteCount}/{(state.aliveIds || []).length})
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(state.aliveIds || []).map((uid: string) => {
              const p = players.find((x) => x.userId === uid);
              const picked = state.myVote === uid;
              return (
                <button
                  key={uid}
                  disabled={!amAlive}
                  onClick={() => { sfx.tap(); onInput({ action: "vote", targetId: uid }); }}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left transition ${
                    picked ? "bg-rose-500/20 border-rose-500 text-white" : "bg-[#111622] border-white/10 hover:border-[#ff5c28]"
                  }`}
                >
                  <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.avatar || "Atlas"}`}
                    alt=""
                    className="w-10 h-10 rounded-xl bg-[#07090e]"
                  />
                  <span className="text-sm font-bold truncate">{p?.name || "Player"}</span>
                </button>
              );
            })}
          </div>

          {amAlive && (
            <button onClick={() => { sfx.tap(); onInput({ action: "vote", targetId: "skip" }); }} className="w-full h-11 rounded-xl fumik-btn-ghost text-xs font-bold">
              Skip Vote
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-3">
            {(state.nodes || []).map((node: any) => (
              <div
                key={node.id}
                className={`rounded-2xl p-4 border flex flex-col justify-between gap-4 transition ${
                  node.fixed
                    ? "bg-gradient-to-b from-[#112620] to-[#0b1512] border-[#18d88b]/45"
                    : "bg-gradient-to-b from-[#1b1f2d] to-[#0f131c] border-white/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{node.label}</span>
                  {node.fixed ? (
                    <CheckCircle2 className="w-5 h-5 text-[#18d88b]" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-[#ff5c28] animate-pulse" />
                  )}
                </div>

                <div className="h-1.5 rounded-full bg-black/50 overflow-hidden">
                  <div className={`h-full transition-all duration-300 ${node.fixed ? "w-full bg-[#18d88b]" : "w-1/4 bg-[#ff5c28]"}`} />
                </div>

                {amAlive && (
                  <div className="flex gap-1.5">
                    {!node.fixed && (
                      <button
                        onClick={() => { sfx.ready(); onInput({ action: "repair", nodeId: node.id }); }}
                        className="flex-1 py-2 rounded-xl bg-[#18d88b] hover:bg-[#32e59d] text-[#07110d] text-xs font-bold flex items-center justify-center gap-1 transition"
                      >
                        <Wrench className="w-3.5 h-3.5" /> Restore
                      </button>
                    )}
                    {isSab && node.fixed && (
                      <button
                        onClick={() => { sfx.tap(); onInput({ action: "break", nodeId: node.id }); }}
                        className="flex-1 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold transition"
                      >
                        Sabotage
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {amAlive && (
            <button
              onClick={() => { sfx.countdown(true); onInput({ action: "call_vote" }); }}
              className="px-7 py-3.5 rounded-2xl bg-gradient-to-b from-rose-400 to-rose-600 hover:from-rose-300 hover:to-rose-500 text-white font-display font-bold text-sm flex items-center gap-2 shadow-xl shadow-rose-500/25 transition active:scale-95"
            >
              <ShieldAlert className="w-4 h-4" /> Call Emergency Vote
            </button>
          )}
        </>
      )}
    </div>
  );
}
