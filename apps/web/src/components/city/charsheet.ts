/* Paper-doll compositor for the approved hero64 layers. Layers are 5-level greyscale for skin and hair,
   recoloured here so any skin tone and hair colour can walk in the city. */

export type Action = "walk" | "mine" | "fish" | "farm";
export type BodyType = "m" | "f";
export type HairStyle = "messy" | "shaggy" | "braid";
export type Outfit = "miner" | "miner_b" | "miner_c" | "fisher" | "fisher_b" | "fisher_c" | "farmer" | "farmer_b" | "farmer_c" | "mayor" | "councillor" | "cashier" | "smith" | "clerk" | "usher";
export type Hat = "hardhat" | "beanie" | "straw" | "tophat" | null;

export interface Look { bt: BodyType; skin: number; hair: HairStyle; hairColor: string; outfit: Outfit; hat: Hat }

const LEVELS = [240, 190, 140, 90, 40];
const ramp = (s: string) => s.split(" ").map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);

export const SKINS: Record<number, { name: string; ramp: string }> = {
  1: { name: "Fair", ramp: "ffeadb f9d2b8 e6ad8f c58468 6e3a2e" },
  2: { name: "Light", ramp: "fde0c0 f2c09a d99c74 b4744f 5e3222" },
  3: { name: "Tan", ramp: "f0c49a dfa575 c2825a 9a5e3e 50291a" },
  4: { name: "Brown", ramp: "d6a070 b97d50 99603a 74432a 3c1e12" },
  5: { name: "Deep", ramp: "a8704a 8a5534 6c3e24 4e2a18 26120a" },
  6: { name: "Ebony", ramp: "7e5034 643c22 4c2b17 341b0e 180a05" },
};
export const HAIRS: Record<string, { name: string; ramp: string }> = {
  black: { name: "Black", ramp: "5e5a7c 3c3a56 2a283f 1c1a2c 0c0a16" },
  brown: { name: "Brown", ramp: "b47e52 8a5634 683e24 4a2a18 24120a" },
  auburn: { name: "Auburn", ramp: "ee8c5c ca5c33 9e3f22 712a16 361206" },
  blonde: { name: "Blonde", ramp: "fff0a8 f0cc68 cc9e40 98702a 4a3210" },
  teal: { name: "Teal", ramp: "9cf2e2 4ec8bc 2c9a98 1c6a70 0a3236" },
  rose: { name: "Rose", ramp: "ffc8e8 e892c8 c064a4 8a4078 421a3a" },
  silver: { name: "Silver", ramp: "ffffff e0e3ec b5b9cc 8b8fa6 42465c" },
};
export const HAIR_STYLES: { id: HairStyle; name: string }[] = [
  { id: "messy", name: "Tousled" }, { id: "shaggy", name: "Shaggy" }, { id: "braid", name: "Braid" },
];

export interface Starter { id: 1 | 2 | 3; name: string; role: string; tool: string; toolIcon: string; perk: string; perkDetail: string; look: Look; action: Action }
export const STARTERS: Starter[] = [
  { id: 1, name: "Miner", role: "Miner guy", tool: "Iron Pickaxe", toolIcon: "pickaxe", perk: "Deep Vein", perkDetail: "Ore nodes break 25% faster and crystal shards drop more often.", action: "mine",
    look: { bt: "m", skin: 3, hair: "messy", hairColor: "brown", outfit: "miner", hat: "hardhat" } },
  { id: 2, name: "Fisher", role: "Fisher guy", tool: "Willow Rod", toolIcon: "fishing_rod", perk: "Calm Waters", perkDetail: "The catch zone on the reel is wider and rare fish bite sooner.", action: "fish",
    look: { bt: "m", skin: 2, hair: "shaggy", hairColor: "black", outfit: "fisher", hat: "beanie" } },
  { id: 3, name: "Farmer", role: "Farmer girl", tool: "Garden Hoe", toolIcon: "garden_hoe", perk: "Green Thumb", perkDetail: "Crops ripen 30% faster and every harvest yields one extra bundle.", action: "farm",
    look: { bt: "f", skin: 2, hair: "braid", hairColor: "auburn", outfit: "farmer", hat: "straw" } },
];

