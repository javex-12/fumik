"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert, Timer, Wrench } from "lucide-react";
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

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-5 items-center">
      {/* Secret Role Banner */}
      <div
        className={`w-full rounded-2xl border p-4 flex items-center justify-between gap-3 ${
          isSab ? "bg-rose-500/15 border-rose-500/45" : "bg-[#18d88b]/15 border-[#18d88b]/40"
        }`}
      >
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
            Your Secret Role
          </div>
          <div className={`font-display text-xl font-bold ${isSab ? "text-rose-400" : "text-[#18d88b]"}`}>
            {isSab ? "SABOTEUR — Break & Blend In!" : "CREW — Fix All 6 Nodes"}
          </div>
        </div>
        <div className="font-mono text-sm font-bold px-3 py-1.5 rounded-xl bg-black/40 text-white flex items-center gap-1.5 shrink-0">
          <Timer className="w-4 h-4 text-[#ff5c28]" /> {secsLeft}s
        </div>
      </div>

      <div className="text-xs font-semibold text-[#ff865f] text-center">{state.lastLog}</div>

      {state.status === "voting" ? (
        <div className="w-full fumik-panel rounded-3xl p-5 space-y-4">
          <div className="text-center space-y-1">
            <div className="text-xs font-bold uppercase tracking-widest text-rose-400">Emergency Meeting</div>
            <h3 className="font-display text-xl font-bold text-white">
              Discuss on Voice & Vote ({state.voteCount}/{(state.aliveIds || []).length})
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
                  className={`p-3 rounded-xl border flex items-center gap-3 text-left transition ${
                    picked ? "bg-rose-500/20 border-rose-500 text-white" : "bg-white/[0.03] border-white/10 hover:border-[#ff5c28]"
                  }`}
                >
                  <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.avatar || "Atlas"}`}
                    alt=""
                    className="w-9 h-9 rounded-lg bg-[#07090e]"
                  />
                  <span className="text-xs font-bold truncate">{p?.name || "Player"}</span>
                </button>
              );
            })}
          </div>

          {amAlive && (
            <button
              onClick={() => { sfx.tap(); onInput({ action: "vote", targetId: "skip" }); }}
              className="w-full py-2.5 rounded-xl fumik-btn-ghost text-xs font-bold"
            >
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
                className={`p-4 rounded-2xl border flex flex-col gap-3 transition ${
                  node.fixed ? "bg-[#18d88b]/10 border-[#18d88b]/40" : "fumik-panel"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{node.label}</span>
                  {node.fixed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#18d88b]" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#ff5c28]" />
                  )}
                </div>

                {amAlive && (
                  <div className="flex gap-1.5">
                    {!node.fixed && (
                      <button
                        onClick={() => { sfx.ready(); onInput({ action: "repair", nodeId: node.id }); }}
                        className="flex-1 py-2 rounded-xl bg-[#18d88b] text-[#07110d] text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Wrench className="w-3 h-3" /> Fix
                      </button>
                    )}
                    {isSab && node.fixed && (
                      <button
                        onClick={() => { sfx.tap(); onInput({ action: "break", nodeId: node.id }); }}
                        className="flex-1 py-2 rounded-xl bg-rose-500 text-white text-[11px] font-bold"
                      >
                        Sabotage
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="w-full flex items-center justify-between gap-3">
            <span className="text-xs text-[#8b95a7] font-mono">{fixedCount}/6 Nodes Restored</span>
            {amAlive && (
              <button
                onClick={() => { sfx.countdown(true); onInput({ action: "call_vote" }); }}
                className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg"
              >
                <ShieldAlert className="w-4 h-4" /> Call Emergency Vote
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
