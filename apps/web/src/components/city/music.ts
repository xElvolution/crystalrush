/* Zone music for Crystal Hollow: small 16-bit style loops synthesized live with Web Audio (no audio files),
   one per zone, with a smooth crossfade when the player changes zone. */

export type MusicZone = "town" | "farm" | "lake" | "mine" | "interior";
type Osc = OscillatorType;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let timer: number | null = null;
let current: MusicZone | null = null;

const NOTE = (n: string) => {
  const m = /^([A-G])(#?)(\d)$/.exec(n); if (!m) return 0;
  const idx = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as "C"] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (idx - 9) / 12 + (Number(m[3]) - 4));
};

interface Song { bpm: number; lead: Osc; leadVol: number; lp: number; mel: string; bass: string[]; chords: Record<string, string[]>; arp: number; perc: boolean }
// "." rest, "_" hold. Each token is an eighth note.
const SONGS: Record<MusicZone, Song> = {
  town: { bpm: 104, lead: "triangle", leadVol: 0.07, lp: 2600, perc: false, arp: 0.022,
    mel: "E5 _ G5 _ A5 _ G5 _ E5 _ D5 _ C5 _ _ . D5 _ E5 _ G5 _ E5 _ D5 _ C5 _ A4 _ _ . C5 _ D5 _ E5 _ G5 _ A5 _ G5 _ E5 _ _ . D5 _ C5 _ A4 _ C5 _ G4 _ _ . _ .",
    bass: ["C3", "G3", "A3", "E3", "F3", "C3", "G3", "G3"], chords: { C3: ["C4", "E4", "G4"], G3: ["B3", "D4", "G4"], A3: ["A3", "C4", "E4"], E3: ["E4", "G4", "B4"], F3: ["A3", "C4", "F4"] } },
  farm: { bpm: 118, lead: "square", leadVol: 0.035, lp: 2200, perc: true, arp: 0.02,
    mel: "G4 _ B4 _ D5 _ B4 _ C5 _ E5 _ D5 _ B4 _ A4 _ G4 _ A4 _ B4 _ D5 _ _ . G5 _ E5 _ D5 _ B4 _ C5 _ A4 _ G4 _ _ . _ .",
    bass: ["G3", "C3", "G3", "D3", "G3", "C3", "D3", "G3"], chords: { G3: ["G3", "B3", "D4"], C3: ["C4", "E4", "G4"], D3: ["D4", "F#4", "A4"] } },
  lake: { bpm: 84, lead: "sine", leadVol: 0.08, lp: 1800, perc: false, arp: 0.03,
    mel: "A4 _ _ C5 E5 _ _ . D5 _ C5 _ B4 _ _ . A4 _ _ E5 G5 _ _ . F5 _ E5 _ C5 _ _ . _ .",
    bass: ["A3", "F3", "C3", "G3"], chords: { A3: ["A3", "C4", "E4"], F3: ["F3", "A3", "C4"], C3: ["C4", "E4", "G4"], G3: ["G3", "B3", "D4"] } },
  mine: { bpm: 96, lead: "square", leadVol: 0.03, lp: 1400, perc: true, arp: 0.018,
    mel: "D4 _ F4 _ A4 _ G4 F4 E4 _ _ . D4 _ C4 _ D4 _ F4 _ A4 _ C5 _ A4 _ _ . _ .",
    bass: ["D3", "D3", "C3", "A3", "D3", "D3", "C3", "D3"], chords: { D3: ["D4", "F4", "A4"], C3: ["C4", "E4", "G4"], A3: ["A3", "C4", "E4"] } },
  interior: { bpm: 90, lead: "triangle", leadVol: 0.06, lp: 2000, perc: false, arp: 0.024,
    mel: "C5 _ E5 _ G5 _ E5 _ F5 _ A5 _ G5 _ _ . E5 _ D5 _ C5 _ D5 _ E5 _ C5 _ _ . _ .",
    bass: ["C3", "F3", "G3", "C3"], chords: { C3: ["C4", "E4", "G4"], F3: ["F3", "A3", "C4"], G3: ["G3", "B3", "D4"] } },
};