const imgCache = new Map<string, Promise<HTMLImageElement>>();
function img(name: string) {
  let p = imgCache.get(name);
  if (!p) {
    p = new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(name)); im.src = "/city/chars/layers/" + name + ".png"; });
    imgCache.set(name, p);
  }
  return p;
}

function recolor(im: HTMLImageElement, r: string) {
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d")!; x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), px = d.data, rp = ramp(r);
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    let k = 0, best = 999;
    for (let j = 0; j < 5; j++) { const dd = Math.abs(px[i] - LEVELS[j]); if (dd < best) { best = dd; k = j; } }
    px[i] = rp[k][0]; px[i + 1] = rp[k][1]; px[i + 2] = rp[k][2];
  }
  x.putImageData(d, 0, 0);
  return c;
}

type RGBA = [number, number, number, number];
const INK: RGBA = [32, 24, 46, 255];
const HS = 1.42, BS = 0.74;
const hws = (hs: number) => 1 + (hs - 1) * 0.7;

function nnScale(src: Uint8ClampedArray, sx: number, sy: number) {
  const nw = Math.max(1, Math.round(64 * sx)), nh = Math.max(1, Math.round(64 * sy));
  const out = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    const yy = Math.min(63, Math.floor((y + 0.5) / sy));
    for (let x = 0; x < nw; x++) {
      const xx = Math.min(63, Math.floor((x + 0.5) / sx));
      const i = (yy * 64 + xx) * 4, j = (y * nw + x) * 4;
      out[j] = src[i]; out[j + 1] = src[i + 1]; out[j + 2] = src[i + 2]; out[j + 3] = src[i + 3];
    }
  }
  return { d: out, w: nw, h: nh };
}
function place(dst: Uint8ClampedArray, src: { d: Uint8ClampedArray; w: number; h: number }, ox: number, oy: number) {
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const j = (y * src.w + x) * 4; if (!src.d[j + 3]) continue;
    const X = ox + x, Y = oy + y; if (X < 0 || Y < 0 || X >= 64 || Y >= 64) continue;
    const i = (Y * 64 + X) * 4; dst[i] = src.d[j]; dst[i + 1] = src.d[j + 1]; dst[i + 2] = src.d[j + 2]; dst[i + 3] = src.d[j + 3];
  }
}
function bbox(d: Uint8ClampedArray) {
  let x0 = 64, y0 = 64, x1 = -1, y1 = -1;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (d[(y * 64 + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}
function px(cv: Uint8ClampedArray, x: number, y: number, c: number[]) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= 64 || y >= 64) return; const i = (y * 64 + x) * 4; cv[i] = c[0]; cv[i + 1] = c[1]; cv[i + 2] = c[2]; cv[i + 3] = 255; }

/** Bold hair silhouettes on the enlarged head, so every style and colour reads clearly in all four directions. */
function extraHair(cv: Uint8ClampedArray, style: HairStyle, col: number, rp: number[][], x0: number, x1: number, top: number) {
  const [hi, ba, sh, dk, dd] = rp;
  const W = x1 - x0, cx = Math.floor((x0 + x1) / 2);
  const rect = (xa: number, ya: number, xb: number, yb: number, c: number[]) => { for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) px(cv, x, y, c); };
  if (style === "messy") {
    const spikes: [number, number][] = [[0.08, 3], [0.3, 5], [0.52, 6], [0.74, 4], [0.92, 3]];
    for (const [fx, hgt] of spikes) {
      const sx = Math.floor(x0 + fx * W); const lean = fx < 0.5 ? -1 : 1;
      for (let k = 0; k < hgt; k++) { const y = top + 1 - k; const x = sx + (k >= hgt - 2 ? lean : 0); px(cv, x, y, k < hgt - 1 ? ba : hi); px(cv, x + 1, y, k > 0 ? sh : ba); }
      px(cv, sx, top + 1 - hgt + 1, hi);
    }
  } else if (style === "shaggy") {
    for (let x = x0 - 1; x < x1 + 1; x++) {
      const d = Math.abs(x - cx) / (W / 2 + 1); const hgt = Math.round(4 * (1 - d * d)) + 1;
      for (let k = 0; k < hgt; k++) px(cv, x, top - k, k === hgt - 1 ? hi : k > 0 ? ba : sh);
    }
    for (const side of [x0 - 2, x0 - 1, x1, x1 + 1]) for (let y = top + 2; y < top + 13; y++) px(cv, side, y, side === x0 - 1 || side === x1 ? ba : sh);
  } else {
    const side = col !== 1 ? -1 : 1;
    const bx = col === 2 ? cx + 4 : side < 0 ? x0 - 2 : x1 + 1;
    for (let x = x0; x < x1; x++) { const d = Math.abs(x - cx) / (W / 2 + 1); const hgt = Math.round(3 * (1 - d * d)) + 1; for (let k = 0; k < hgt; k++) px(cv, x, top - k, k === hgt - 1 ? hi : ba); }
    rect(bx - 1, top + 3, bx + 3, top + 7, ba); rect(bx, top + 3, bx + 2, top + 5, hi);
    for (let k = 0; k < 9; k++) { const y = top + 7 + k; const off = Math.floor(k / 2) % 2 === 0 ? 0 : side < 0 ? 1 : -1; px(cv, bx + off, y, ba); px(cv, bx + 1 + off, y, sh); px(cv, bx - 1 + off, y, k % 2 ? sh : ba); }
    px(cv, bx, top + 16, dd); px(cv, bx + 1, top + 16, dk);
  }
}
function outlineFrame(cv: Uint8ClampedArray) {
  const al = (x: number, y: number) => x >= 0 && y >= 0 && x < 64 && y < 64 && cv[(y * 64 + x) * 4 + 3] > 0;
  const add: number[] = [];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    if (al(x, y)) continue;
    let nb = false;
    for (let dy = -1; dy <= 1 && !nb; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && al(x + dx, y + dy)) { nb = true; break; }
    if (nb) add.push(y * 64 + x);
  }
  for (const i of add) { cv[i * 4] = INK[0]; cv[i * 4 + 1] = INK[1]; cv[i * 4 + 2] = INK[2]; cv[i * 4 + 3] = 255; }
}

