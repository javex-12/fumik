"use client";

import { useEffect } from "react";
import {
  Anchor, Bolt, Compass, Crown, Flame, Gem, Moon, RotateCcw, Shield, Sparkles, Star, Sun, Trophy,
} from "lucide-react";
import type { Player } from "@fumik/shared/types";

const ICONS = [Anchor, Bolt, Compass, Crown, Flame, Gem, Moon, Shield, Sparkles, Star, Sun, Trophy];

interface Props {
  state: any;
  players: Player[];
  myUserId: string;
  isHost: boolean;
  onInput: (data: any) => void;
  onRematch: () => void;
}

export default function MemoryDuelMP({ state, players, myUserId, isHost, onInput, onRematch }: Props) {
  useEffect(() => {
    if (!state?.mismatchPending || !isHost) return;
    const t = window.setTimeout(() => {
      onInput({ action: "resolve_mismatch" });
    }, 850);
    return () => window.clearTimeout(t);
  }, [state?.mismatchPending, isHost, onInput]);

  if (!state) return null;

  const currentUid = state.playerOrder?.[state.turnIndex];
  const isMyTurn = state.status === "playing" && currentUid === myUserId && !state.mismatchPending;
  const activeName = players.find((p) => p.userId === currentUid)?.name || "Player";
  const winnerName = players.find((p) => p.userId === state.winnerUserId)?.name;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-4">
      <div className="w-full flex flex-wrap items-center justify-center gap-2">
        {(state.playerOrder || []).map((uid: string, i: number) => {
          const p = players.find((x) => x.userId === uid);
          const isTurn = state.status === "playing" && i === state.turnIndex;
          return (
            <div
              key={uid}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                isTurn ? "bg-[#ff5c28]/15 border-[#ff5c28] text-white" : "bg-white/[0.03] border-white/5 text-slate-400"
              }`}
            >
              <span className="truncate max-w-[90px]">{p?.name || `P${i + 1}`}</span>
              <span className="font-mono font-bold text-[#18d88b]">{state.scores?.[uid] || 0}</span>
            </div>
          );
        })}
      </div>

      <div className="text-sm font-bold text-white">
        {state.status === "gameover"
          ? `${winnerName || "Player"} wins!`
          : isMyTurn
          ? "Your turn — flip 2 cards"
          : `${activeName}'s turn`}
      </div>

      <div
        className="w-full fumik-panel rounded-3xl p-3 sm:p-4 grid gap-2 sm:gap-2.5 no-select"
        style={{ gridTemplateColumns: `repeat(${state.cols || 4}, minmax(0, 1fr))` }}
      >
        {(state.cards || []).map((card: any) => {
          const Icon = ICONS[card.iconIdx % ICONS.length];
          const show = card.flipped || Boolean(card.matchedBy);
          return (
            <button
              key={card.id}
              onClick={() => isMyTurn && !show && onInput({ cardId: card.id })}
              className={`aspect-square rounded-2xl border flex items-center justify-center transition ${
                card.matchedBy
                  ? "bg-[#18d88b]/15 border-[#18d88b]/45 text-[#18d88b]"
                  : show
                  ? "bg-[#ff5c28] border-[#ff5c28] text-[#0b0d12]"
                  : isMyTurn
                  ? "bg-[#172030] hover:bg-[#233049] border-white/[0.08]"
                  : "bg-[#141a26] border-white/[0.05] opacity-80"
              }`}
            >
              {show && <Icon className="w-6 h-6 sm:w-7 sm:h-7" />}
            </button>
          );
        })}
      </div>

      {state.status === "gameover" && (
        <button onClick={onRematch} className="px-5 py-2.5 rounded-xl fumik-btn-primary text-xs flex items-center gap-2">
          <RotateCcw className="w-4 h-4" /> Rematch
        </button>
      )}
    </div>
  );
}
