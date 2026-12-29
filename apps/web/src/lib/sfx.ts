"use client";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (localStorage.getItem("fumik_muted") === "1") return null;
  if (!audioCtx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.08) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export const sfx = {
  tap: () => tone(520, 0.055, "triangle", 0.06),
  ready: () => {
    tone(660, 0.09, "sine", 0.07);
    setTimeout(() => tone(880, 0.12, "sine", 0.07), 70);
  },
  countdown: (go = false) => tone(go ? 980 : 480, go ? 0.22 : 0.1, "triangle", 0.09),
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, "triangle", 0.08), i * 85));
    try { navigator.vibrate?.([40, 30, 60]); } catch {}
  },
  lose: () => {
    tone(280, 0.18, "sawtooth", 0.045);
    setTimeout(() => tone(190, 0.28, "sawtooth", 0.045), 140);
  },
  haptic: (ms = 12) => {
    try { navigator.vibrate?.(ms); } catch {}
  },
};
