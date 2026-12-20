/* Crystal Hollow engine: scenes, canvas renderer, movement, collisions, y-sorting, camera, effects and town folk. */

import { composeSheet, FOLK, isV8Sheet, type Look, type Action } from "./charsheet";
import { isPerfEnabled, PerfSampler } from "./perf";

export type Rect = [number, number, number, number];
export interface SpriteInfo { w: number; h: number; ax: number; ay: number }
export interface MapObject { s: string; x: number; y: number; sort: number; id?: string; fr?: number; fps?: number; sw?: number }
export interface FountainFx { kind: "fountain"; x: number; y: number; rx: number; ry: number; bx: number; by: number; brx: number; bry: number; top: number; cx0: number; cx1: number; sort: number }
export interface Interact { id: string; kind: string; prompt: string; title?: string; x: number; y: number; w: number; h: number; to?: string; npc?: string; at?: [number, number]; face?: Dir }
export interface Zone { name: string; x: number; y: number; w: number; h: number }
export interface NpcDef { name: string; sheet: string; route: [number, number][]; idle?: number; face?: Dir; id?: string }
export interface FarmGrid { x: number; y: number; w: number; h: number; cols: number; rows: number; label?: string }
export interface SceneData {
  id: string; width: number; height: number; city: string; spawn: [number, number]; ground: string;
  sprites: Record<string, SpriteInfo>; objects: MapObject[]; colliders: Rect[]; interact: Interact[];
  lights: [number, number, number, string][]; smoke: [number, number][]; water: Rect[]; zones: Zone[]; npcs: NpcDef[];
  view?: number; charScale?: number; indoor?: boolean; extraSprites?: string[]; music?: string; bg?: string;
  fx?: FountainFx[]; ambient?: { butterflies?: [number, number][]; birds?: boolean };
  farmGrid?: FarmGrid;
  farmGrids?: FarmGrid[];
}
export interface HudState { scene: string; zone: string; tileX: number; tileY: number; prompt: Interact | null }
export type Dir = "down" | "left" | "up" | "right";

const BASE = "/city/v3/";
const DIRS: Record<Dir, number> = { down: 0, left: 1, up: 2, right: 3 };
const FEET_W = 14, FEET_H = 6, CELL = 16, SPEED = 104;
/** layered (pre v8) sheets are drawn slightly smaller so every body matches the painted v8 starters (48px tall in a 64px cell) */
const LEGACY_K = 0.84;
const MAX_DPR = 2;
const MAX_BACKING_PIXELS = 2_300_000;
const GLOW_SIZE = 128;
const LIGHT_RGB: Record<string, string> = {
  crystal: "110,236,255",
  violet: "180,140,255",
  forge: "255,128,48",
  warm: "255,196,112",
};
const BURST_COLS: Record<string, string[]> = {
  spark: ["#fff6c8", "#ffd35a", "#ff9a3c"],
  crystal: ["#d4fcff", "#72e6f4", "#b48cff", "#ffffff"],
  splash: ["#d6f6ff", "#8ae0f6", "#ffffff"],
  dust: ["#c9b08a", "#a58a62", "#e2d3b4"],
  leaf: ["#86d356", "#56b23f", "#f2d062"],
  gold: ["#fff0a0", "#f6c548", "#ffffff"],
};
const SPARKLE_ARMS = [0, 1, 2, 3, 2, 1, 0, 0, 0, 0, 0, 0];
const BUTTERFLY_COLS = ["#ff94b4", "#f6c548", "#72e6f4", "#b48cff", "#ffffff"];

interface DrawItem {
  y: number;
  kind: 0 | 1 | 2; // 0 = map object, 1 = actor, 2 = fountain fx
  o: MapObject | null;
  a: Actor | null;
  f: FountainFx | null;
  front: boolean;
}

/** Stable in-place sort over arr[0..n-1] using a preallocated scratch buffer (zero allocations). */
function sortDrawItems(arr: DrawItem[], scratch: DrawItem[], n: number): void {
  if (n <= 1) return;
  const RUN = 16;
  for (let start = 0; start < n; start += RUN) {
    const end = start + RUN < n ? start + RUN : n;
    for (let i = start + 1; i < end; i++) {
      const cur = arr[i];
      const cy = cur.y;
      let j = i - 1;
      while (j >= start && arr[j].y > cy) {
        arr[j + 1] = arr[j];
        j--;
      }
      arr[j + 1] = cur;
    }
  }
  if (n <= RUN) return;
  for (let width = RUN; width < n; width <<= 1) {
    for (let left = 0; left < n; left += width << 1) {
      const mid = left + width < n ? left + width : n;
      const right = left + (width << 1) < n ? left + (width << 1) : n;
      if (mid >= right || arr[mid - 1].y <= arr[mid].y) continue;
      let i = left, j = mid, k = left;
      while (i < mid && j < right) {
        if (arr[i].y <= arr[j].y) scratch[k++] = arr[i++];
        else scratch[k++] = arr[j++];
      }
      while (i < mid) scratch[k++] = arr[i++];
      while (j < right) scratch[k++] = arr[j++];
      for (let p = left; p < right; p++) arr[p] = scratch[p];
    }
  }
}

const assetUrl = (g: string) => (g.startsWith("/") ? g : BASE + g);
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(src)); im.src = src; });
}

export interface Actor {
  name: string; sheet: CanvasImageSource; x: number; y: number; dir: Dir; moving: boolean; anim: number; id?: string;
  path: [number, number][]; route?: [number, number][]; routeIdx: number; idle: number; idleFor: number; isPlayer?: boolean; homeFace?: Dir; stuck?: number;
}
interface Particle { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; c: string; s: number; kind: "px" | "spark" | "ring" }
interface Floater { x: number; y: number; t: number; text: string; c: string }

export interface EngineOptions {
  onHud: (h: HudState) => void;
  onInteract: (i: Interact) => void;
  onProgress?: (done: number, total: number) => void;
}

export class CityEngine {
  scene!: SceneData;
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  ground!: HTMLImageElement; sprites: Record<string, HTMLImageElement> = {};
  player!: Actor; npcs: Actor[] = [];
  playerLook!: Look; playerName = "You";
  actionSheets: Partial<Record<Action, HTMLCanvasElement>> = {};
  folkSheets: Record<string, HTMLCanvasElement> = {};
  keys = new Set<string>();
  /** virtual joystick vector, each axis -1..1 (touch controls) */
  stick = { x: 0, y: 0 };
  zoom = 1; zoomMul = 1; focusMul = 1; focusT = 1; focus: { x: number; y: number } | null = null;
  camX = 0; camY = 0; t = 0; last = 0; raf = 0; dpr = 1; vw = 0; vh = 0;
  grid!: Uint8Array; gw = 0; gh = 0;
  prompt: Interact | null = null; pendingInteract: Interact | null = null;
  marker: { x: number; y: number; t: number } | null = null;
  opts: EngineOptions; paused = false; lastHud = "";
  /** player speed multiplier (roller skates = 2) and skate trail flag */
  speedMul = 1; skating = false; trailT = 0;
  /** extra world-space drawing under actors (farm crops), called every frame */
  worldHook: ((c: CanvasRenderingContext2D, e: CityEngine) => void) | null = null;
  particles: Particle[] = []; floaters: Floater[] = []; shakeT = 0; shakeMag = 0;
  action: { kind: Action; t: number; hit: boolean; onHit?: () => void; onDone?: () => void } | null = null;
  bobber: { x: number; y: number; t: number; bite: boolean } | null = null;
  hidden = new Set<string>(); swaps: Record<string, string> = {};
  bars: Record<string, { x: number; y: number; v: number; t: number }> = {};
  tags = true;
  perf: PerfSampler | null = null;

  // Reusable scratch pools and caches (eliminates per-frame allocations)
  private drawPool: DrawItem[] = [];
  private drawScratch: DrawItem[] = [];
  private drawCount = 0;
  private particlePool: Particle[] = [];
  private tagFont = "700 10px ui-sans-serif, system-ui, sans-serif";
  private floaterFont = "800 12px ui-sans-serif, system-ui, sans-serif";
  private nameWidthFont = "";
  private nameWidths = new Map<string, number>();
  private glowSprites: Record<string, HTMLCanvasElement> = {};
  private vignetteGrad: CanvasGradient | null = null;
  private vigW = 0; private vigH = 0; private vigScene = "";
  private lastHudScene = ""; private lastHudZone = ""; private lastHudTx = -1; private lastHudTy = -1; private lastHudPromptId = "";
  // Reusable generation-stamped A* buffers
  private pfN = 0; private pfStamp = 0;
  private pfSeen = new Uint32Array(0); private pfClosed = new Uint32Array(0);
  private pfGs = new Float32Array(0); private pfFrom = new Int32Array(0);
  private pfF = new Float32Array(0); private pfHeap = new Int32Array(0);

