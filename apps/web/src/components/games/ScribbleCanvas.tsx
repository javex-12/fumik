"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, RotateCcw, Send, Trash2, Undo2 } from "lucide-react";
import type { Player } from "@fumik/shared/types";

const COLORS = ["#ffffff", "#090b10", "#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
const SIZES = [3, 6, 12, 22];

interface ScribbleProps {
  state: any;
  players: Player[];
  myUserId: string;
  isHost: boolean;
  lastEvent: { event: string; payload: any; seq: number } | null;
  onInput: (data: any) => void;
  onRematch: () => void;
}

export default function ScribbleCanvas({
  state,
  players,
  myUserId,
  isHost,
  lastEvent,
  onInput,
  onRematch,
}: ScribbleProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const strokeIdRef = useRef("s0");

  const [color, setColor] = useState("#090b10");
  const [size, setSize] = useState(6);
  const [guess, setGuess] = useState("");
  const [secsLeft, setSecsLeft] = useState(75);

  const isDrawer = state?.drawerUserId === myUserId;
  const drawerName = players.find((p) => p.userId === state?.drawerUserId)?.name || "Drawer";

  const drawSegment = (seg: { x0: number; y0: number; x1: number; y1: number; color: string; size: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = seg.color;
    ctx.lineWidth = seg.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(seg.x0 * canvas.width, seg.y0 * canvas.height);
    ctx.lineTo(seg.x1 * canvas.width, seg.y1 * canvas.height);
    ctx.stroke();
  };

  const redrawAll = (strokes: any[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const s of strokes || []) drawSegment(s);
  };

  useEffect(() => {
    redrawAll(state?.strokes || []);
  }, [state?.round, state?.strokes?.length === 0, state?.status]);

  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.event === "scribble:stroke") {
      drawSegment(lastEvent.payload);
    } else if (lastEvent.event === "scribble:clear") {
      redrawAll([]);
    }
  }, [lastEvent]);

  useEffect(() => {
    if (!state?.roundEndsAt || state?.status !== "drawing") return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((state.roundEndsAt - Date.now()) / 1000));
      setSecsLeft(rem);
      if (rem === 0 && isHost) {
        onInput({ action: "timeout" });
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [state?.roundEndsAt, state?.status, isHost, onInput]);

  const getNormPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawer || state?.status !== "drawing") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    strokeIdRef.current = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    lastPtRef.current = getNormPos(e);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current || !isDrawer) return;
    const pt = getNormPos(e);
    const seg = {
      x0: lastPtRef.current.x,
      y0: lastPtRef.current.y,
      x1: pt.x,
      y1: pt.y,
      color,
      size,
      strokeId: strokeIdRef.current,
    };
    drawSegment(seg);
    onInput({ action: "stroke", ...seg });
    lastPtRef.current = pt;
  };

  const onPointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const submitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guess.trim()) return;
    onInput({ action: "guess", text: guess.trim() });
    setGuess("");
  };

  if (!state) return null;

  return (
    <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">
      <div className="space-y-3">
        <div className="surface-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 text-xs font-bold">
              R{state.round}/{state.maxRounds}
            </span>
            <div className="truncate">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                {isDrawer ? "Draw this word" : `${drawerName} is drawing`}
              </div>
              <div className="font-mono text-sm sm:text-base font-bold text-white tracking-widest">
                {isDrawer || state.status !== "drawing" ? state.word?.toUpperCase() : state.hint}
              </div>
            </div>
          </div>
          <span
            className={`font-mono text-sm font-bold px-3 py-1 rounded-xl ${
              secsLeft <= 12 ? "bg-rose-500/20 text-rose-300" : "bg-white/10 text-white"
            }`}
          >
            {secsLeft}s
          </span>
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#f8fafc] shadow-2xl">
          <canvas
            ref={canvasRef}
            width={900}
            height={560}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={`w-full aspect-[900/560] touch-none block ${
              isDrawer && state.status === "drawing" ? "cursor-crosshair" : "cursor-default"
            }`}
          />

          {state.status !== "drawing" && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center gap-4">
              <div className="text-xs font-bold uppercase tracking-widest text-purple-300">
                {state.status === "gameover" ? "Final Results" : "Round Over"}
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white">
                The word was <span className="text-emerald-400">{state.word?.toUpperCase()}</span>
              </div>
              {isHost &&
                (state.status === "gameover" ? (
                  <button
                    onClick={onRematch}
                    className="px-5 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-bold text-xs flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Play Again
                  </button>
                ) : (
                  <button
                    onClick={() => onInput({ action: "start_next_round" })}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                  >
                    Next Round
                  </button>
                ))}
            </div>
          )}
        </div>

        {isDrawer && state.status === "drawing" && (
          <div className="surface-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-full border-2 transition ${
                    color === c ? "border-white scale-110" : "border-white/15"
                  }`}
                  aria-label={`Color ${c}`}
                />
              ))}
              <button
                onClick={() => setColor("#f8fafc")}
                className={`p-1.5 rounded-lg border ${
                  color === "#f8fafc"
                    ? "bg-white text-slate-950 border-white"
                    : "bg-white/5 text-slate-300 border-white/10"
                }`}
                title="Eraser"
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              {SIZES.map((s) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
                    size === s ? "bg-purple-500 text-white" : "bg-white/5 text-slate-300"
                  }`}
                >
                  <span
                    className="rounded-full bg-current"
                    style={{ width: Math.min(14, s / 1.4 + 3), height: Math.min(14, s / 1.4 + 3) }}
                  />
                </button>
              ))}
              <button
                onClick={() => onInput({ action: "undo" })}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                title="Undo"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onInput({ action: "clear" })}
                className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300"
                title="Clear"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="surface-card rounded-2xl p-4 flex flex-col gap-3 h-[420px] lg:h-[520px]">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Live Guesses</div>
        <div className="flex-1 overflow-y-auto scrollbar-thin space-y-1.5">
          {(state.guesses || []).map((g: any, i: number) => (
            <div
              key={i}
              className={`px-3 py-1.5 rounded-xl text-xs ${
                g.correct ? "bg-emerald-500/15 text-emerald-300 font-semibold" : "bg-white/[0.03] text-slate-300"
              }`}
            >
              <span className="font-bold text-white">{g.name}: </span>
              {g.text}
            </div>
          ))}
        </div>

        {!isDrawer && state.status === "drawing" && (
          <form onSubmit={submitGuess} className="flex gap-2">
            <input
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder="Type your guess..."
              className="flex-1 bg-[#090b10] border border-white/10 focus:border-purple-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
            <button
              type="submit"
              className="p-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white transition"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