/** Restyle one composed 64x64 frame into the chunky, big-headed look: head enlarged, body shortened, bold hair on top. */
function chibiFrame(parts: { d: Uint8ClampedArray; kind: string | null }[], style: HairStyle, col: number, hairRamp: number[][]) {
  const body = parts.find((p) => p.kind === "skin")!.d;
  const bb = bbox(body); if (!bb) return new Uint8ClampedArray(64 * 64 * 4);
  const feet = bb.y1, neck = bb.y0 + 17, cx = 32;
  const canvas = new Uint8ClampedArray(64 * 64 * 4);
  const bodyTopNew = feet - Math.round((feet - neck) * BS);
  const split = (d: Uint8ClampedArray, head: boolean) => {
    const o = new Uint8ClampedArray(64 * 64 * 4);
    for (let y = 0; y < 64; y++) { const keep = head ? y < neck : y >= neck; if (keep) o.set(d.subarray(y * 256, y * 256 + 256), y * 256); }
    return o;
  };
  const cropRows = (d: Uint8ClampedArray, y0: number, y1: number) => {
    const h = Math.max(1, y1 - y0); const o = new Uint8ClampedArray(64 * h * 4);
    for (let y = 0; y < h; y++) { const sy = y0 + y; if (sy >= 0 && sy < 64) o.set(d.subarray(sy * 256, sy * 256 + 256), y * 256); }
    return { d: o, w: 64, h };
  };
  const scaleRows = (seg: { d: Uint8ClampedArray; w: number; h: number }, sx: number, sy: number) => {
    const nw = Math.max(1, Math.round(seg.w * sx)), nh = Math.max(1, Math.round(seg.h * sy));
    const out = new Uint8ClampedArray(nw * nh * 4);
    for (let y = 0; y < nh; y++) { const yy = Math.min(seg.h - 1, Math.floor((y + 0.5) / sy)); for (let x = 0; x < nw; x++) { const xx = Math.min(seg.w - 1, Math.floor((x + 0.5) / sx)); const i = (yy * seg.w + xx) * 4, j = (y * nw + x) * 4; out[j] = seg.d[i]; out[j + 1] = seg.d[i + 1]; out[j + 2] = seg.d[i + 2]; out[j + 3] = seg.d[i + 3]; } }
    return { d: out, w: nw, h: nh };
  };
  for (const p of parts) {
    const bot = split(p.d, false);
    if (!bbox(bot)) continue;
    const sc = scaleRows(cropRows(bot, neck, feet), 1, BS);
    place(canvas, sc, 0, feet - sc.h);
  }
  let hairBox: { x0: number; y0: number; x1: number; y1: number } | null = null;
  for (const p of parts) {
    const top = split(p.d, true);
    if (!bbox(top)) continue;
    if (p.kind === "hair") hairBox = bbox(top);
    const seg = cropRows(top, 0, neck + 1);
    const sc = scaleRows(seg, hws(HS), HS);
    place(canvas, sc, Math.round(cx - cx * hws(HS)), Math.round(bodyTopNew + 2 - (neck + 1) * HS));
  }
  if (hairBox) {
    const sx = hws(HS), hx = Math.round(cx - cx * sx);
    extraHair(canvas, style, col, hairRamp, hx + Math.round(hairBox.x0 * sx), hx + Math.round(hairBox.x1 * sx), Math.round(bodyTopNew + 2 - (neck + 1) * HS) + Math.round(hairBox.y0 * HS));
  }
  outlineFrame(canvas);
  return canvas;
}
void nnScale;