  constructor(canvas: HTMLCanvasElement, opts: EngineOptions) {
    this.canvas = canvas; this.opts = opts;
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("no 2d context");
    this.ctx = ctx;
    if (isPerfEnabled()) this.perf = new PerfSampler();
  }

  // ---------------------------------------------------------------- loading
  async setPlayer(look: Look, name: string) {
    this.playerLook = look; this.playerName = name;
    const [walk, mine, fish, farm] = await Promise.all([composeSheet(look, "walk"), composeSheet(look, "mine"), composeSheet(look, "fish"), composeSheet(look, "farm")]);
    this.actionSheets = { mine, fish, farm };
    if (this.player) { this.player.sheet = walk; this.player.name = name; }
    else this.player = { name, sheet: walk, x: 0, y: 0, dir: "down", moving: false, anim: 0, path: [], routeIdx: 0, idle: 0, idleFor: 0, isPlayer: true };
  }
  async fetchScene(id: string): Promise<SceneData> {
    return (await fetch(BASE + "scenes/" + id + ".json")).json();
  }
  /** Preload scenes so travel feels instant. Reports progress for the loading screen. */
  async preload(ids: string[]) {
    const scenes = await Promise.all(ids.map((i) => this.fetchScene(i)));
    const names = new Set<string>(); scenes.forEach((s) => { Object.keys(s.sprites).forEach((n) => names.add(n)); (s.extraSprites ?? []).forEach((n) => names.add(n)); });
    const urls: [string, string][] = [...scenes.map((s) => ["g:" + s.id, assetUrl(s.ground)] as [string, string]), ...[...names].map((n) => [n, BASE + "sprites/" + n + ".png"] as [string, string])];
    const folk = Object.keys(FOLK);
    const total = urls.length + folk.length; let done = 0;
    this.opts.onProgress?.(0, total);
    const tick = () => { done++; this.opts.onProgress?.(done, total); };
    await Promise.all([
      ...urls.map(([k, u]) => loadImage(u).then((im) => { if (k.startsWith("g:")) this.grounds[k.slice(2)] = im; else this.sprites[k] = im; tick(); })),
      ...folk.map((k) => composeSheet(FOLK[k], "walk").then((c) => { this.folkSheets[k] = c; tick(); })),
    ]);
    scenes.forEach((s) => (this.sceneCache[s.id] = s));
  }
  /** Background fetch of scene data and art so travel is instant later, one scene at a time. */
  async prefetch(ids: string[]) {
    for (const id of ids) {
      try {
        const sc = this.sceneCache[id] ?? (this.sceneCache[id] = await this.fetchScene(id));
        if (!this.grounds[id]) this.grounds[id] = await loadImage(assetUrl(sc.ground));
      } catch { /* fetched again on travel */ }
    }
  }
  grounds: Record<string, HTMLImageElement> = {};
  sceneCache: Record<string, SceneData> = {};

  async loadScene(id: string, at?: [number, number] | null, face?: Dir | null) {
    const sc = this.sceneCache[id] ?? (this.sceneCache[id] = await this.fetchScene(id));
    const need = [...Object.keys(sc.sprites), ...(sc.extraSprites ?? [])].filter((n) => !this.sprites[n]);
    await Promise.all(need.map((n) => loadImage(BASE + "sprites/" + n + ".png").then((im) => (this.sprites[n] = im))));
    if (!this.grounds[id]) this.grounds[id] = await loadImage(assetUrl(sc.ground));
    const folkNeed = sc.npcs.map((n) => n.sheet).filter((k) => !this.folkSheets[k] && FOLK[k]);
    await Promise.all(folkNeed.map((k) => composeSheet(FOLK[k], "walk").then((c) => (this.folkSheets[k] = c))));
    this.scene = sc; this.ground = this.grounds[id];
    this.hidden.clear(); this.swaps = {}; this.bars = {}; this.particles.length = 0; this.floaters.length = 0; this.bobber = null; this.action = null;
    for (let i = 0; i < this.drawPool.length; i++) { const d = this.drawPool[i]; d.o = null; d.a = null; d.f = null; }
    for (let i = 0; i < this.drawScratch.length; i++) this.drawScratch[i] = this.drawPool[i];
    this.buildGrid();
    const [sx, sy] = at ?? sc.spawn;
    this.player.x = sx; this.player.y = sy; this.player.path = []; this.player.dir = face ?? "down"; this.player.moving = false;
    if (this.hits(sx, sy)) {   // never start a scene inside furniture or a wall
      const f = this.nearestFree(Math.floor(sx / CELL), Math.floor(sy / CELL));
      if (f) { this.player.x = f[0] * CELL + CELL / 2; this.player.y = f[1] * CELL + CELL / 2 + 3; }
    }
    this.pendingInteract = null; this.marker = null; this.prompt = null; this.focus = null; this.focusMul = 1; this.focusFrom = 1; this.focusTo = 1; this.focusT = 1;
    this.npcs = sc.npcs.map((n, i) => ({
      name: n.name, sheet: this.folkSheets[n.sheet], x: n.route[0][0], y: n.route[0][1], dir: n.face ?? "down", moving: false, id: n.id, homeFace: n.face,
      anim: i * 0.37, path: [], route: n.route, routeIdx: 0, idle: (i % 3) * 0.8, idleFor: n.idle ?? 1.6,
    }));
    this.lastHud = ""; this.lastHudScene = ""; this.computeZoom();
  }

  // ---------------------------------------------------------------- dynamic objects
  setSprite(id: string, sprite: string | null) {
    if (sprite === null) this.hidden.add(id); else { this.hidden.delete(id); this.swaps[id] = sprite; }
  }
  objById(id: string) { return this.scene.objects.find((o) => o.id === id); }

