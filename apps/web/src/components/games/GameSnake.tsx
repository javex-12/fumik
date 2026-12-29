"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Trophy, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";

const GRID = 20;
type Pt = { x: number; y: number };

function randomFood(snake: Pt[]): Pt {
  while (true) {
    const pt = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    if (!snake.some((s) => s.x === pt.x && s.y === pt.y)) return pt;
  }
}

export default function GameSnake() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snakeRef = useRef<Pt[]>([{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]);
  const dirRef = useRef<Pt>({ x: 1, y: 0 });
  const nextDirRef = useRef<Pt>({ x: 1, y: 0 });
  const foodRef = useRef<Pt>({ x: 15, y: 10 });

  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");

  useEffect(() => {
    const saved = Number(localStorage.getItem("fumik_best_snake") || 0);
    if (saved) setBest(saved);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const cell = canvas.width / GRID;

    ctx.fillStyle = "#0a0e16";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid dots
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let x = 0; x < GRID; x++) {
      for (let y = 0; y < GRID; y++) {
        ctx.fillRect(x * cell + cell / 2 - 1, y * cell + cell / 2 - 1, 2, 2);
      }
    }

    // Food
    const f = foodRef.current;
    ctx.fillStyle = "#ff5c28";
    ctx.beginPath();
    ctx.arc(f.x * cell + cell / 2, f.y * cell + cell / 2, cell * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Snake
    snakeRef.current.forEach((seg, idx) => {
      const pad = 2;
      ctx.fillStyle = idx === 0 ? "#18d88b" : `rgba(24, 216, 139, ${Math.max(0.35, 1 - idx * 0.03)})`;
      ctx.beginPath();
      ctx.roundRect(seg.x * cell + pad, seg.y * cell + pad, cell - pad * 2, cell - pad * 2, 6);
      ctx.fill();
    });
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  const restart = useCallback(() => {
    snakeRef.current = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dirRef.current = { x: 1, y: 0 };
    nextDirRef.current = { x: 1, y: 0 };
    foodRef.current = randomFood(snakeRef.current);
    setScore(0);
    setStatus("playing");
    draw();
  }, [draw]);

  const setDirection = useCallback((x: number, y: number) => {
    if (dirRef.current.x === -x && dirRef.current.y === -y) return;
    nextDirRef.current = { x, y };
    if (status === "ready") setStatus("playing");
  }, [status]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") { e.preventDefault(); setDirection(0, -1); }
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") { e.preventDefault(); setDirection(0, 1); }
      else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); setDirection(-1, 0); }
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); setDirection(1, 0); }
      else if (e.key === " ") {
        e.preventDefault();
        if (status === "playing") setStatus("paused");
        else if (status === "paused") setStatus("playing");
        else restart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setDirection, status, restart]);

  useEffect(() => {
    if (status !== "playing") return;
    const speed = Math.max(68, 130 - Math.floor(score / 30) * 8);
    const id = window.setInterval(() => {
      dirRef.current = nextDirRef.current;
      const head = snakeRef.current[0];
      const next = { x: head.x + dirRef.current.x, y: head.y + dirRef.current.y };

      const hitWall = next.x < 0 || next.x >= GRID || next.y < 0 || next.y >= GRID;
      const hitSelf = snakeRef.current.some((s) => s.x === next.x && s.y === next.y);
      if (hitWall || hitSelf) {
        setStatus("over");
        return;
      }

      const nextSnake = [next, ...snakeRef.current];
      if (next.x === foodRef.current.x && next.y === foodRef.current.y) {
        foodRef.current = randomFood(nextSnake);
        setScore((s) => {
          const ns = s + 10;
          setBest((b) => {
            const nb = Math.max(b, ns);
            localStorage.setItem("fumik_best_snake", String(nb));
            return nb;
          });
          return ns;
        });
      } else {
        nextSnake.pop();
      }

      snakeRef.current = nextSnake;
      draw();
    }, speed);
    return () => window.clearInterval(id);
  }, [status, score, draw]);

  return (
    <div className="w-full max-w-[460px] mx-auto flex flex-col gap-4 items-center">
      <div className="w-full flex items-center justify-between gap-2.5">
        <div className="flex gap-2">
          <div className="fumik-panel rounded-xl px-4 py-2 min-w-[88px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7]">Score</div>
            <div className="font-mono text-lg font-bold text-white leading-tight">{score}</div>
          </div>
          <div className="fumik-panel rounded-xl px-4 py-2 min-w-[88px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b95a7] flex items-center gap-1">
              <Trophy className="w-3 h-3 text-[#ff5c28]" /> Best
            </div>
            <div className="font-mono text-lg font-bold text-[#ff5c28] leading-tight">{best}</div>
          </div>
        </div>
        <div className="flex gap-2">
          {status === "playing" && (
            <button onClick={() => setStatus("paused")} className="p-3 rounded-xl fumik-btn-ghost" title="Pause">
              <Pause className="w-4 h-4" />
            </button>
          )}
          <button onClick={restart} className="px-4 py-3 rounded-xl fumik-btn-ghost text-xs flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="relative w-full aspect-square fumik-panel rounded-3xl overflow-hidden no-select">
        <canvas ref={canvasRef} width={520} height={520} className="w-full h-full block" />

        {status !== "playing" && (
          <div className="absolute inset-0 bg-[#07090e]/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="font-display text-3xl font-bold text-white">
              {status === "ready" ? "Neon Snake" : status === "paused" ? "Paused" : "Game Over"}
            </div>
            {status === "over" && (
              <div className="font-mono text-sm text-[#8b95a7]">Final score: {score}</div>
            )}
            <button
              onClick={status === "paused" ? () => setStatus("playing") : restart}
              className="px-6 py-3 rounded-xl fumik-btn-primary text-sm flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {status === "paused" ? "Resume" : status === "over" ? "Play Again" : "Start"}
            </button>
          </div>
        )}
      </div>

      {/* Mobile D-Pad */}
      <div className="grid grid-cols-3 gap-2 sm:hidden">
        <div />
        <button onClick={() => setDirection(0, -1)} className="w-14 h-14 rounded-2xl fumik-btn-ghost flex items-center justify-center">
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button onClick={() => setDirection(-1, 0)} className="w-14 h-14 rounded-2xl fumik-btn-ghost flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button onClick={() => setDirection(0, 1)} className="w-14 h-14 rounded-2xl fumik-btn-ghost flex items-center justify-center">
          <ArrowDown className="w-5 h-5" />
        </button>
        <button onClick={() => setDirection(1, 0)} className="w-14 h-14 rounded-2xl fumik-btn-ghost flex items-center justify-center">
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