interface Track { zone: MusicZone; gain: GainNode; step: number; nextT: number; until: number; mel: string[] }
let tracks: Track[] = [];

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) { const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
function voice(c: AudioContext, out: GainNode, f: number, t: number, d: number, type: Osc, v: number, lp: number) {
  if (!f) return;
  const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(f, t); fl.type = "lowpass"; fl.frequency.value = lp;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
}
function hat(c: AudioContext, out: GainNode, t: number, v: number) {
  const len = Math.floor(c.sampleRate * 0.04), b = c.createBuffer(1, len, c.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  f.type = "highpass"; f.frequency.value = 6000; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(out); s.start(t);
}
function schedule(c: AudioContext, tr: Track) {
  const song = SONGS[tr.zone], st = 60 / song.bpm / 2, mel = tr.mel;
  while (tr.nextT < c.currentTime + 0.3) {
    const i = tr.step, k = i % mel.length, m = mel[k];
    if (m !== "." && m !== "_") { let len = 1; while (k + len < mel.length && mel[k + len] === "_") len++; voice(c, tr.gain, NOTE(m), tr.nextT, st * len * 0.95, song.lead, song.leadVol, song.lp); }
    const bar = Math.floor(i / 8) % song.bass.length, b = song.bass[bar], inBar = i % 8;
    if (inBar === 0 || inBar === 4) voice(c, tr.gain, NOTE(b), tr.nextT, st * 3.4, "sine", 0.1, 700);
    if (inBar % 2 === 1) { const ch = song.chords[b] ?? []; if (ch.length) voice(c, tr.gain, NOTE(ch[(inBar >> 1) % ch.length]), tr.nextT, st * 1.6, "triangle", song.arp, 1800); }
    if (song.perc && inBar % 2 === 0) hat(c, tr.gain, tr.nextT, 0.012);
    tr.step = i + 1; tr.nextT += st;
  }
}

/** Switch zone music with a 1.2 s crossfade. Safe to call repeatedly with the same zone. */
export function setZoneMusic(zone: MusicZone) {
  const c = ac(); if (!c) return;
  if (!master) { master = c.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(c.destination); }
  if (current === zone && tracks.some((t) => t.zone === zone && t.until === Infinity)) return;
  current = zone;
  const now = c.currentTime;
  for (const t of tracks) if (t.until === Infinity) { t.gain.gain.cancelScheduledValues(now); t.gain.gain.setValueAtTime(t.gain.gain.value, now); t.gain.gain.linearRampToValueAtTime(0.0001, now + 1.2); t.until = now + 1.3; }
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(1, now + 1.2); g.connect(master);
  tracks.push({ zone, gain: g, step: 0, nextT: now + 0.1, until: Infinity, mel: SONGS[zone].mel.trim().split(/\s+/) });
  if (timer === null) timer = window.setInterval(() => {
    const cc = ctx; if (!cc) return;
    tracks = tracks.filter((t) => { if (t.until < cc.currentTime) { t.gain.disconnect(); return false; } return true; });
    for (const t of tracks) if (t.until === Infinity || cc.currentTime < t.until - 0.3) schedule(cc, t);
  }, 90);
}
export function startMusic(zone: MusicZone = "town") { setZoneMusic(zone); }
export function setMusicMuted(m: boolean) { muted = m; if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.08); }
export function musicPlaying() { return timer !== null; }
export function musicZoneFor(sceneId: string, indoor: boolean | undefined): MusicZone {
  if (sceneId === "farm") return "farm";
  if (sceneId === "dock") return "lake";
  if (sceneId === "mine" || sceneId === "minegate") return "mine";
  if (indoor) return "interior";
  return "town";
}