const PLAYER_GEAR_OFF = (l: Look) => l.hat !== "tophat";

const sheetCache = new Map<string, Promise<HTMLCanvasElement>>();
export function lookKey(l: Look, a: Action) { return [l.bt, l.skin, l.hair, l.hairColor, l.outfit, l.hat ?? "-", a].join("."); }

/** Painted v8 walk sheets for the three starter jobs (256x256, 4x4 grid of 64px cells, same layout as composeSheet). */
const V8_ROLES = ["miner", "fisher", "farmer"] as const;
type V8Role = (typeof V8_ROLES)[number];
/** Outfit colour variants recolour only the signature garment (miner copper-rust vest, fisher harbour-blue vest, farmer denim-blue overalls),
 *  bounded to each garment's HSL range and cell y-band so skin, hair, hats, and boots stay untouched. */
const V8_GARMENT: Record<V8Role, { lo: number; hi: number; minS: number; minL: number; maxL: number; minY: number; maxY: number }> = {
  miner: { lo: 4, hi: 20, minS: 0.42, minL: 0.25, maxL: 0.52, minY: 34, maxY: 45 },
  fisher: { lo: 200, hi: 250, minS: 0.18, minL: 0.16, maxL: 0.65, minY: 32, maxY: 50 },
  farmer: { lo: 195, hi: 250, minS: 0.18, minL: 0.18, maxL: 0.65, minY: 33, maxY: 56 },
};
const V8_SHIFT: Record<V8Role, Record<string, number>> = {
  miner: { b: 168, c: 245 },
  fisher: { b: 290, c: 175 },
  farmer: { b: 268, c: 125 },
};
function v8RoleOf(outfit: Outfit): { role: V8Role; variant: string } | null {
  const [base, variant] = outfit.split("_");
  return (V8_ROLES as readonly string[]).includes(base) ? { role: base as V8Role, variant: variant ?? "" } : null;
}
const V8_SHEETS = new WeakSet<object>();
/** True for the painted v8 starter sheets (drawn 1:1 by the engine). */
export function isV8Sheet(s: unknown) { return typeof s === "object" && s !== null && V8_SHEETS.has(s); }
function v8Sheet(role: V8Role, variant: string): Promise<HTMLCanvasElement> {
  return img("../v8/" + role + "_walk").then((im) => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256; V8_SHEETS.add(c);
    const x = c.getContext("2d")!; x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, 256, 256);
    const shift = V8_SHIFT[role]?.[variant];
    if (!shift) return c;
    const g = V8_GARMENT[role], d = x.getImageData(0, 0, 256, 256), px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      const cy = ((i >> 2) >> 8) & 63;
      if (cy < g.minY || cy > g.maxY) continue;
      const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255;
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, dl = mx - mn;
      if (dl < 0.04 || l < g.minL || l > g.maxL) continue;
      const sat = dl / (1 - Math.abs(2 * l - 1));
      let h = mx === r ? ((gg - b) / dl) % 6 : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4;
      h = (h * 60 + 360) % 360;
      const inBand = g.lo <= g.hi ? h >= g.lo && h <= g.hi : h >= g.lo || h <= g.hi;
      if (!inBand || sat < g.minS) continue;
      const nh = (h + shift) % 360, C = (1 - Math.abs(2 * l - 1)) * sat, X = C * (1 - Math.abs(((nh / 60) % 2) - 1)), m = l - C / 2;
      const [r1, g1, b1] = nh < 60 ? [C, X, 0] : nh < 120 ? [X, C, 0] : nh < 180 ? [0, C, X] : nh < 240 ? [0, X, C] : nh < 300 ? [X, 0, C] : [C, 0, X];
      px[i] = Math.round((r1 + m) * 255); px[i + 1] = Math.round((g1 + m) * 255); px[i + 2] = Math.round((b1 + m) * 255);
    }
    x.putImageData(d, 0, 0);
    return c;
  });
}

