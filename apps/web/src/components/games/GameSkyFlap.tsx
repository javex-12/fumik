"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Trophy } from "lucide-react";

const W = 440;
const H = 560;
const BIRD_X = 110;
const BIRD_R = 14;
const PIPE_W = 58;
const GAP = 148;

interface Pipe {
  x: number;
  topH: number;
  passed: boolean;
}

export default function GameSkyFlap() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<"ready" | "playing" | "over">("ready");
  const birdYRef = useRef(H / 2);
  const velRef = useRef(0);
  const pipesRef = useRef<Pipe[]>([]);
  const scoreRef = useRef(0);
  const frameRef = useRef(0);

  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [status, setStatus] = useState<"ready" | "playing" | "over">("ready");

  useEffect(() => {
    const saved = Number(localStorage.getItem("fumik_best_skyflap") || 0);
    if (saved) setBest(saved);
  }, []);

  const reset = useCallback(() => {
    birdYRef.current = H / 2;
    velRef.current = 0;
    pipesRef.current = [];
    scoreRef.current = 0;
    frameRef.current = 0;
    setScore(0);
  }, []);

  const flap = useCallback(() => {
    if (stateRef.current === "ready") {
      reset();
      stateRef.current = "playing";
      setStatus("playing");
      velRef.current = -7.6;
    } else if (stateRef.current === "playing") {
      velRef.current = -7.6;
    } else {
      reset();
      stateRef.current = "playing";
      setStatus("playing");
      velRef.current = -7.6;
    }
  }, [reset]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flap]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          // Background
          ctx.fillStyle = "#0a0e16";
          ctx.fillRect(0, 0, W, H);

          // Subtle horizontal lines
          ctx.strokeStyle = "rgba(255,255,255,0.03)";
          for (let y = 80; y < H; y += 80) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
          }

          if (stateRef.current === "playing") {
            frameRef.current += 1;
            velRef.current += 0.39;
            birdYRef.current += velRef.current;

            if (frameRef.current % 92 === 0) {
              const topH = 70 + Math.random() * (H - GAP - 160);
              pipesRef.current.push({ x: W + 10, topH, passed: false });
            }

            for (const p of pipesRef.current) {
              p.x -= 2.8;
              if (!p.passed && p.x + PIPE_W < BIRD_X - BIRD_R) {
                p.passed = true;
                scoreRef.current += 1;
                setScore(scoreRef.current);
                setBest((b) => {
                  const nb = Math.max(b, scoreRef.current);
                  localStorage.setItem("fumik_best_skyflap", String(nb));
                  return nb;
                });
              }

              const hitX = BIRD_X + BIRD_R > p.x && BIRD_X - BIRD_R < p.x + PIPE_W;
              const hitY = birdYRef.current - BIRD_R < p.topH || birdYRef.current + BIRD_R > p.topH + GAP;
              if (hitX && hitY) {
                stateRef.current = "over";
                setStatus("over");
              }
            }

            pipesRef.current = pipesRef.current.filter((p) => p.x + PIPE_W > -20);

            if (birdYRef.current + BIRD_R > H - 14 || birdYRef.current - BIRD_R < 0) {
              stateRef.current = "over";
              setStatus("over");
            }
          } else if (stateRef.current === "ready") {
            frameRef.current += 1;
            birdYRef.current = H / 2 + Math.sin(frameRef.current / 18) * 10;
          }

          // Pipes
          for (const p of pipesRef.current) {
            ctx.fillStyle = "#172030";
            ctx.strokeStyle = "rgba(255,255,255,0.1)";
            ctx.lineWidth = 1.5;

            ctx.beginPath();
            ctx.roundRect(p.x, -4, PIPE_W, p.topH + 4, 8);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.roundRect(p.x, p.topH + GAP, PIPE_W, H - (p.topH + GAP) + 4, 8);
            ctx.fill();
            ctx.stroke();

            // Accent lips
            ctx.fillStyle = "rgba(255,92,40,0.65)";
            ctx.fillRect(p.x - 2, p.topH - 6, PIPE_W + 4, 6);
            ctx.fillRect(p.x - 2, p.topH + GAP, PIPE_W + 4, 6);
          }

          // Ground bar
          ctx.fillStyle = "#141a26";
          ctx.fillRect(0, H - 14, W, 14);

          // Bird
          ctx.save();
          ctx.translate(BIRD_X, birdYRef.current);
          ctx.rotate(Math.max(-0.5, Math.min(0.8, velRef.current * 0.06)));
          ctx.fillStyle = "#ff5c28";
          ctx.beginPath();
          ctx.arc(0, 0, BIRD_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#0b0d12";
          ctx.beginPath();
          ctx.arc(5, -4, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="w-full max-w-[440px] mx-auto flex flex-col gap-4 items-center">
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
        <button
          onClick={() => {
            reset();
            stateRef.current = "playing";
            setStatus("playing");
          }}
          className="px-4 py-3 rounded-xl fumik-btn-ghost text-xs flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      <div
        onPointerDown={flap}
        className="relative w-full aspect-[440/560] fumik-panel rounded-3xl overflow-hidden cursor-pointer touch-none no-select"
      >
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />

        {status !== "playing" && (
          <div className="absolute inset-0 bg-[#07090e]/70 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center pointer-events-none">
            <div className="font-display text-3xl font-bold text-white">
              {status === "ready" ? "Sky Flap" : "Game Over"}
            </div>
            <p className="text-xs text-[#8b95a7]">
              {status === "ready" ? "Tap anywhere or press Space to fly" : `Score: ${score} • Best: ${best}`}
            </p>
            <div className="mt-1 px-6 py-3 rounded-xl fumik-btn-primary text-sm inline-flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" />
              {status === "ready" ? "Tap to Fly" : "Play Again"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
