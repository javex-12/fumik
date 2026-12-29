"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Anchor, Bolt, Compass, Crown, Flame, Gem, Moon, RotateCcw, Shield, Sparkles, Star, Sun, Trophy,
} from "lucide-react";

const ICONS = [Anchor, Bolt, Compass, Crown, Flame, Gem, Moon, Shield, Sparkles, Star, Sun, Trophy];

interface Card {
  id: number;
  iconIdx: number;
  flipped: boolean;
  matched: boolean;
}

function buildDeck(pairs: number): Card[] {
  const chosen = ICONS.slice(0, pairs);
  const items = chosen.flatMap((_, idx) => [idx, idx]);
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items.map((iconIdx, id) => ({ id, iconIdx, flipped: false, matched: false }));
}

export default function GameMemory() {
  const [pairs, setPairs] = useState(8);
  const [cards, setCards] = useState<Card[]>(() => buildDeck(8));
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  const reset = useCallback((p: number = pairs) => {
    setPairs(p);
    setCards(buildDeck(p));
    setPicked([]);
    setMoves(0);
    setCombo(0);
    setLocked(false);
    setWon(false);
  }, [pairs]);

  const flip = (idx: number) => {
    if (locked || cards[idx].flipped || cards[idx].matched) return;
    const next = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextPicked = [...picked, idx];
    setCards(next);
    setPicked(nextPicked);

    if (nextPicked.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextPicked;
      if (next[a].iconIdx === next[b].iconIdx) {
        const matched = next.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
        setCards(matched);
        setPicked([]);
        setCombo((cm) => cm + 1);
        if (matched.every((c) => c.matched)) setWon(true);
      } else {
        setLocked(true);
        setCombo(0);
        window.setTimeout(() => {
          setCards((cur) => cur.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c)));
          setPicked([]);
          setLocked(false);
        }, 650);
      }
    }
  };

  useEffect(() => {
    if (won) {
      const key = `fumik_memory_best_${pairs}`;
      const prev = Number(localStorage.getItem(key) || 999);
      if (moves < prev) localStorage.setItem(key, String(moves));
    }
  }, [won, moves, pairs]);

  return (
    <div className="w-full max-w-[500px] mx-auto flex flex-col items-center gap-4">
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 bg-[#0f131c] border border-white/[0.08] p-1 rounded-xl">
          {[
            { label: "4×4", p: 8 },
            { label: "6×4", p: 12 },
          ].map((opt) => (
            <button
              key={opt.p}
              onClick={() => reset(opt.p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                pairs === opt.p ? "bg-[#ff5c28] text-[#0b0d12]" : "text-slate-400 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="fumik-panel rounded-xl px-3 py-1.5 font-mono text-xs font-bold">
            Moves: {moves}
          </div>
          {combo >= 2 && (
            <div className="px-2.5 py-1.5 rounded-xl bg-[#18d88b]/20 text-[#18d88b] font-mono text-xs font-bold">
              {combo}× Combo
            </div>
          )}
          <button onClick={() => reset()} className="p-2 rounded-xl fumik-btn-ghost" title="Restart">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        className={`relative w-full fumik-panel rounded-3xl p-3 sm:p-4 grid gap-2 sm:gap-2.5 no-select ${
          pairs === 8 ? "grid-cols-4" : "grid-cols-4 sm:grid-cols-6"
        }`}
      >
        {cards.map((card, idx) => {
          const Icon = ICONS[card.iconIdx];
          const show = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              onClick={() => flip(idx)}
              className={`aspect-square rounded-2xl border flex items-center justify-center transition-all duration-150 ${
                card.matched
                  ? "bg-[#18d88b]/15 border-[#18d88b]/50 text-[#18d88b]"
                  : show
                  ? "bg-[#ff5c28] border-[#ff5c28] text-[#0b0d12] scale-[1.03]"
                  : "bg-[#172030] hover:bg-[#212d44] border-white/[0.08] text-transparent"
              }`}
            >
              {show && <Icon className="w-6 h-6 sm:w-7 sm:h-7" />}
            </button>
          );
        })}

        {won && (
          <div className="absolute inset-0 rounded-3xl bg-[#07090e]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="font-display text-3xl font-bold text-white">Cleared in {moves} moves!</div>
            <button onClick={() => reset()} className="px-6 py-3 rounded-xl fumik-btn-primary text-sm">
              Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
