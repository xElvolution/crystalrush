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
  setMuted(m: boolean) { muted = m; setMusicMuted(m); },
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

/* Cozy looping town theme: a warm triangle melody over a soft bass and light arpeggio, synthesized live (no audio files). */
const N: Record<string, number> = { C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880 };
// 32 bars-worth of eighth notes in 4/4 at a gentle pace; "." is a rest, "_" holds
const MEL = "E5 _ G5 _ A5 _ G5 _ E5 _ D5 _ C5 _ _ .  D5 _ E5 _ G5 _ E5 _ D5 _ C5 _ A4 _ _ .  C5 _ D5 _ E5 _ G5 _ A5 _ G5 _ E5 _ _ .  D5 _ C5 _ A4 _ C5 _ G4 _ _ . _ .".trim().split(/\s+/);
const MEL2 = "C5 _ E5 _ G5 _ C5 _ B4 _ D5 _ G5 _ _ .  A4 _ C5 _ F5 _ A5 _ G5 _ F5 _ E5 _ _ .  D5 _ F5 _ A5 _ D5 _ C5 _ E5 _ G5 _ _ .  F5 _ E5 _ D5 _ B4 _ C5 _ _ . _ .".trim().split(/\s+/);
const BASS = ["C3", "G3", "A3", "E3", "F3", "C3", "G3", "G3", "C3", "G3", "F3", "C3", "D3", "G3", "C3", "G3"];
const CHORD: Record<string, string[]> = { C3: ["C4", "E4", "G4"], G3: ["B3", "D4", "G4"], A3: ["A3", "C4", "E4"], E3: ["E4", "G4", "B4"], F3: ["A3", "C4", "F4"], D3: ["D4", "F4", "A4"] };
let musicTimer: number | null = null;
let step = 0, nextT = 0;
let master: GainNode | null = null;
const STEP = 60 / 104 / 2;

function voice(c: AudioContext, f: number, t: number, d: number, type: Osc, v: number, lp = 2400) {
  const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(f, t);
  fl.type = "lowpass"; fl.frequency.value = lp;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(fl); fl.connect(g); g.connect(master!); o.start(t); o.stop(t + d + 0.05);
}
function scheduleStep(c: AudioContext, i: number, t: number) {
  const mel = i < MEL.length ? MEL : MEL2;
  const k = i % mel.length, m = mel[k];
  if (N[m]) { let len = 1; while (k + len < mel.length && mel[k + len] === "_") len++; voice(c, N[m], t, STEP * len * 0.95, "triangle", 0.075, 2600); }
  const bar = Math.floor(i / 8) % BASS.length, b = BASS[bar], inBar = i % 8;
  if (inBar === 0 || inBar === 4) voice(c, N[b], t, STEP * 3.4, "sine", 0.11, 700);
  if (inBar % 2 === 1) { const ch = CHORD[b]; voice(c, N[ch[(inBar >> 1) % 3]], t, STEP * 1.6, "triangle", 0.022, 1800); }
}
export function startMusic(_name: "town" = "town") {
  const c = ac(); if (!c) return;
  if (!master) { master = c.createGain(); master.gain.value = muted ? 0 : 1; master.connect(c.destination); }
  if (musicTimer !== null) return;
  step = 0; nextT = c.currentTime + 0.1;
  musicTimer = window.setInterval(() => {
    if (!c) return;
    while (nextT < c.currentTime + 0.3) { scheduleStep(c, step, nextT); step = (step + 1) % (MEL.length + MEL2.length); nextT += STEP; }
  }, 90);
}
export function setMusicMuted(m: boolean) { if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05); }
export function musicPlaying() { return musicTimer !== null; }
