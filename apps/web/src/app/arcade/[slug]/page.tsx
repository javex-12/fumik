"use client";

import { use, useRef, useState } from "react";
import Link from "next/link";
import { ARCADE_GAMES, getGameMeta } from "@fumik/shared/constants";
import { ArrowLeft, Maximize2, RotateCcw } from "lucide-react";

export default function ArcadePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const game = getGameMeta(slug);
  const [reloadKey, setReloadKey] = useState(0);
  const frameWrapRef = useRef<HTMLDivElement>(null);

  if (!game || game.mode !== "arcade" || !game.embedPath) {
    return (
      <div className="min-h-screen bg-[#090b10] text-white flex flex-col items-center justify-center p-6 gap-4">
        <p className="text-sm text-slate-400">Game not found.</p>
        <Link href="/" className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs">
          Back to Library
        </Link>
      </div>
    );
  }

  const toggleFullscreen = () => {
    const el = frameWrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-50 flex flex-col">
      <header className="border-b border-white/5 bg-[#090b10]/90 backdrop-blur-xl px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition shrink-0"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="text-lg">{game.emoji}</span>
          <div className="truncate">
            <div className="text-sm font-bold leading-none">{game.name}</div>
            <div className="text-[10px] text-slate-400 mt-0.5 truncate">{game.tagline}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Restart</span>
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
            title="Fullscreen"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center p-3 sm:p-6 gap-4">
        <div
          ref={frameWrapRef}
          className="w-full max-w-4xl flex-1 min-h-[70vh] rounded-3xl overflow-hidden border border-white/10 bg-black shadow-2xl"
        >
          <iframe
            key={reloadKey}
            src={game.embedPath}
            title={game.name}
            className="w-full h-full min-h-[70vh] border-0"
            allow="fullscreen"
          />
        </div>

        <div className="w-full max-w-4xl flex items-center gap-2 overflow-x-auto scrollbar-thin pb-2">
          <span className="text-[11px] font-semibold text-slate-500 shrink-0 mr-1">More Arcade:</span>
          {ARCADE_GAMES.map((g) => (
            <Link
              key={g.id}
              href={`/arcade/${g.id}`}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 border transition ${
                g.id === game.id
                  ? "bg-white text-slate-950 border-white"
                  : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
              }`}
            >
              <span>{g.emoji}</span> {g.name}
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