/** Compose a 256x256 sheet: columns are down, left, up, right; rows are 4 frames. */
export function composeSheet(l: Look, action: Action = "walk"): Promise<HTMLCanvasElement> {
  const key = lookKey(l, action);
  let p = sheetCache.get(key);
  if (p) return p;
  p = (async () => {
    const v8 = action === "walk" ? v8RoleOf(l.outfit) : null;
    if (v8) return v8Sheet(v8.role, v8.variant);
    const tool = action !== "walk";
    const names: (string | null)[] = [
      tool ? "toolback_" + l.bt + "_" + action : null,
      "body_" + l.bt + "_" + action,
      "outfit_" + l.outfit + "_" + l.bt + "_" + action,
      "face_" + l.bt + "_" + action,
      "hair_" + l.hair + "_" + action,
      l.hat && !PLAYER_GEAR_OFF(l) ? "hat_" + l.hat + "_" + action : null,
      tool ? "toolfront_" + l.bt + "_" + action : null,
    ];
    const kinds = [null, "skin", null, null, "hair", "hat", null];
    const ims = await Promise.all(names.map((n) => (n ? img(n) : Promise.resolve(null))));
    const layers: { d: Uint8ClampedArray; kind: string | null }[][] = Array.from({ length: 16 }, () => []);
    ims.forEach((im, i) => {
      if (!im) return;
      let src: HTMLImageElement | HTMLCanvasElement = im;
      if (i === 1) src = recolor(im, SKINS[l.skin]?.ramp ?? SKINS[3].ramp);
      else if (i === 4) src = recolor(im, HAIRS[l.hairColor]?.ramp ?? HAIRS.brown.ramp);
      const c = document.createElement("canvas"); c.width = 256; c.height = 256;
      const x = c.getContext("2d")!; x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0);
      const all = x.getImageData(0, 0, 256, 256).data;
      for (let r = 0; r < 4; r++) for (let col = 0; col < 4; col++) {
        const f = new Uint8ClampedArray(64 * 64 * 4);
        for (let y = 0; y < 64; y++) { const o = ((r * 64 + y) * 256 + col * 64) * 4; f.set(all.subarray(o, o + 256), y * 256); }
        layers[r * 4 + col].push({ d: f, kind: kinds[i] });
      }
    });
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const x = c.getContext("2d")!;
    const hr = ramp(HAIRS[l.hairColor]?.ramp ?? HAIRS.brown.ramp);
    for (let r = 0; r < 4; r++) for (let col = 0; col < 4; col++) {
      const f = chibiFrame(layers[r * 4 + col], l.hair, col, hr);
      x.putImageData(new ImageData(f, 64, 64), col * 64, r * 64);
    }
    return c;
  })();
  sheetCache.set(key, p);
  return p;
}

/** A head-and-shoulders portrait cut from the front idle frame, scaled up with crisp pixels. */
export function portrait(sheet: HTMLCanvasElement | HTMLImageElement, scale = 4): HTMLCanvasElement {
  const v8 = isV8Sheet(sheet);
  const sx = v8 ? 14 : 12, sy = 64 + (v8 ? 8 : 2), sz = v8 ? 36 : 40;
  const c = document.createElement("canvas"); c.width = sz * scale; c.height = sz * scale;
  const x = c.getContext("2d")!; x.imageSmoothingEnabled = false;
  x.drawImage(sheet, sx, sy, sz, sz, 0, 0, sz * scale, sz * scale);
  return c;
}

