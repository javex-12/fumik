"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ARCADE_GAMES, getGameMeta } from "@fumik/shared/constants";
import FumikGameShell from "@/components/FumikGameShell";
import PreGameModal from "@/components/PreGameModal";
import Game2048 from "@/components/games/Game2048";
import GameSnake from "@/components/games/GameSnake";
import GameSkyFlap from "@/components/games/GameSkyFlap";
import GameMinesweeper from "@/components/games/GameMinesweeper";
import GameWordle from "@/components/games/GameWordle";
import GameMemory from "@/components/games/GameMemory";
import GameTetris from "@/components/games/GameTetris";
import { BookOpen } from "lucide-react";

export default function ArcadePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const resolvedSlug = slug === "hextris" ? "snake" : slug === "clumsy-bird" ? "skyflap" : slug;
  const game = getGameMeta(resolvedSlug);
  const [rulesOpen, setRulesOpen] = useState(false);

  useEffect(() => {
    if (!resolvedSlug) return;
    if (localStorage.getItem(`fumik_skip_rules_${resolvedSlug}`) !== "1") {
      setRulesOpen(true);
    }
  }, [resolvedSlug]);

  if (!game || game.mode !== "arcade") {
    return (
      <FumikGameShell title="Arcade" subtitle="Not found">
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          <p className="text-sm text-[#8b95a7]">That arcade game doesn&apos;t exist.</p>
          <Link href="/" className="px-5 py-2.5 rounded-xl fumik-btn-primary text-xs">
            Back to Games
          </Link>
        </div>
      </FumikGameShell>
    );
  }

  return (
    <FumikGameShell
      title={game.name}
      subtitle={game.tagline}
      statusPill={
        <span className="px-2 py-0.5 rounded-full bg-[#ff5c28]/15 text-[#ff5c28] text-[10px] font-bold uppercase">
          Solo
        </span>
      }
      rightSlot={
        <button
          onClick={() => setRulesOpen(true)}
          className="w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center"
          title="Rules"
        >
          <BookOpen className="w-4 h-4" />
        </button>
      }
    >
      <PreGameModal
        open={rulesOpen}
        gameId={resolvedSlug}
        mode="solo"
        onClose={() => setRulesOpen(false)}
        onReady={() => setRulesOpen(false)}
      />

      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        {resolvedSlug === "2048" && <Game2048 />}
        {resolvedSlug === "snake" && <GameSnake />}
        {resolvedSlug === "skyflap" && <GameSkyFlap />}
        {resolvedSlug === "minesweeper" && <GameMinesweeper />}
        {resolvedSlug === "wordguess" && <GameWordle />}
        {resolvedSlug === "memory" && <GameMemory />}
        {resolvedSlug === "tetris" && <GameTetris />}

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin pb-1 max-w-full">
          <span className="text-[11px] font-semibold text-[#5e687a] shrink-0 mr-1">More games:</span>
          {ARCADE_GAMES.map((g) => (
            <Link
              key={g.id}
              href={`/arcade/${g.id}`}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                g.id === resolvedSlug ? "bg-[#ff5c28] text-[#0b0d12] font-bold" : "fumik-btn-ghost"
              }`}
            >
              {g.name}
            </Link>
          ))}
        </div>
      </div>
    </FumikGameShell>
  );
}
