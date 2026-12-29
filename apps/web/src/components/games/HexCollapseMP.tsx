"use client";

import { Repeat, Waves } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { sfx } from "@/lib/sfx";

const PAWN_COLORS = ["#ff5c28", "#18d88b", "#38bdf8", "#facc15", "#e879f9", "#fb7185", "#f8fafc", "#a3e635"];
const HEX_CLIP = "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)";

interface Props {
  state: any;
  players: Player[];
  myUserId: string;
  onInput: (data: any) => void;
}

export default function HexCollapseMP({ state, players, myUserId, onInput }: Props) {
  if (!state) return null;

  const activeUid = state.turnOrder?.[state.turnIndex];
  const isMyTurn = state.status === "playing" && activeUid === myUserId;
  const activeName = players.find((p) => p.userId === activeUid)?.name || "Player";
  const myPos = state.positions?.[myUserId];
  const myPower = state.powers?.[myUserId];

  const isAdjacentFree = (r: number, c: number) => {
    if (!isMyTurn || !myPos) return false;
    const dr = Math.abs(r - myPos.r);
    const dc = Math.abs(c - myPos.c);
    if (dr > 1 || dc > 1 || (dr === 0 && dc === 0)) return false;
    if (state.tiles?.[r]?.[c]?.state === "gone") return false;
    return !(state.aliveIds || []).some(
      (uid: string) => state.positions?.[uid]?.r === r && state.positions?.[uid]?.c === c
    );
  };

  const cols = state.cols || 5;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-5">
      <div className="w-full rounded-2xl bg-gradient-to-r from-[#121928] via-[#17121e] to-[#121928] border border-white/10 px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#ff5c28]">
            {cols}×{state.rows || cols} Lava Arena
          </div>
          <div className="font-display text-lg font-bold text-white">
            {isMyTurn ? "Your move — pick a glowing hex" : `${activeName}'s turn`}
          </div>
        </div>
        <div className="text-xs text-slate-400">{state.lastLog}</div>
      </div>

      {myPower && isMyTurn && (
        <button
          onClick={() => { sfx.ready(); onInput({ action: "use_power" }); }}
          className="px-6 py-2.5 rounded-2xl bg-[#18d88b] text-[#07110d] font-bold text-xs flex items-center gap-2 shadow-[0_0_24px_rgba(24,216,139,0.45)] animate-pulse"
        >
          {myPower === "shockwave" ? <Waves className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          Activate {myPower.toUpperCase()}
        </button>
      )}

      {/* Real Hexagonal Tile Arena */}
      <div className="w-full rounded-[2rem] border border-white/[0.08] bg-[radial-gradient(circle_at_center,#18121e_0%,#07090e_80%)] p-4 sm:p-6 shadow-2xl no-select">
        <div
          className="grid gap-1 sm:gap-2 mx-auto"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {(state.tiles || []).map((row: any[], r: number) =>
            row.map((tile: any, c: number) => {
              const occId = (state.aliveIds || []).find(
                (uid: string) => state.positions?.[uid]?.r === r && state.positions?.[uid]?.c === c
              );
              const occIdx = occId ? state.turnOrder.indexOf(occId) : -1;
              const occColor = occIdx >= 0 ? PAWN_COLORS[occIdx % PAWN_COLORS.length] : "#ff5c28";
              const occPlayer = occId ? players.find((p) => p.userId === occId) : null;
              const canMove = isAdjacentFree(r, c);

              return (
                <button
                  key={`${r}-${c}`}
                  disabled={!canMove}
                  onClick={() => { sfx.tap(); onInput({ action: "move", r, c }); }}
                  style={{ clipPath: HEX_CLIP }}
                  className={`relative aspect-square flex items-center justify-center transition-all duration-150 ${
                    tile.state === "gone"
                      ? "bg-[#ff5c28]/[0.05] scale-90 opacity-20"
                      : canMove
                      ? "bg-gradient-to-b from-[#1e3531] to-[#11201d] hover:from-[#18d88b]/40 hover:to-[#0f241f] ring-inset cursor-pointer scale-[1.03]"
                      : "bg-gradient-to-b from-[#232d40] to-[#131926]"
                  }`}
                >
                  {canMove && !occId && (
                    <span className="w-3 h-3 rounded-full bg-[#18d88b] shadow-[0_0_12px_rgba(24,216,139,0.9)]" />
                  )}
                  {tile.power && !occId && tile.state !== "gone" && !canMove && (
                    tile.power === "shockwave" ? (
                      <Waves className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Repeat className="w-4 h-4 text-sky-400" />
                    )
                  )}
                  {occId && (
                    <span
                      className="w-[62%] h-[62%] rounded-full border-2 border-white flex items-center justify-center text-[11px] font-display font-bold text-[#0b0d12] shadow-lg"
                      style={{ backgroundColor: occColor }}
                      title={occPlayer?.name}
                    >
                      {(occPlayer?.name || "P").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {(state.aliveIds || []).map((uid: string) => {
          const p = players.find((x) => x.userId === uid);
          const color = PAWN_COLORS[state.turnOrder.indexOf(uid) % PAWN_COLORS.length];
          return (
            <span key={uid} className="px-3 py-1.5 rounded-xl bg-[#0f131c] border border-white/[0.08] text-xs font-semibold flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
              {p?.name}
            </span>
          );
        })}
      </div>
    </div>
  );
}
