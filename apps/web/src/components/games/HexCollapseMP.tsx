"use client";

import { Repeat, Waves } from "lucide-react";
import type { Player } from "@fumik/shared/types";
import { sfx } from "@/lib/sfx";

const AVATAR_COLORS = ["#ff5c28", "#18d88b", "#38bdf8", "#facc15", "#e879f9", "#fb7185", "#f8fafc", "#a3e635"];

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

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-4">
      <div className="w-full fumik-panel rounded-2xl px-4 py-3 text-center space-y-1">
        <div className="text-sm font-bold text-white">
          {isMyTurn ? "Your turn — jump to a glowing tile!" : `${activeName}'s turn`}
        </div>
        <div className="text-xs text-[#ff865f]">{state.lastLog}</div>
      </div>

      {myPower && isMyTurn && (
        <button
          onClick={() => { sfx.ready(); onInput({ action: "use_power" }); }}
          className="px-5 py-2.5 rounded-xl bg-[#18d88b] text-[#07110d] font-bold text-xs flex items-center gap-2 shadow-lg animate-pulse"
        >
          {myPower === "shockwave" ? <Waves className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          Trigger {myPower.toUpperCase()}!
        </button>
      )}

      <div
        className="w-full fumik-panel rounded-3xl p-2.5 sm:p-4 grid gap-1.5 sm:gap-2 no-select"
        style={{ gridTemplateColumns: `repeat(${state.cols || 5}, minmax(0, 1fr))` }}
      >
        {(state.tiles || []).map((row: any[], r: number) =>
          row.map((tile: any, c: number) => {
            const occupantId = (state.aliveIds || []).find(
              (uid: string) => state.positions?.[uid]?.r === r && state.positions?.[uid]?.c === c
            );
            const occIndex = occupantId ? state.turnOrder.indexOf(occupantId) : -1;
            const occColor = occIndex >= 0 ? AVATAR_COLORS[occIndex % AVATAR_COLORS.length] : "#ff5c28";
            const occPlayer = occupantId ? players.find((p) => p.userId === occupantId) : null;
            const canMove = isAdjacentFree(r, c);

            return (
              <button
                key={`${r}-${c}`}
                disabled={!canMove}
                onClick={() => { sfx.tap(); onInput({ action: "move", r, c }); }}
                className={`relative aspect-square rounded-xl flex items-center justify-center transition ${
                  tile.state === "gone"
                    ? "bg-transparent border border-dashed border-white/[0.05] opacity-25"
                    : canMove
                    ? "bg-[#1a2639] border-2 border-[#18d88b] hover:bg-[#18d88b]/20 cursor-pointer"
                    : "bg-[#141a26] border border-white/[0.08]"
                }`}
              >
                {tile.power && !occupantId && tile.state !== "gone" && (
                  tile.power === "shockwave" ? (
                    <Waves className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Repeat className="w-4 h-4 text-sky-400" />
                  )
                )}
                {occupantId && (
                  <span
                    className="w-[74%] h-[74%] rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold text-[#0b0d12] shadow-lg"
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

      <div className="flex flex-wrap justify-center gap-2">
        {(state.aliveIds || []).map((uid: string) => {
          const p = players.find((x) => x.userId === uid);
          const color = AVATAR_COLORS[state.turnOrder.indexOf(uid) % AVATAR_COLORS.length];
          return (
            <span key={uid} className="px-2.5 py-1 rounded-lg bg-white/5 text-[11px] font-semibold flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
              {p?.name}
            </span>
          );
        })}
      </div>
    </div>
  );
}
