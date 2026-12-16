/* Small chiptune effects for the city, layered on the shared RetroAudio voice in lib/sound. */
import { retroAudio } from "@/lib/sound";

type Osc = OscillatorType;
let ctx: AudioContext | null = null;
let muted = false;
function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) { const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
function tone(f: number, d: number, type: Osc = "square", v = 0.05, delay = 0, slide?: number) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
}
function noise(d: number, v = 0.05, hp = 800) {
  if (muted) return; const c = ac(); if (!c) return;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * d), c.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  f.type = "highpass"; f.frequency.value = hp; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(c.destination); s.start();
}
export const sfx = {
  setMuted(m: boolean) { muted = m; },
  get muted() { return muted; },
  blip() { tone(660 + Math.random() * 60, 0.03, "square", 0.018); },
  tick() { tone(990, 0.04, "square", 0.04); },
  door() { tone(220, 0.12, "triangle", 0.07, 0, 160); noise(0.12, 0.03, 1200); },
  step() { noise(0.03, 0.012, 2200); },
  swing() { noise(0.08, 0.03, 3000); },
  hit() { if (!muted) retroAudio.playPickaxeClink(); noise(0.06, 0.04, 1500); },
  crack() { if (!muted) retroAudio.playCrystalShatter(); },
  splash() { if (!muted) retroAudio.playWaterSplash(); },
  cast() { tone(500, 0.18, "triangle", 0.05, 0, 900); noise(0.15, 0.02, 2500); },
  bite() { tone(880, 0.06, "square", 0.06); tone(1175, 0.08, "square", 0.06, 0.07); },
  reel() { tone(300 + Math.random() * 40, 0.03, "sawtooth", 0.015); },
  catch() { tone(784, 0.08, "square", 0.06); tone(988, 0.08, "square", 0.06, 0.08); tone(1318, 0.16, "triangle", 0.07, 0.16); },
  lose() { tone(330, 0.16, "triangle", 0.06, 0, 200); },
  harvest() { if (!muted) retroAudio.playCropHarvest(); },
  dig() { noise(0.1, 0.05, 400); tone(140, 0.08, "triangle", 0.05); },
  coin() { if (!muted) retroAudio.playCoinChime(); },
  error() { if (!muted) retroAudio.playErrorBuzz(); },
  fanfare() { if (!muted) retroAudio.playFiberSettleFanfare(); },
  travel() { tone(392, 0.1, "square", 0.05); tone(523, 0.1, "square", 0.05, 0.1); tone(659, 0.18, "triangle", 0.06, 0.2); },
};
