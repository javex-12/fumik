"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Pause, Play, RotateCw, RotateCcw, Trophy } from "lucide-react";

const COLS = 10;
const ROWS = 20;
const CELL = 26;

const SHAPES: number[][][] = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
];

const COLORS = ["#ff5c28", "#18d88b", "#38bdf8", "#facc15", "#e879f9", "#fb7185", "#cbd5e1"];

function rotate(mat: number[][]): number[][] {
  return mat[0].map((_, c) => mat.map((row) => row[c]).reverse());
}

type Piece = { shape: number[][]; color: string; x: number; y: number };

function randomPiece(): Piece {
  const i = Math.floor(Math.random() * SHAPES.length);
  const shape = SHAPES[i];
  return { shape, color: COLORS[i], x: Math.floor((COLS - shape[0].length) / 2), y: 0 };
}

function emptyBoard(): (string | null)[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function collides(board: (string | null)[][], p: Piece, dx = 0, dy = 0, shape = p.shape) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = p.x + c + dx;
      const ny = p.y + r + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

export default function GameTetris() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardRef = useRef<(string | null)[][]>(emptyBoard());
  const curRef = useRef<Piece>(randomPiece());
  const nextRef = useRef<Piece>(randomPiece());
  const scoreRef = useRef(0);
  const linesRef = useRef(0);

  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [lines, setLines] = useState(0);
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");

  useEffect(() => {
    setBest(Number(localStorage.getItem("fumik_best_tetris") || 0));
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0a0e16";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, ROWS * CELL); ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(COLS * CELL, y * CELL); ctx.stroke();
    }

    // Placed blocks
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const col = boardRef.current[r][c];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(c * CELL + 1.5, r * CELL + 1.5, CELL - 3, CELL - 3, 5);
        ctx.fill();
      }
    }

    // Ghost drop
    const p = curRef.current;
    let gy = 0;
    while (!collides(boardRef.current, p, 0, gy + 1)) gy++;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    for (let r = 0; r < p.shape.length; r++) {
      for (let c = 0; c < p.shape[r].length; c++) {
        if (!p.shape[r][c]) continue;
        ctx.beginPath();
        ctx.roundRect((p.x + c) * CELL + 2, (p.y + r + gy) * CELL + 2, CELL - 4, CELL - 4, 5);
        ctx.fill();
      }
    }

    // Active piece
    ctx.fillStyle = p.color;
    for (let r = 0; r < p.shape.length; r++) {
      for (let c = 0; c < p.shape[r].length; c++) {
        if (!p.shape[r][c]) continue;
        ctx.beginPath();
        ctx.roundRect((p.x + c) * CELL + 1.5, (p.y + r) * CELL + 1.5, CELL - 3, CELL - 3, 5);
        ctx.fill();
      }
    }
  }, []);

  const lockAndSpawn = useCallback(() => {
    const b = boardRef.current;
    const p = curRef.current;
    for (let r = 0; r < p.shape.length; r++) {
      for (let c = 0; c < p.shape[r].length; c++) {
        if (!p.shape[r][c]) continue;
        if (p.y + r >= 0) b[p.y + r][p.x + c] = p.color;
      }
    }
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (b[r].every(Boolean)) {
        b.splice(r, 1);
        b.unshift(Array(COLS).fill(null));
        cleared++;
        r++;
      }
    }
    if (cleared) {
      const gain = [0, 100, 300, 500, 800][cleared] || cleared * 250;
      scoreRef.current += gain;
      linesRef.current += cleared;
      setScore(scoreRef.current);
      setLines(linesRef.current);
      setBest((prev) => {
        const nb = Math.max(prev, scoreRef.current);
        localStorage.setItem("fumik_best_tetris", String(nb));
        return nb;
      });
    }
    curRef.current = nextRef.current;
    nextRef.current = randomPiece();
    if (collides(b, curRef.current)) {
      setStatus("over");
    }
  }, []);

  const stepDown = useCallback(() => {
    if (!collides(boardRef.current, curRef.current, 0, 1)) {
      curRef.current.y += 1;
    } else {
      lockAndSpawn();
    }
    draw();
  }, [draw, lockAndSpawn]);

  const move = useCallback((dx: number) => {
    if (status !== "playing") return;
    if (!collides(boardRef.current, curRef.current, dx, 0)) {
      curRef.current.x += dx;
      draw();
    }
  }, [status, draw]);

  const rotatePiece = useCallback(() => {
    if (status !== "playing") return;
    const rot = rotate(curRef.current.shape);
    if (!collides(boardRef.current, curRef.current, 0, 0, rot)) {
      curRef.current.shape = rot;
      draw();
    }
  }, [status, draw]);

  const hardDrop = useCallback(() => {
    if (status !== "playing") return;
    while (!collides(boardRef.current, curRef.current, 0, 1)) {
      curRef.current.y += 1;
    }
    lockAndSpawn();
    draw();
  }, [status, draw, lockAndSpawn]);

  const restart = useCallback(() => {
    boardRef.current = emptyBoard();
    curRef.current = randomPiece();
    nextRef.current = randomPiece();
    scoreRef.current = 0;
    linesRef.current = 0;
    setScore(0);
    setLines(0);
    setStatus("playing");
    draw();
  }, [draw]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (status !== "playing") return;
    const speed = Math.max(110, 560 - Math.floor(lines / 5) * 45);
    const id = window.setInterval(stepDown, speed);
    return () => window.clearInterval(id);
  }, [status, lines, stepDown]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (status !== "playing") return;
      if (e.key === "ArrowLeft" || e.key === "a") { e.preventDefault(); move(-1); }
      else if (e.key === "ArrowRight" || e.key === "d") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowDown" || e.key === "s") { e.preventDefault(); stepDown(); }
      else if (e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); rotatePiece(); }
      else if (e.key === " ") { e.preventDefault(); hardDrop(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, move, stepDown, rotatePiece, hardDrop]);

  return (
    <div className="w-full max-w-[440px] mx-auto flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <div className="fumik-panel rounded-xl px-3.5 py-2">
            <div className="text-[10px] font-bold uppercase text-[#8b95a7]">Score</div>
            <div className="font-mono text-base font-bold text-white leading-tight">{score}</div>
          </div>
          <div className="fumik-panel rounded-xl px-3.5 py-2">
            <div className="text-[10px] font-bold uppercase text-[#8b95a7]">Lines</div>
            <div className="font-mono text-base font-bold text-[#18d88b] leading-tight">{lines}</div>
          </div>
          <div className="fumik-panel rounded-xl px-3.5 py-2">
            <div className="text-[10px] font-bold uppercase text-[#8b95a7] flex items-center gap-1">
              <Trophy className="w-3 h-3 text-[#ff5c28]" /> Best
            </div>
            <div className="font-mono text-base font-bold text-[#ff5c28] leading-tight">{best}</div>
          </div>
        </div>
        <div className="flex gap-1.5">
          {status === "playing" && (
            <button onClick={() => setStatus("paused")} className="p-2.5 rounded-xl fumik-btn-ghost">
              <Pause className="w-4 h-4" />
            </button>
          )}
          <button onClick={restart} className="p-2.5 rounded-xl fumik-btn-ghost">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative fumik-panel rounded-3xl overflow-hidden no-select">
        <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} className="block max-h-[62vh] w-auto" />

        {status !== "playing" && (
          <div className="absolute inset-0 bg-[#07090e]/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="font-display text-3xl font-bold text-white">
              {status === "ready" ? "Block Stack" : status === "paused" ? "Paused" : "Game Over"}
            </div>
            {status === "over" && <div className="font-mono text-sm text-[#8b95a7]">Score: {score}</div>}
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

      <div className="grid grid-cols-4 gap-2 w-full max-w-[300px]">
        <button onClick={() => move(-1)} className="h-12 rounded-xl fumik-btn-ghost flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
        <button onClick={rotatePiece} className="h-12 rounded-xl fumik-btn-ghost flex items-center justify-center"><RotateCw className="w-5 h-5" /></button>
        <button onClick={hardDrop} className="h-12 rounded-xl fumik-btn-ghost flex items-center justify-center"><ArrowDown className="w-5 h-5" /></button>
        <button onClick={() => move(1)} className="h-12 rounded-xl fumik-btn-ghost flex items-center justify-center"><ArrowRight className="w-5 h-5" /></button>
      </div>
    </div>
  );
}