/** Characters that live in town. Every one of them is composed from the same approved layers. */
export const FOLK: Record<string, Look> = {
  npc_1: { bt: "f", skin: 2, hair: "braid", hairColor: "auburn", outfit: "farmer", hat: "straw" },
  npc_2: { bt: "m", skin: 2, hair: "shaggy", hairColor: "black", outfit: "fisher", hat: "beanie" },
  npc_3: { bt: "f", skin: 5, hair: "braid", hairColor: "black", outfit: "fisher", hat: null },
  npc_4: { bt: "m", skin: 4, hair: "messy", hairColor: "silver", outfit: "farmer", hat: null },
  npc_5: { bt: "f", skin: 1, hair: "braid", hairColor: "teal", outfit: "miner", hat: null },
  npc_6: { bt: "m", skin: 6, hair: "messy", hairColor: "black", outfit: "miner", hat: "hardhat" },
  mayor: { bt: "m", skin: 4, hair: "messy", hairColor: "silver", outfit: "mayor", hat: "tophat" },
  councillor: { bt: "m", skin: 2, hair: "shaggy", hairColor: "black", outfit: "councillor", hat: null },
  cashier: { bt: "f", skin: 3, hair: "braid", hairColor: "rose", outfit: "cashier", hat: null },
  smith: { bt: "m", skin: 5, hair: "shaggy", hairColor: "auburn", outfit: "smith", hat: null },
  clerk: { bt: "f", skin: 6, hair: "messy", hairColor: "blonde", outfit: "clerk", hat: null },
  angler: { bt: "m", skin: 3, hair: "shaggy", hairColor: "brown", outfit: "fisher", hat: "beanie" },
  foreman: { bt: "f", skin: 4, hair: "messy", hairColor: "brown", outfit: "miner", hat: "hardhat" },
  grower: { bt: "f", skin: 5, hair: "braid", hairColor: "blonde", outfit: "farmer", hat: "straw" },
  usher: { bt: "m", skin: 1, hair: "messy", hairColor: "teal", outfit: "usher", hat: null },
};


/** Crisp 512x512 v9 pixel-art portraits with mask-driven Skin, Hair, Hair Style, and Outfit customization. */
const V9_DEFAULT: Record<V8Role, { skin: number; hair: HairStyle; hairColor: string }> = {
  miner: { skin: 3, hair: "messy", hairColor: "brown" },
  fisher: { skin: 2, hair: "shaggy", hairColor: "black" },
  farmer: { skin: 2, hair: "braid", hairColor: "auburn" },
};
const V9_OUTFIT_RAMPS: Record<string, string> = {
  miner_b: "82e6dc 46b8b0 2c8a86 1b5d5e 0d3234",
  miner_c: "a8a4f2 726cd4 4c48a8 322e78 1b1846",
  fisher_b: "e098d8 b462ac 863c80 5a2256 321030",
  fisher_c: "8ef0d0 4ec4a0 2c9476 1b6450 0d362a",
  farmer_b: "f08eb0 c8527e 9a325a 6c1c3c 3a0c20",
  farmer_c: "a8dc82 74b252 4e8434 325a20 18300e",
};

const v9ImgCache = new Map<string, Promise<HTMLImageElement>>();
function v9Img(file: string) {
  let p = v9ImgCache.get(file);
  if (!p) {
    p = new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error(file));
      im.src = "/city/chars/v9/" + file;
    });
    v9ImgCache.set(file, p);
  }
  return p;
}

function applyRampRegion(px: Uint8ClampedArray, mask: Uint8ClampedArray, ch: 0 | 1 | 2, hexRamp: string) {
  const stops = ramp(hexRamp);
  const lums: number[] = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] > 128 && mask[i + ch] > 128) {
      lums.push((0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255);
    }
  }
  if (lums.length < 10) return;
  lums.sort((a, b) => a - b);
  const lo = lums[Math.floor(lums.length * 0.05)];
  const hi = lums[Math.floor(lums.length * 0.95)];
  const span = Math.max(hi - lo, 0.15);
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] <= 128 || mask[i + ch] <= 128) continue;
    const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
    const t = Math.max(0, Math.min(1, (lum - lo) / span));
    const pos = (1 - t) * 3.4;
    const idx = Math.max(0, Math.min(3, Math.floor(pos)));
    const frac = pos - idx;
    const s0 = stops[idx], s1 = stops[idx + 1];
    px[i] = Math.round(s0[0] * (1 - frac) + s1[0] * frac);
    px[i + 1] = Math.round(s0[1] * (1 - frac) + s1[1] * frac);
    px[i + 2] = Math.round(s0[2] * (1 - frac) + s1[2] * frac);
  }
}