  // ---------------------------------------------------------------- collision
  hits(x: number, y: number) {
    const k = this.charK(), l = x - FEET_W * k / 2, t = y - FEET_H * k, r = l + FEET_W * k, b = y;
    if (l < 0 || r > this.scene.width || t < 0 || b > this.scene.height) return true;
    for (const c of this.scene.colliders) if (l < c[0] + c[2] && r > c[0] && t < c[1] + c[3] && b > c[1]) return true;
    for (const n of this.npcs) if (n.id && Math.abs(n.x - x) < 12 && y > n.y - 8 && y < n.y + 4) return true;
    return false;
  }
  buildGrid() {
    this.gw = Math.ceil(this.scene.width / CELL); this.gh = Math.ceil(this.scene.height / CELL);
    const N = this.gw * this.gh;
    this.grid = new Uint8Array(N);
    for (let j = 0; j < this.gh; j++) for (let i = 0; i < this.gw; i++) this.grid[j * this.gw + i] = this.hits(i * CELL + CELL / 2, j * CELL + CELL / 2 + 3) ? 1 : 0;
    if (N > this.pfN) {
      this.pfN = N;
      this.pfStamp = 0;
      this.pfSeen = new Uint32Array(N);
      this.pfClosed = new Uint32Array(N);
      this.pfGs = new Float32Array(N);
      this.pfFrom = new Int32Array(N);
      this.pfF = new Float32Array(N);
      this.pfHeap = new Int32Array(N * 2 + 16);
    }
  }
  nearestFree(ci: number, cj: number): [number, number] | null {
    for (let r = 0; r < 14; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = ci + di, j = cj + dj;
      if (i >= 0 && j >= 0 && i < this.gw && j < this.gh && !this.grid[j * this.gw + i]) return [i, j];
    }
    return null;
  }
  findPath(x0: number, y0: number, x1: number, y1: number): [number, number][] {
    const s = this.nearestFree(Math.floor(x0 / CELL), Math.floor(y0 / CELL));
    const g = this.nearestFree(Math.floor(x1 / CELL), Math.floor(y1 / CELL));
    if (!s || !g) return [];
    const W = this.gw, H = this.gh, start = s[1] * W + s[0], goal = g[1] * W + g[0];
    this.pfStamp++;
    if (this.pfStamp === 0xffffffff) {
      this.pfSeen.fill(0);
      this.pfClosed.fill(0);
      this.pfStamp = 1;
    }
    const stamp = this.pfStamp;
    const gs = this.pfGs, from = this.pfFrom, seen = this.pfSeen, closed = this.pfClosed, f = this.pfF, grid = this.grid;
    let heap = this.pfHeap, heapLen = 0;
    seen[start] = stamp; gs[start] = 0; from[start] = -1; f[start] = 0;
    heap[heapLen++] = start;
    const gx = g[0], gy = g[1];
    let it = 0;
    while (heapLen > 0 && it++ < 60000) {
      const cur = heap[0];
      heapLen--;
      if (heapLen > 0) {
        heap[0] = heap[heapLen];
        let i = 0;
        for (;;) {
          const l = (i << 1) + 1, r = l + 1;
          let m = i;
          if (l < heapLen && f[heap[l]] < f[heap[m]]) m = l;
          if (r < heapLen && f[heap[r]] < f[heap[m]]) m = r;
          if (m === i) break;
          const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp;
          i = m;
        }
      }
      if (cur === goal) break;
      if (closed[cur] === stamp) continue;
      closed[cur] = stamp;
      const ci = cur % W, cj = (cur / W) | 0;
      const curG = gs[cur];
      for (let dj = -1; dj <= 1; dj++) {
        const nj = cj + dj;
        if (nj < 0 || nj >= H) continue;
        const row = nj * W;
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = ci + di;
          if (ni < 0 || ni >= W) continue;
          const nk = row + ni;
          if (grid[nk] || closed[nk] === stamp) continue;
          if (di && dj && (grid[cj * W + ni] || grid[row + ci])) continue;
          const ng = curG + (di && dj ? 1.414 : 1);
          if (seen[nk] !== stamp || ng < gs[nk]) {
            seen[nk] = stamp; gs[nk] = ng; from[nk] = cur;
            const dx = ni > gx ? ni - gx : gx - ni;
            const dy = nj > gy ? nj - gy : gy - nj;
            f[nk] = ng + (dx > dy ? dx + 0.414 * dy : dy + 0.414 * dx);
            if (heapLen === heap.length) {
              const grown = new Int32Array(heap.length * 2);
              grown.set(heap);
              heap = grown;
              this.pfHeap = grown;
            }
            let idx = heapLen++;
            heap[idx] = nk;
            while (idx > 0) {
              const par = (idx - 1) >> 1;
              if (f[heap[par]] <= f[heap[idx]]) break;
              const tmp = heap[par]; heap[par] = heap[idx]; heap[idx] = tmp;
              idx = par;
            }
          }
        }
      }
    }
    if ((seen[goal] !== stamp || from[goal] === -1) && goal !== start) return [];
    const pts: [number, number][] = [];
    for (let k = goal; k !== -1 && k !== start; k = from[k]) pts.push([(k % W) * CELL + CELL / 2, Math.floor(k / W) * CELL + CELL / 2 + 3]);
    pts.reverse();
    if (pts.length && !this.hits(x1, y1)) pts[pts.length - 1] = [x1, y1];
    return this.smooth(x0, y0, pts);
  }
  clearLine(ax: number, ay: number, bx: number, by: number) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 4);
    for (let k = 1; k <= n; k++) if (this.hits(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n)) return false;
    return true;
  }
  smooth(x0: number, y0: number, pts: [number, number][]) {
    const out: [number, number][] = []; let cx = x0, cy = y0, i = 0;
    while (i < pts.length) {
      let j = Math.min(pts.length - 1, i + 24);
      while (j > i && !this.clearLine(cx, cy, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); cx = pts[j][0]; cy = pts[j][1]; i = j + 1;
    }
    return out;
  }

  // ---------------------------------------------------------------- input
  setStick(x: number, y: number) {
    this.stick.x = x; this.stick.y = y;
    if ((x || y) && this.player) { this.player.path = []; this.pendingInteract = null; this.marker = null; }
  }
  key(code: string, down: boolean) { if (down) this.keys.add(code); else this.keys.delete(code); if (down && this.dirKeys()) { this.player.path = []; this.pendingInteract = null; this.marker = null; } }
  dirKeys() { const k = this.keys; return k.has("KeyW") || k.has("KeyA") || k.has("KeyS") || k.has("KeyD") || k.has("ArrowUp") || k.has("ArrowDown") || k.has("ArrowLeft") || k.has("ArrowRight"); }
  screenToWorld(px: number, py: number) { return [px / this.zoom + this.camX, py / this.zoom + this.camY] as [number, number]; }
  click(px: number, py: number) {
    if (this.paused || this.action) return;
    const [wx, wy] = this.screenToWorld(px, py);
    let target: Interact | null = null;
    for (const it of this.scene.interact) if (wx >= it.x - 8 && wx <= it.x + it.w + 8 && wy >= it.y - 8 && wy <= it.y + it.h + 8) target = it;
    if (!target) {   // tapping a person or a building front walks to its interaction
      for (const n of this.npcs) if (n.id && Math.abs(wx - n.x) < 16 && wy > n.y - 50 && wy < n.y + 4) target = this.scene.interact.find((q) => q.npc === n.id) ?? null;
    }
    if (!target) {
      for (const o of this.scene.objects) {
        const s = this.scene.sprites[this.swaps[o.id ?? ""] ?? o.s]; if (!s || s.w < 90) continue;
        const L = o.x - s.ax, T = o.y - s.ay;
        if (wx >= L && wx <= L + s.w && wy >= T && wy <= o.y) {
          const it = this.scene.interact.find((q) => (q.kind === "door" || q.kind === "talk") && q.x + q.w / 2 >= L && q.x + q.w / 2 <= L + s.w && Math.abs(q.y - o.y) < 90);
          if (it) target = it;
        }
      }
    }
    let tx = wx, ty = wy;
    if (target) { tx = target.x + target.w / 2; ty = target.y + Math.min(target.h - 2, 14); }
    this.player.path = this.findPath(this.player.x, this.player.y, tx, ty);
    this.pendingInteract = target;
    this.marker = { x: tx, y: ty, t: 0 };
  }
  interact() { if (this.prompt && !this.action) this.opts.onInteract(this.prompt); }

  // ---------------------------------------------------------------- effects
  private spawnParticle(x: number, y: number, vx: number, vy: number, g: number, max: number, c: string, s: number, kind: "px" | "spark" | "ring") {
    const q = this.particlePool.pop();
    if (q) {
      q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.g = g; q.life = 0; q.max = max; q.c = c; q.s = s; q.kind = kind;
      this.particles.push(q);
    } else {
      this.particles.push({ x, y, vx, vy, g, life: 0, max, c, s, kind });
    }
  }
  shake(mag = 3, t = 0.18) { this.shakeMag = Math.max(this.shakeMag, mag); this.shakeT = Math.max(this.shakeT, t); }
  burst(x: number, y: number, kind: "spark" | "crystal" | "splash" | "dust" | "leaf" | "gold", n = 12) {
    const pal = BURST_COLS[kind];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (kind === "splash" ? 40 : 30) + Math.random() * 50;
      this.spawnParticle(
        x, y,
        Math.cos(a) * sp, Math.sin(a) * sp * 0.6 - (kind === "splash" ? 60 : 30),
        kind === "crystal" || kind === "gold" ? 60 : 160,
        0.45 + Math.random() * 0.5,
        pal[i % pal.length],
        kind === "dust" ? 2 : Math.random() < 0.3 ? 2 : 1,
        kind === "crystal" || kind === "gold" ? "spark" : "px",
      );
    }
    if (kind === "splash") this.spawnParticle(x, y, 0, 0, 0, 0.7, "#ffffff", 1, "ring");
  }
  float(x: number, y: number, text: string, c = "#fff6c8") { this.floaters.push({ x, y, t: 0, text, c }); }
  hpBar(id: string, x: number, y: number, v: number) { this.bars[id] = { x, y, v, t: 0 }; }

  /** Play a tool animation from the starter sheets. onHit fires on the strike frame. */
  playAction(kind: Action, onHit?: () => void, onDone?: () => void) {
    if (this.action) return false;
    this.player.path = []; this.pendingInteract = null; this.keys.clear();
    this.action = { kind, t: 0, hit: false, onHit, onDone }; return true;
  }

  /** Scripted walk for the entry sequence: the player follows waypoints while the camera stays on them. */
  cine: { pts: [number, number][]; speed: number } | null = null;
  walkPath(pts: [number, number][], speed = 1) { this.cine = { pts: pts.map((p) => [...p] as [number, number]), speed }; this.player.path = []; }
  skipCine() { if (!this.cine) return; const last = this.cine.pts[this.cine.pts.length - 1]; if (last) { this.player.x = last[0]; this.player.y = last[1]; } this.cine = null; this.player.moving = false; }

  // ---------------------------------------------------------------- camera
  private updateFonts() {
    const D = this.dpr;
    const tf = "700 " + Math.round(10 * D) + "px ui-sans-serif, system-ui, sans-serif";
    if (tf !== this.tagFont) {
      this.tagFont = tf;
      this.nameWidthFont = tf;
      this.nameWidths.clear();
    }
    this.floaterFont = "800 " + Math.round(12 * D) + "px ui-sans-serif, system-ui, sans-serif";
  }
  resize(w: number, h: number, dpr = 1) {
    const safeW = Math.max(1, w), safeH = Math.max(1, h);
    const budgetDpr = Math.sqrt(MAX_BACKING_PIXELS / (safeW * safeH));
    const effDpr = Math.max(0.25, Math.min(MAX_DPR, dpr || 1, budgetDpr));
    let cw = w > 0 ? Math.max(1, Math.round(w * effDpr)) : 0;
    let ch = h > 0 ? Math.max(1, Math.round(h * effDpr)) : 0;
    if (cw * ch > MAX_BACKING_PIXELS) {
      cw = Math.max(1, Math.floor(w * effDpr));
      ch = Math.max(1, Math.floor(h * effDpr));
    }
    this.dpr = effDpr; this.vw = w; this.vh = h;
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    this.updateFonts();
    if (this.scene) this.computeZoom();
  }
  baseZoom() {
    const sc = this.scene;
    const target = sc?.view ?? 560;
    if (sc && (sc.ground?.startsWith("/city/v7/") || sc.ground?.startsWith("/city/v8/") || sc.view !== undefined)) {
      const cw = this.canvas.width / this.dpr, ch = this.canvas.height / this.dpr;
      return Math.max(0.3, this.vh / target, this.vw / sc.width, this.vh / sc.height, cw / sc.width, ch / sc.height);
    }
    const dev = Math.max(1, Math.floor((this.dpr * this.vh) / target));
    return dev / this.dpr;
  }
  computeZoom() { this.zoom = this.baseZoom() * this.zoomMul * this.focusMul; }
  focusFrom = 1; focusTo = 1; focusPt = { x: 0, y: 0 };
  focusOn(x: number, y: number) { this.focus = { x, y }; this.focusPt = { x, y }; this.focusFrom = this.focusMul; this.focusTo = 2; this.focusT = 0; }
  unfocus() { this.focus = null; this.focusFrom = this.focusMul; this.focusTo = 1; this.focusT = 0; }
  toggleZoom() { this.zoomMul = this.zoomMul === 1 ? 2 : 1; this.computeZoom(); }

  // ---------------------------------------------------------------- update
  moveActor(a: Actor, dx: number, dy: number, dt: number, collide: boolean) {
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) { a.moving = false; return; }
    const sp = this.speedOf(a) * dt;
    const vx = (dx / len) * sp, vy = (dy / len) * sp;
    if (Math.abs(dx) > Math.abs(dy) * 1.05) a.dir = dx < 0 ? "left" : "right"; else a.dir = dy < 0 ? "up" : "down";
    if (!collide) { a.x += vx; a.y += vy; }
    else { if (!this.hits(a.x + vx, a.y)) a.x += vx; if (!this.hits(a.x, a.y + vy)) a.y += vy; }
    a.moving = true; a.anim += dt * 8;
  }
  /** Walk along a path. The player obeys colliders on every step (slides along walls, stops when blocked) so tap-to-move can never cross furniture. */
  followPath(a: Actor, dt: number) {
    const p = a.path[0]; if (!p) { a.moving = false; return true; }
    const dx = p[0] - a.x, dy = p[1] - a.y, d = Math.hypot(dx, dy);
    const step = this.speedOf(a) * dt;
    const collide = !!a.isPlayer;
    if (d <= step) {
      if (!collide || !this.hits(p[0], p[1])) { a.x = p[0]; a.y = p[1]; }
      a.path.shift(); a.moving = true; a.anim += dt * 8; a.stuck = 0; return !a.path.length;
    }
    const bx = a.x, by = a.y;
    this.moveActor(a, dx, dy, dt, collide);
    if (collide && Math.hypot(a.x - bx, a.y - by) < step * 0.25) {
      a.stuck = (a.stuck ?? 0) + dt;
      if (a.stuck > 0.2) { a.path = []; a.moving = false; a.stuck = 0; this.pendingInteract = null; this.marker = null; }
    } else a.stuck = 0;
    return false;
  }
  /** One movement speed for keyboard, joystick and tap-to-move. */
  speedOf(a: Actor) { return (a.isPlayer ? SPEED * this.speedMul : SPEED * 0.5) * this.charK(); }
  update(dt: number) {
    this.t += dt;
    const p = this.player, k = this.keys, sc = this.scene;
    if (this.action) {
      const a = this.action; a.t += dt; p.moving = false;
      const fr = Math.floor(a.t / 0.11);
      if (!a.hit && fr >= 2) { a.hit = true; a.onHit?.(); }
      if (fr >= 4) { this.action = null; a.onDone?.(); }
    } else if (this.cine) {
      const p0 = this.cine.pts[0];
      if (!p0) { this.cine = null; p.moving = false; }
      else {
        const dx = p0[0] - p.x, dy = p0[1] - p.y, d = Math.hypot(dx, dy), step = SPEED * this.cine.speed * dt;
        if (d <= step) { p.x = p0[0]; p.y = p0[1]; this.cine.pts.shift(); if (!this.cine.pts.length) { this.cine = null; p.moving = false; } }
        else this.moveActor(p, dx, dy, dt, false);
      }
    } else if (!this.paused) {
      let dx = 0, dy = 0;
      if (k.has("KeyA") || k.has("ArrowLeft")) dx -= 1;
      if (k.has("KeyD") || k.has("ArrowRight")) dx += 1;
      if (k.has("KeyW") || k.has("ArrowUp")) dy -= 1;
      if (k.has("KeyS") || k.has("ArrowDown")) dy += 1;
      const sx = this.stick.x, sy = this.stick.y, sm = Math.hypot(sx, sy);
      if (dx || dy) this.moveActor(p, dx, dy, dt, true);
      else if (sm > 0.12) this.moveActor(p, sx, sy, dt, true);   // joystick: exactly the same speed and collisions as keys and tap-to-move
      else if (p.path.length) {
        if (this.followPath(p, dt)) { this.marker = null; if (this.pendingInteract) { const it = this.pendingInteract; this.pendingInteract = null; this.faceToward(it); this.opts.onInteract(it); } }
      } else p.moving = false;
    } else p.moving = false;
    p.x = Math.max(8, Math.min(sc.width - 8, p.x)); p.y = Math.max(12, Math.min(sc.height - 4, p.y));
    if (this.skating && p.moving) {
      this.trailT += dt;
      while (this.trailT > 0.022) {
        this.trailT -= 0.022; const k = this.charK();
        const back = p.dir === "left" ? 1 : p.dir === "right" ? -1 : 0, up = p.dir === "up" ? 1 : p.dir === "down" ? -1 : 0;
        const gold = Math.random() < 0.55;
        this.spawnParticle(
          p.x + back * 8 * k + (Math.random() - 0.5) * 10 * k,
          p.y - 2 + up * 4 * k,
          back * (20 + Math.random() * 30) + (Math.random() - 0.5) * 20,
          -10 - Math.random() * 25,
          60,
          0.5 + Math.random() * 0.35,
          gold ? (Math.random() < 0.5 ? "#ffe58a" : "#f4c84b") : "rgba(230,214,176,0.9)",
          gold ? Math.max(3, Math.round(1.6 * k)) : Math.max(4, Math.round(2 * k)),
          gold ? "spark" : "px",
        );
      }
    }

    for (const n of this.npcs) {
      if (n.path.length) { this.followPath(n, dt); continue; }
      n.moving = false;
      if (n.idle > 0) { n.idle -= dt; continue; }
      if (!n.route || n.route.length < 2) {
        n.idle = 3;
        const near = Math.hypot(p.x - n.x, p.y - n.y) < 70;
        n.dir = near ? (Math.abs(p.x - n.x) > Math.abs(p.y - n.y) ? (p.x < n.x ? "left" : "right") : (p.y < n.y ? "up" : "down")) : (n.homeFace ?? "down");
        n.idle = 0.3; continue;
      }
      n.routeIdx = (n.routeIdx + 1) % n.route.length;
      const [tx, ty] = n.route[n.routeIdx];
      n.path = this.findPath(n.x, n.y, tx, ty);
      n.idle = n.idleFor * (0.6 + ((n.routeIdx * 37) % 10) / 12);
    }

    this.prompt = null;
    if (!this.action) for (const it of sc.interact) {
      if (p.x >= it.x - 4 && p.x <= it.x + it.w + 4 && p.y >= it.y - 4 && p.y <= it.y + it.h + 6) { this.prompt = it; break; }
    }
    let pw = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const q = this.particles[i];
      q.life += dt;
      if (q.life < q.max) {
        q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.96;
        this.particles[pw++] = q;
      } else if (this.particlePool.length < 256) {
        this.particlePool.push(q);
      }
    }
    this.particles.length = pw;
    let fw = 0;
    for (let i = 0; i < this.floaters.length; i++) {
      const f = this.floaters[i];
      f.t += dt;
      if (f.t < 1.4) this.floaters[fw++] = f;
    }
    this.floaters.length = fw;
    for (const key in this.bars) {
      const b = this.bars[key];
      b.t += dt;
      if (b.t > 2.2) delete this.bars[key];
    }
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.focusT < 1) {
      this.focusT = Math.min(1, this.focusT + dt * 3.2);
      const ease = 1 - Math.pow(1 - this.focusT, 3);
      this.focusMul = this.focusFrom + (this.focusTo - this.focusFrom) * ease;
      this.computeZoom();
    }

    let zone = sc.city;
    for (let i = 0; i < sc.zones.length; i++) {
      const z = sc.zones[i];
      if (p.x >= z.x && p.x < z.x + z.w && p.y >= z.y && p.y < z.y + z.h) { zone = z.name; break; }
    }
    const tx = Math.floor(p.x / 32), ty = Math.floor(p.y / 32), pid = this.prompt ? this.prompt.id : "";
    if (sc.id !== this.lastHudScene || zone !== this.lastHudZone || tx !== this.lastHudTx || ty !== this.lastHudTy || pid !== this.lastHudPromptId) {
      this.lastHudScene = sc.id; this.lastHudZone = zone; this.lastHudTx = tx; this.lastHudTy = ty; this.lastHudPromptId = pid;
      this.lastHud = sc.id + zone + tx + "," + ty + pid;
      this.opts.onHud({ scene: sc.id, zone, tileX: tx, tileY: ty, prompt: this.prompt });
    }
  }
  faceToward(it: Interact) {
    const p = this.player, cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    const npc = it.npc ? this.npcs.find((n) => n.id === it.npc) : null;
    const tx = npc ? npc.x : cx, ty = npc ? npc.y - 10 : cy - 20;
    if (Math.abs(tx - p.x) > Math.abs(ty - p.y)) p.dir = tx < p.x ? "left" : "right"; else p.dir = ty < p.y ? "up" : "down";
  }

  // ---------------------------------------------------------------- render
  frameOf(a: Actor) { return a.moving ? Math.floor(a.anim) % 4 : 1; }
  /** actors are drawn larger in rooms whose art is painted at a closer scale (house interiors) */
  charK() { return this.scene?.charScale ?? 1; }
  private pushDraw(y: number, kind: 0 | 1 | 2, o: MapObject | null, a: Actor | null, f: FountainFx | null, front: boolean) {
    const idx = this.drawCount++;
    let item = this.drawPool[idx];
    if (!item) {
      item = { y, kind, o, a, f, front };
      this.drawPool[idx] = item;
      this.drawScratch[idx] = item;
    } else {
      item.y = y; item.kind = kind; item.o = o; item.a = a; item.f = f; item.front = front;
    }
  }
  private getGlowSprite(kind: string): HTMLCanvasElement {
    const key = kind === "crystal" || kind === "violet" || kind === "forge" ? kind : "warm";
    let cv = this.glowSprites[key];
    if (cv) return cv;
    cv = document.createElement("canvas");
    cv.width = GLOW_SIZE;
    cv.height = GLOW_SIZE;
    const gctx = cv.getContext("2d");
    if (gctx) {
      const half = GLOW_SIZE * 0.5;
      const col = LIGHT_RGB[key];
      const gr = gctx.createRadialGradient(half, half, 0, half, half, half);
      gr.addColorStop(0, "rgba(" + col + ",1)");
      gr.addColorStop(1, "rgba(" + col + ",0)");
      gctx.fillStyle = gr;
      gctx.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
    }
    this.glowSprites[key] = cv;
    return cv;
  }
  private measureName(name: string): number {
    if (this.nameWidthFont !== this.tagFont) {
      this.nameWidthFont = this.tagFont;
      this.nameWidths.clear();
    }
    let w = this.nameWidths.get(name);
    if (w === undefined) {
      w = this.ctx.measureText(name).width;
      this.nameWidths.set(name, w);
    }
    return w;
  }
  private drawNameTag(a: Actor, Z: number, D: number, cw: number, ch: number, k0: number) {
    const c = this.ctx;
    const sx = Math.round((a.x - this.camX) * Z), sy = Math.round((a.y - 54 * k0 - this.camY) * Z) - Math.round(6 * D);
    if (sx < -60 * D || sy < -20 * D || sx > cw + 60 * D || sy > ch + 20 * D) return;
    const w = this.measureName(a.name) + 10 * D, hgt = 15 * D;
    c.fillStyle = a.isPlayer ? "rgba(20,60,72,0.82)" : a.id ? "rgba(36,26,64,0.82)" : "rgba(20,18,36,0.62)";
    this.round(sx - w / 2, sy - hgt / 2, w, hgt, 4 * D); c.fill();
    if (a.id || a.isPlayer) { c.strokeStyle = a.isPlayer ? "#72e6f4" : "#f6c548"; c.lineWidth = D; c.stroke(); }
    c.fillStyle = "#ffffff"; c.fillText(a.name, sx, sy + D * 0.5);
  }
  drawActor(a: Actor) {
    const c = this.ctx, x = Math.round(a.x), y = Math.round(a.y), k0 = this.charK();
    const legacy = !isV8Sheet(a.sheet);
    const k = legacy ? k0 * LEGACY_K : k0;
    const S = Math.round(64 * k), ox = Math.round(32 * k), oy = Math.round((legacy ? 61 : 60) * k);
    c.fillStyle = "rgba(24,22,48,0.32)";
    c.beginPath(); c.ellipse(x + 1, y - 1, 10 * k, 4 * k, 0, 0, Math.PI * 2); c.fill();
    if (a.isPlayer && this.skating) {
      const pulse = 0.55 + Math.sin(this.t * 10) * 0.25;
      const prevAlpha = c.globalAlpha;
      c.fillStyle = "#ffd65a";
      c.globalAlpha = prevAlpha * pulse * 0.35;
      c.beginPath(); c.ellipse(x + 1, y - 1, 15 * k, 6 * k, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#ffce50"; c.lineWidth = Math.max(2, 1.5 * k);
      c.globalAlpha = prevAlpha * Math.min(1, pulse + 0.2);
      c.beginPath(); c.ellipse(x + 1, y - 1, 15 * k, 6 * k, 0, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = prevAlpha;
    }
    if (a.isPlayer && this.action) {
      const sh = this.actionSheets[this.action.kind];
      const fr = Math.min(3, Math.floor(this.action.t / 0.11));
      const ak = k0 * LEGACY_K, aS = Math.round(64 * ak);
      if (sh) { c.drawImage(sh, DIRS[a.dir] * 64, fr * 64, 64, 64, x - Math.round(32 * ak), y - Math.round(61 * ak), aS, aS); return; }
    }
    if (a.isPlayer && this.bobber && this.actionSheets.fish) { const ak = k0 * LEGACY_K, aS = Math.round(64 * ak); c.drawImage(this.actionSheets.fish, DIRS[a.dir] * 64, 3 * 64, 64, 64, x - Math.round(32 * ak), y - Math.round(61 * ak), aS, aS); return; }
    const bob = !a.moving && Math.floor(this.t * 1.4 + (a.x + a.y) * 0.013) % 2 === 1 ? Math.round(k) : 0;   // idle breathing
    c.drawImage(a.sheet, DIRS[a.dir] * 64, this.frameOf(a) * 64, 64, 64, x - ox, y - oy + bob, S, S);
  }
  render() {
    const c = this.ctx, Z = this.zoom * this.dpr, cw = this.canvas.width, ch = this.canvas.height, sc = this.scene, p = this.player;
    const vw = cw / Z, vh = ch / Z, k0 = this.charK();
    let fx = p.x, fy = p.y - 24;
    const fb = Math.max(0, Math.min(1, this.focusMul - 1));
    if (fb > 0) { fx = p.x + (this.focusPt.x - p.x) * fb; fy = p.y - 24 + (this.focusPt.y - (p.y - 24)) * fb; }
    let cx = fx - vw / 2, cy = fy - vh / 2;
    cx = vw >= sc.width ? (sc.width - vw) / 2 : Math.max(0, Math.min(sc.width - vw, cx));
    cy = vh >= sc.height ? (sc.height - vh) / 2 : Math.max(0, Math.min(sc.height - vh, cy));
    if (this.shakeT > 0) { cx += (Math.random() - 0.5) * this.shakeMag * 2 / this.zoom; cy += (Math.random() - 0.5) * this.shakeMag * 2 / this.zoom; }
    this.camX = this.shakeT > 0 || vw >= sc.width ? Math.round(cx * Z) / Z : Math.max(0, Math.min(sc.width - vw, Math.floor(cx * Z) / Z));
    this.camY = this.shakeT > 0 || vh >= sc.height ? Math.round(cy * Z) / Z : Math.max(0, Math.min(sc.height - vh, Math.floor(cy * Z) / Z));
    const viewL = this.camX, viewR = this.camX + vw, viewT = this.camY, viewB = this.camY + vh;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = sc.bg ?? "#2a2539"; c.fillRect(0, 0, cw, ch);
    c.setTransform(Z, 0, 0, Z, -Math.round(this.camX * Z), -Math.round(this.camY * Z));
    const g = this.ground;
    if (g.naturalWidth === sc.width && g.naturalHeight === sc.height) {
      const sx0 = Math.max(0, Math.floor(viewL) - 1), sy0 = Math.max(0, Math.floor(viewT) - 1);
      const sx1 = Math.min(sc.width, Math.ceil(viewR) + 1), sy1 = Math.min(sc.height, Math.ceil(viewB) + 1);
      const sw = sx1 - sx0, sh = sy1 - sy0;
      if (sw > 0 && sh > 0) c.drawImage(g, sx0, sy0, sw, sh, sx0, sy0, sw, sh);
    } else {
      c.drawImage(g, 0, 0, sc.width, sc.height);
    }

    // water shimmer (culled + zero string allocation)
    if (sc.water.length > 0) {
      c.fillStyle = "#ffffff";
      for (let wi = 0; wi < sc.water.length; wi++) {
        const wrect = sc.water[wi];
        const wx = wrect[0], wy = wrect[1], ww = wrect[2], wh = wrect[3];
        if (wx + ww < viewL || wx > viewR || wy + wh < viewT || wy > viewB) continue;
        const n = Math.max(8, Math.floor((ww * wh) / 900));
        for (let i = 0; i < n; i++) {
          const base = this.t * 0.8 + i * 0.618;
          const cyc = Math.floor(base), ph = base - cyc, a = Math.sin(ph * Math.PI);
          const u = (i * 0.381966 + cyc * 0.137) % 1, v = (i * 0.7236 + cyc * 0.291) % 1;
          const rx = Math.round(wx + 4 + u * (ww - 8)), ry = Math.round(wy + 4 + v * (wh - 8));
          if (rx < viewL - 4 || rx > viewR + 4 || ry < viewT - 4 || ry > viewB + 4) continue;
          c.globalAlpha = 0.8 * a;
          c.fillRect(rx, ry, a > 0.6 ? 3 : 2, 1);
        }
      }
      c.globalAlpha = 1;
    }
    if (this.marker) {
      this.marker.t += 1 / 60; const r = 5 + Math.sin(this.marker.t * 8) * 1.5;
      c.strokeStyle = "rgba(114,230,244,0.95)"; c.lineWidth = 1;
      c.beginPath(); c.ellipse(Math.round(this.marker.x), Math.round(this.marker.y), r + 3, (r + 3) * 0.5, 0, 0, Math.PI * 2); c.stroke();
    }
    // bobber
    if (this.bobber) {
      const b = this.bobber; b.t += 1 / 60;
      const dip = b.bite ? (Math.floor(this.t * 10) % 2) * 2 : Math.round(Math.sin(this.t * 3));
      c.strokeStyle = "rgba(255,255,255,0.55)"; c.beginPath(); c.moveTo(Math.round(p.x + (p.dir === "left" ? -20 : p.dir === "right" ? 20 : 6)), Math.round(p.y - 46)); c.lineTo(b.x, b.y - 3 + dip); c.stroke();
      c.strokeStyle = "#ffffff"; c.globalAlpha = 0.5 + 0.3 * Math.sin(this.t * 4);
      c.beginPath(); c.ellipse(b.x, b.y + 1, 6 + (b.t * 4) % 4, 2 + ((b.t * 4) % 4) / 2, 0, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 1;
      c.fillStyle = "#20182e"; c.fillRect(b.x - 3, b.y - 6 + dip, 6, 7);
      c.fillStyle = "#e84e42"; c.fillRect(b.x - 2, b.y - 5 + dip, 4, 3);
      c.fillStyle = "#ffffff"; c.fillRect(b.x - 2, b.y - 2 + dip, 4, 2);
    }

    if (this.worldHook) { c.save(); this.worldHook(c, this); c.restore(); }
    // y-sorted world (tight viewport culling + pooled draw entries + zero-alloc stable sort)
    this.drawCount = 0;
    const objs = sc.objects;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.id && this.hidden.has(o.id)) continue;
      const s = sc.sprites[(o.id && this.swaps[o.id]) || o.s] ?? sc.sprites[o.s];
      if (s) {
        const ox = o.x - s.ax, oy = o.y - s.ay;
        if (ox + s.w + 2 < viewL || ox - 2 > viewR || oy + s.h < viewT || oy > viewB) continue;
      } else if (o.x < viewL - 256 || o.x > viewR + 256 || o.y < viewT - 60 || o.y > viewB + 256) continue;
      this.pushDraw(o.sort, 0, o, null, null, false);
    }
    const aMarginX = 48 * k0;
    const aMinX = viewL - aMarginX, aMaxX = viewR + aMarginX;
    const aMinY = viewT - 12 * k0, aMaxY = viewB + 72 * k0;
    const npcs = this.npcs;
    for (let i = 0; i < npcs.length; i++) {
      const a = npcs[i];
      if (a.x >= aMinX && a.x <= aMaxX && a.y >= aMinY && a.y <= aMaxY) this.pushDraw(a.y, 1, null, a, null, false);
    }
    if (p.x >= aMinX && p.x <= aMaxX && p.y >= aMinY && p.y <= aMaxY) this.pushDraw(p.y, 1, null, p, null, false);
    const fxList = sc.fx;
    if (fxList) {
      for (let i = 0; i < fxList.length; i++) {
        const f = fxList[i];
        if (f.x + f.rx + 24 < viewL || f.x - f.rx - 24 > viewR || f.y + f.ry + 24 < viewT || f.top - 40 > viewB) continue;
        this.pushDraw(f.sort - 0.5, 2, null, null, f, false);
        this.pushDraw(f.sort + 0.5, 2, null, null, f, true);
      }
    }
    sortDrawItems(this.drawPool, this.drawScratch, this.drawCount);
    for (let i = 0; i < this.drawCount; i++) {
      const d = this.drawPool[i];
      if (d.kind === 0) {
        const o = d.o!;
        let name = (o.id && this.swaps[o.id]) || o.s;
        if (o.fr && !(o.id && this.swaps[o.id])) name = o.s + "_" + (Math.floor(this.t * (o.fps ?? 8) + o.x * 0.013) % o.fr);
        const s = sc.sprites[name] ?? sc.sprites[o.s]; const im = this.sprites[name] ?? this.sprites[o.s];
        if (!im || !s) continue;
        const X = Math.round(o.x - s.ax), Y = Math.round(o.y - s.ay);
        if (o.sw && o.sw < s.h) {
          // canopy sway: the top part shifts by one pixel on a slow wave, each object on its own phase
          const dx = Math.round(Math.sin(this.t * 1.1 + o.x * 0.021 + o.y * 0.013) * 1.15);
          c.drawImage(im, 0, o.sw, s.w, s.h - o.sw, X, Y + o.sw, s.w, s.h - o.sw);
          c.drawImage(im, 0, 0, s.w, o.sw, X + dx, Y, s.w, o.sw);
        } else c.drawImage(im, X, Y);
      } else if (d.kind === 2) {
        this.drawFountain(d.f!, d.front);
      } else {
        this.drawActor(d.a!);
      }
    }
    this.drawAmbient(vw, vh);
    // player silhouette when hidden behind tall sprites
    if (objs.length > 0) {
      c.globalAlpha = 0.3;
      for (let i = 0; i < objs.length; i++) {
        const o = objs[i];
        if (o.sort <= p.y || (o.id && this.hidden.has(o.id))) continue;
        const s = sc.sprites[o.s]; const ox = o.x - s.ax, oy = o.y - s.ay;
        if (p.x > ox + 8 && p.x < ox + s.w - 8 && p.y - 46 * k0 > oy && p.y - 10 < o.y && o.sort - p.y < 200) { this.drawActor(p); break; }
      }
      c.globalAlpha = 1;
    }
    // particles (culled + zero string allocation)
    if (this.particles.length > 0) {
      for (let i = 0; i < this.particles.length; i++) {
        const q = this.particles[i];
        const pad = q.kind === "ring" ? 4 + q.life * 30 + 2 : q.s + 4;
        if (q.x + pad < viewL || q.x - pad > viewR || q.y + pad < viewT || q.y - pad > viewB) continue;
        const a = 1 - q.life / q.max;
        if (q.kind === "ring") {
          c.globalAlpha = Math.max(0, a); c.strokeStyle = "#ffffff";
          c.beginPath(); c.ellipse(q.x, q.y, 4 + q.life * 30, 2 + q.life * 12, 0, 0, Math.PI * 2); c.stroke();
          continue;
        }
        c.globalAlpha = Math.min(1, a * 1.4); c.fillStyle = q.c;
        const qx = Math.round(q.x), qy = Math.round(q.y);
        if (q.kind === "spark") { c.fillRect(qx, qy - 1, 1, 3); c.fillRect(qx - 1, qy, 3, 1); }
        else c.fillRect(qx, qy, q.s, q.s);
      }
      c.globalAlpha = 1;
    }
    // ambient crystal glints near crystal lights (culled + zero string allocation)
    if (sc.lights.length > 0) {
      let glintOn = false;
      for (let li = 0; li < sc.lights.length; li++) {
        const l = sc.lights[li];
        if (l[3] !== "crystal") continue;
        const lx = l[0], ly = l[1], r = l[2];
        if (lx + r < viewL || lx - r > viewR || ly + r < viewT || ly - r > viewB) continue;
        if (!glintOn) { c.fillStyle = "#ffffff"; glintOn = true; }
        for (let i = 0; i < 3; i++) {
          const base = this.t * 0.7 + i * 0.33;
          const ph = (base + lx * 0.001) % 1, a = Math.sin(ph * Math.PI);
          const step = Math.floor(base);
          const gx = Math.round(lx + Math.sin(i * 2.1 + step) * r * 0.5), gy = Math.round(ly + Math.cos(i * 1.7 + step) * r * 0.35);
          c.globalAlpha = a; c.fillRect(gx, gy - 1, 1, 3); c.fillRect(gx - 1, gy, 3, 1);
        }
      }
      if (glintOn) c.globalAlpha = 1;
    }

    // screen space: soft glow for crystals and forges (cached offscreen radial glow sprites)
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (sc.lights.length > 0) {
      c.globalCompositeOperation = "lighter";
      c.imageSmoothingEnabled = true;
      for (let li = 0; li < sc.lights.length; li++) {
        const l = sc.lights[li];
        const lx = l[0], ly = l[1], r = l[2], kind = l[3];
        const sx = (lx - this.camX) * Z, sy = (ly - this.camY) * Z, rr = r * Z;
        if (sx < -rr || sy < -rr || sx > cw + rr || sy > ch + rr) continue;
        const fl = kind === "forge" ? 0.8 + Math.sin(this.t * 9 + lx) * 0.1 + Math.sin(this.t * 23) * 0.06 : 0.85 + Math.sin(this.t * 1.6 + ly) * 0.15;
        c.globalAlpha = 0.22 * fl;
        c.drawImage(this.getGlowSprite(kind), sx - rr, sy - rr, rr * 2, rr * 2);
      }
      c.globalAlpha = 1;
      c.imageSmoothingEnabled = false;
      c.globalCompositeOperation = "source-over";
    }
    if (sc.indoor || sc.id === "mine") {
      if (!this.vignetteGrad || this.vigW !== cw || this.vigH !== ch || this.vigScene !== sc.id) {
        const vg = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.4, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
        vg.addColorStop(0, "rgba(16,12,30,0)"); vg.addColorStop(1, sc.id === "mine" ? "rgba(16,12,30,0.3)" : "rgba(16,12,30,0.22)");
        this.vignetteGrad = vg; this.vigW = cw; this.vigH = ch; this.vigScene = sc.id;
      }
      c.fillStyle = this.vignetteGrad; c.fillRect(0, 0, cw, ch);
    }

    // screen space crisp text: name tags, hp bars and floaters
    const D = this.dpr;
    c.textAlign = "center"; c.textBaseline = "middle";
    if (this.tags) {
      c.font = this.tagFont;
      for (let i = 0; i < npcs.length; i++) this.drawNameTag(npcs[i], Z, D, cw, ch, k0);
      this.drawNameTag(p, Z, D, cw, ch, k0);
    }
    for (const key in this.bars) {
      const b = this.bars[key];
      const sx = Math.round((b.x - this.camX) * Z), sy = Math.round((b.y - this.camY) * Z), w = 34 * D, hgt = 6 * D;
      if (sx < -w || sy < -hgt - D || sx > cw + w || sy > ch + D) continue;
      c.fillStyle = "#20182e"; c.fillRect(sx - w / 2 - D, sy - D, w + 2 * D, hgt + 2 * D);
      c.fillStyle = "#3b2f52"; c.fillRect(sx - w / 2, sy, w, hgt);
      c.fillStyle = b.v > 0.5 ? "#72e6f4" : b.v > 0.25 ? "#f6c548" : "#e84e42"; c.fillRect(sx - w / 2, sy, Math.round(w * Math.max(0, b.v)), hgt);
    }
    if (this.floaters.length > 0) {
      c.font = this.floaterFont;
      for (let i = 0; i < this.floaters.length; i++) {
        const f = this.floaters[i];
        const sx = Math.round((f.x - this.camX) * Z), sy = Math.round((f.y - this.camY) * Z - f.t * 34 * D);
        if (sx < -120 * D || sy < -30 * D || sx > cw + 120 * D || sy > ch + 30 * D) continue;
        const a = Math.min(1, (1.4 - f.t) * 2);
        c.globalAlpha = a; c.fillStyle = "#20182e"; c.fillText(f.text, sx + D, sy + D); c.fillStyle = f.c; c.fillText(f.text, sx, sy);
      }
      c.globalAlpha = 1;
    }
    if (this.perf) this.perf.draw(c, cw, ch, D);
  }
  /** Pixel ellipse outline drawn as single pixels so it stays crisp at any zoom. */
  pxRing(x: number, y: number, rx: number, ry: number, n: number) {
    const c = this.ctx;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 1, 1); }
  }
  /** Fountain jets arcing from the crystal into the pool, landing ripples, splashes and crystal sparkles. */
  drawFountain(f: FountainFx, front: boolean) {
    const c = this.ctx, t = this.t, N = 8;
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2 + 0.2, sn = Math.sin(a);
      if ((sn >= 0) !== front) continue;
      const sx = f.bx + Math.cos(a) * 11, sy = f.by - 20 + sn * 3;
      const ex = f.x + Math.cos(a) * f.rx * 0.74, ey = f.y + sn * f.ry * 0.66;
      const H = 30 + (j % 3) * 5, M = 16;
      for (let d = 0; d < M; d++) {
        const u = (t * 0.7 + d / M + j * 0.13) % 1;
        const px = Math.round(sx + (ex - sx) * u), py = Math.round(sy + (ey - sy) * u - 4 * H * u * (1 - u));
        if (d % 4 === 0) { c.fillStyle = "#1f7ca6"; c.fillRect(px - 2, py - 1, 6, 5); c.fillStyle = "#72e6f4"; c.fillRect(px - 1, py, 4, 3); c.fillStyle = "#ffffff"; c.fillRect(px, py, 2, 1); }
        else { c.fillStyle = "#3aa6d6"; c.fillRect(px - 1, py, 4, 3); c.fillStyle = d % 2 ? "#d4fcff" : "#a8f4ff"; c.fillRect(px, py, 2, 2); }
        if (u > 0.92) { c.fillStyle = "#ffffff"; const k = (u - 0.92) * 12.5; c.fillRect(Math.round(ex - 3 - k * 3), Math.round(ey - 2 - k * 5 + k * k * 4), 1, 1); c.fillRect(Math.round(ex + 3 + k * 3), Math.round(ey - 3 - k * 6 + k * k * 5), 1, 1); }
      }
    }
    // solid arcing streams under the droplets so each jet reads as flowing water on a phone
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2 + 0.2, sn = Math.sin(a);
      if ((sn >= 0) !== front) continue;
      const sx = f.bx + Math.cos(a) * 11, sy = f.by - 20 + sn * 3;
      const ex = f.x + Math.cos(a) * f.rx * 0.74, ey = f.y + sn * f.ry * 0.66;
      const H = 30 + (j % 3) * 5;
      for (let d = 0; d <= 24; d++) {
        const u = d / 24;
        const px = Math.round(sx + (ex - sx) * u), py = Math.round(sy + (ey - sy) * u - 4 * H * u * (1 - u));
        c.fillStyle = "rgba(58,166,214,0.55)"; c.fillRect(px - 1, py, 3, 2);
        c.fillStyle = "rgba(168,244,255,0.7)"; c.fillRect(px, py, 1, 1);
      }
      // splash crown at the landing point
      const k = (t * 2.2 + j * 0.3) % 1;
      c.fillStyle = "#ffffff"; c.globalAlpha = 0.9 - k * 0.5;
      c.fillRect(Math.round(ex - 3), Math.round(ey - 2 - k * 3), 1, 2); c.fillRect(Math.round(ex + 3), Math.round(ey - 3 - k * 3), 1, 2); c.fillRect(Math.round(ex), Math.round(ey - 4 - k * 2), 2, 1);
      c.globalAlpha = 1;
    }
    if (front) {
      // central plume rising from the crystal tip and falling back as glittering spray
      for (let d = 0; d < 10; d++) {
        const u = (t * 0.9 + d / 10) % 1, side = d % 2 ? 1 : -1;
        const px = Math.round((f.cx0 + f.cx1) / 2 + side * u * 14), py = Math.round(f.top + 4 - 22 * u * (1 - u) * 4 + u * 16);
        c.fillStyle = "#3aa6d6"; c.fillRect(px - 1, py, 4, 3); c.fillStyle = u < 0.5 ? "#ffffff" : "#d4fcff"; c.fillRect(px, py, 2, 2);
      }
    }
    if (!front) return;
    // ripple rings where the jets land
    c.fillStyle = "#ffffff";
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2 + 0.2, sn = Math.sin(a);
      if (sn < 0 && Math.abs(Math.cos(a)) < 0.45) continue;
      const ex = f.x + Math.cos(a) * f.rx * 0.74, ey = f.y + sn * f.ry * 0.66;
      const ph = (t * 1.1 + j * 0.37) % 1, r = 2 + Math.floor(ph * 8);
      c.globalAlpha = 0.95 * (1 - ph);
      this.pxRing(ex, ey + 1, r, Math.max(1, r * 0.4), 10 + r * 2);
    }
    c.globalAlpha = 1;
    // sparkles on the crystal
    c.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i++) {
      const k = Math.floor(t * 0.9 + i * 0.25), fr = Math.floor(((t * 0.9 + i * 0.25) % 1) * 12);
      const arm = SPARKLE_ARMS[fr];
      if (!arm) continue;
      const gx = Math.round(f.cx0 + ((k * 7 + i * 13) % 11) / 10 * (f.cx1 - f.cx0)), gy = Math.round(f.top + 10 + ((k * 5 + i * 3) % 9) / 8 * (f.by - f.top - 26));
      c.fillRect(gx, gy - arm, 1, arm * 2 + 1); c.fillRect(gx - arm, gy, arm * 2 + 1, 1);
    }
  }
  /** Butterflies over the lawns and small flocks of birds crossing the view, all stateless functions of time. */
  drawAmbient(vw: number, vh: number) {
    const c = this.ctx, t = this.t, am = this.scene.ambient; if (!am) return;
    const bflies = am.butterflies;
    if (bflies) {
      for (let i = 0; i < bflies.length; i++) {
        const hx = bflies[i][0], hy = bflies[i][1];
        const x = Math.round(hx + Math.sin(t * 0.6 + i * 1.3) * 38 + Math.sin(t * 1.7 + i) * 9);
        const base = hy + Math.cos(t * 0.8 + i * 2.1) * 20, lift = 14 + Math.sin(t * 2.2 + i * 0.5) * 4, y = Math.round(base - lift);
        if (x < this.camX - 20 || x > this.camX + vw + 20 || y < this.camY - 20 || y > this.camY + vh + 30) continue;
        c.fillStyle = "rgba(24,22,48,0.25)"; c.fillRect(x - 1, Math.round(base), 3, 1);
        const open = Math.floor(t * 11 + i * 0.7) % 2 === 0;
        c.fillStyle = "#20182e"; c.fillRect(x, y - 1, 1, 3);
        c.fillStyle = BUTTERFLY_COLS[i % BUTTERFLY_COLS.length];
        if (open) { c.fillRect(x - 2, y - 2, 2, 2); c.fillRect(x + 1, y - 2, 2, 2); c.fillRect(x - 1, y, 1, 1); c.fillRect(x + 1, y, 1, 1); }
        else { c.fillRect(x - 1, y - 3, 1, 2); c.fillRect(x + 1, y - 3, 1, 2); }
      }
    }
    if (!am.birds) return;
    const P = 12;
    for (let fl = 0; fl < 2; fl++) {
      const ph = (t + fl * 6.3) / P, k = Math.floor(ph), u = ph - k;
      if (u > 0.6) continue;
      const v = u / 0.6, dir = (k + fl) % 2 === 0 ? 1 : -1;
      const hsh = ((k * 9301 + fl * 49297) % 233280) / 233280;
      const x0 = dir > 0 ? this.camX - 40 + v * (vw + 80) : this.camX + vw + 40 - v * (vw + 80);
      const y0 = this.camY + vh * (0.15 + hsh * 0.45);
      for (let b = 0; b < 3; b++) {
        const bx = Math.round(x0 - dir * b * 11), by = Math.round(y0 + (b === 0 ? 0 : b === 1 ? -6 : 6) + Math.sin(v * 7 + b) * 2);
        const up = Math.floor(t * 8 + b) % 2 === 0;
        c.fillStyle = "rgba(24,22,48,0.18)"; c.fillRect(bx - 2, by + 64, 4, 1);
        c.fillStyle = "#20182e";
        c.fillRect(bx - 1, by, 3, 1);
        if (up) { c.fillRect(bx - 3, by - 1, 2, 1); c.fillRect(bx + 2, by - 1, 2, 1); }
        else { c.fillRect(bx - 3, by + 1, 2, 1); c.fillRect(bx + 2, by + 1, 2, 1); }
      }
    }
  }
  /** Screen rect of the prompt pill, or null when hidden. React draws the pill so it can be tapped. */
  promptRect(): { x: number; y: number } | null {
    if (!this.prompt || this.paused || this.action) return null;
    const p = this.player;
    return { x: (p.x - this.camX) * this.zoom, y: (p.y + 10 - this.camY) * this.zoom };
  }
  worldToScreen(x: number, y: number) { return [(x - this.camX) * this.zoom, (y - this.camY) * this.zoom] as [number, number]; }
  round(x: number, y: number, w: number, h: number, r: number) {
    const c = this.ctx; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  start() {
    const loop = (ts: number) => {
      const dt = Math.min(0.05, this.last ? (ts - this.last) / 1000 : 0.016); this.last = ts;
      if (this.scene && this.player) {
        if (this.perf) this.perf.record(ts);
        this.update(dt);
        this.render();
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    if (this.perf) this.perf.resetClock();
  }
}
