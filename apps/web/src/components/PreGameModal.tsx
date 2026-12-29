"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GAME_RULES } from "@fumik/shared/rules";
import { getGameMeta } from "@fumik/shared/constants";
import GameArtwork from "./GameArtwork";
import { Check, Cpu, Play, Users, X } from "lucide-react";
import { sfx } from "@/lib/sfx";

interface PreGameModalProps {
  open: boolean;
  gameId: string | null;
  mode: "solo" | "ai" | "multiplayer";
  onClose: () => void;
  onReady: () => void;
  extraSlot?: React.ReactNode;
}

export default function PreGameModal({
  open,
  gameId,
  mode,
  onClose,
  onReady,
  extraSlot,
}: PreGameModalProps) {
  const [skipNext, setSkipNext] = useState(false);

  if (!open || !gameId) return null;
  const meta = getGameMeta(gameId);
  const rules = GAME_RULES[gameId];
  if (!meta) return null;

  const confirm = () => {
    sfx.ready();
    if (skipNext && mode !== "multiplayer") {
      localStorage.setItem(`fumik_skip_rules_${gameId}`, "1");
    }
    onReady();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[180] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 40, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 40, opacity: 0, scale: 0.98 }}
          transition={{ type: "spring", damping: 28, stiffness: 320 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-md fumik-panel rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
        >
          <div className="relative h-32 border-b border-white/[0.08] shrink-0">
            <GameArtwork gameId={meta.id} />
            <button
              onClick={onClose}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 left-4 flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#ff5c28] text-[#0b0d12] text-[10px] font-bold uppercase flex items-center gap-1">
                {mode === "ai" && <Cpu className="w-3 h-3" />}
                {mode === "multiplayer" && <Users className="w-3 h-3" />}
                {mode === "ai" ? "vs Smart AI" : mode === "multiplayer" ? "Multiplayer" : "Solo"}
              </span>
            </div>
          </div>

          <div className="p-5 space-y-4 overflow-y-auto scrollbar-thin">
            <div>
              <h3 className="font-display text-2xl font-bold text-white leading-tight">{meta.name}</h3>
              <p className="text-xs text-[#ff865f] font-medium mt-0.5">{rules?.headline || meta.tagline}</p>
            </div>

            {rules && (
              <div className="space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7]">How to Play</div>
                <ul className="space-y-2">
                  {rules.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed">
                      <span className="w-4 h-4 rounded-full bg-[#ff5c28]/15 text-[#ff5c28] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {rules.controls.map((c) => (
                    <span
                      key={c}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] font-mono text-[10px] text-slate-300"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {extraSlot}

            {mode !== "multiplayer" && (
              <label className="flex items-center gap-2 text-xs text-[#8b95a7] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={skipNext}
                  onChange={(e) => setSkipNext(e.target.checked)}
                  className="accent-[#ff5c28] rounded"
                />
                Don&apos;t show rules again for {meta.name}
              </label>
            )}
          </div>

          <div className="p-4 border-t border-white/[0.07] bg-[#0a0d14] shrink-0">
            <button
              onClick={confirm}
              className="w-full h-12 rounded-2xl fumik-btn-primary text-sm flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {mode === "multiplayer" ? "Ready — Enter Room" : "Ready — Start Game"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