export function hasV9Portrait(l: Look): boolean {
  return v8RoleOf(l.outfit) !== null;
}

const portraitCache = new Map<string, Promise<HTMLCanvasElement | null>>();
export function composePortrait(l: Look): Promise<HTMLCanvasElement | null> {
  const info = v8RoleOf(l.outfit);
  if (!info) return Promise.resolve(null);
  const key = lookKey(l, "walk");
  let cached = portraitCache.get(key);
  if (cached) return cached;
  cached = (async () => {
    const { role } = info;
    const def = V9_DEFAULT[role];
    const [baseIm, maskIm] = await Promise.all([v9Img(role + "_portrait.png"), v9Img(role + "_mask.png")]);
    const W = 512, H = 512;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d")!; x.imageSmoothingEnabled = false;
    x.drawImage(baseIm, 0, 0, W, H);

    const mc = document.createElement("canvas"); mc.width = W; mc.height = H;
    const mx = mc.getContext("2d")!; mx.imageSmoothingEnabled = false;
    mx.drawImage(maskIm, 0, 0, W, H);

    const imgData = x.getImageData(0, 0, W, H);
    const maskData = mx.getImageData(0, 0, W, H);
    const px = imgData.data, mpx = maskData.data;

    // Hair style trim for Farmer when switched away from braid
    if (role === "farmer" && l.hair !== "braid") {
      const cutY = l.hair === "messy" ? 248 : 272;
      for (let y = cutY; y < 345; y++) {
        for (let col = 310; col < 386; col++) {
          const i = (y * W + col) * 4;
          if (px[i + 3] > 0) {
            // Only remove braid pixels (hair mask or outline touching braid right of torso)
            if (col >= 322 || mpx[i + 1] > 128) px[i + 3] = 0;
          }
        }
      }
    }

    if (l.skin !== def.skin && SKINS[l.skin]) applyRampRegion(px, mpx, 0, SKINS[l.skin].ramp);
    if (l.hairColor !== def.hairColor && HAIRS[l.hairColor]) applyRampRegion(px, mpx, 1, HAIRS[l.hairColor].ramp);
    const outfitRamp = V9_OUTFIT_RAMPS[l.outfit];
    if (outfitRamp) applyRampRegion(px, mpx, 2, outfitRamp);

    x.putImageData(imgData, 0, 0);

    // Hair style overlay: add real pixel-art side braid for Miner / Fisher when "braid" is selected
    if (role !== "farmer" && l.hair === "braid") {
      const [brIm, brMask] = await Promise.all([v9Img("braid_overlay.png"), v9Img("braid_mask.png")]);
      const bc = document.createElement("canvas"); bc.width = W; bc.height = H;
      const bx = bc.getContext("2d")!; bx.imageSmoothingEnabled = false;
      bx.drawImage(brIm, 0, 0, W, H);
      const bmc = document.createElement("canvas"); bmc.width = W; bmc.height = H;
      const bmx = bmc.getContext("2d")!; bmx.imageSmoothingEnabled = false;
      bmx.drawImage(brMask, 0, 0, W, H);
      const bd = bx.getImageData(0, 0, W, H), bm = bmx.getImageData(0, 0, W, H);
      const hRamp = HAIRS[l.hairColor]?.ramp ?? HAIRS.brown.ramp;
      applyRampRegion(bd.data, bm.data, 1, hRamp);
      bx.putImageData(bd, 0, 0);
      x.drawImage(bc, -8, -10);
    }

    return c;
  })();
  portraitCache.set(key, cached);
  return cached;
}

const headUrlCache = new Map<string, Promise<string | null>>();
export function portraitHeadUrl(l: Look): Promise<string | null> {
  const key = lookKey(l, "walk");
  let p = headUrlCache.get(key);
  if (p) return p;
  p = composePortrait(l).then((full) => {
    if (!full) return null;
    const c = document.createElement("canvas"); c.width = 192; c.height = 192;
    const x = c.getContext("2d")!;
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    x.drawImage(full, 112, 30, 288, 288, 0, 0, 192, 192);
    return c.toDataURL("image/png");
  });
  headUrlCache.set(key, p);
  return p;
}
