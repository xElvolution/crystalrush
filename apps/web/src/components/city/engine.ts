/* Crystal Hollow city engine: canvas renderer, movement, collisions, y-sorting, lights and town folk. */

export type Rect = [number, number, number, number];
export interface SpriteInfo { w: number; h: number; ax: number; ay: number }
export interface MapObject { s: string; x: number; y: number; sort: number }
export interface Interact { id: string; kind: string; prompt: string; title?: string; x: number; y: number; w: number; h: number }
export interface Zone { name: string; x: number; y: number; w: number; h: number }
export interface NpcDef { name: string; sheet: string; route: [number, number][]; idle?: number }
export interface CityMap {
  width: number; height: number; city: string; spawn: [number, number];
  sprites: Record<string, SpriteInfo>; objects: MapObject[]; colliders: Rect[]; interact: Interact[];
  lights: [number, number, number, string][]; smoke: [number, number][]; water: Rect[]; zones: Zone[]; npcs: NpcDef[];
}

export interface HudState {
  zone: string; tileX: number; tileY: number; prompt: Interact | null; online: number;
}

const BASE = "/city/";
const DIRS = { down: 0, left: 1, up: 2, right: 3 } as const;
type Dir = keyof typeof DIRS;
const FEET_W = 14, FEET_H = 6, CELL = 16, SPEED = 96;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(src)); im.src = src; });
}

interface Actor {
  name: string; sheet: HTMLImageElement; x: number; y: number; dir: Dir; moving: boolean; anim: number;
  path: [number, number][]; route?: [number, number][]; routeIdx: number; idle: number; idleFor: number; isPlayer?: boolean;
}

export interface EngineOptions {
  onHud: (h: HudState) => void;
  onInteract: (i: Interact) => void;
  at?: [number, number] | null; zoom?: number; face?: Dir | null; tags?: boolean;
}

export class CityEngine {
  map!: CityMap;
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  ground!: HTMLImageElement; sprites: Record<string, HTMLImageElement> = {};
  player!: Actor; npcs: Actor[] = [];
  keys = new Set<string>();
  zoom = 2; camX = 0; camY = 0; t = 0; last = 0; raf = 0;
  grid!: Uint8Array; gw = 0; gh = 0;
  prompt: Interact | null = null; pendingInteract: Interact | null = null;
  smoke: { x: number; y: number; vx: number; life: number; max: number; r: number }[] = [];
  marker: { x: number; y: number; t: number } | null = null;
  opts: EngineOptions; paused = false; lastHud = "";

  constructor(canvas: HTMLCanvasElement, opts: EngineOptions) {
    this.canvas = canvas; this.opts = opts;
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("no 2d context");
    this.ctx = ctx;
    if (opts.zoom) this.zoom = opts.zoom;
  }

  async load() {
    this.map = await (await fetch(BASE + "map.json")).json();
    const names = Object.keys(this.map.sprites);
    const sheets = Array.from(new Set(["player", ...this.map.npcs.map((n) => n.sheet)]));
    const [ground, ...rest] = await Promise.all([
      loadImage(BASE + "ground.png"),
      ...names.map((n) => loadImage(BASE + "sprites/" + n + ".png")),
      ...sheets.map((n) => loadImage(BASE + "chars/" + n + ".png")),
    ]);
    this.ground = ground;
    names.forEach((n, i) => (this.sprites[n] = rest[i]));
    const sheetImg: Record<string, HTMLImageElement> = {};
    sheets.forEach((n, i) => (sheetImg[n] = rest[names.length + i]));
    this.buildGrid();
    const [sx, sy] = this.opts.at ?? this.map.spawn;
    this.player = { name: "You", sheet: sheetImg.player, x: sx, y: sy, dir: this.opts.face ?? "down", moving: false, anim: 0, path: [], routeIdx: 0, idle: 0, idleFor: 0, isPlayer: true };
    this.npcs = this.map.npcs.map((n, i) => ({
      name: n.name, sheet: sheetImg[n.sheet], x: n.route[0][0], y: n.route[0][1], dir: "down" as Dir, moving: false,
      anim: i * 0.37, path: [], route: n.route, routeIdx: 0, idle: (i % 3) * 0.8, idleFor: n.idle ?? 1.6,
    }));
  }

  // ---------------------------------------------------------------- collision
  hits(x: number, y: number) {
    const l = x - FEET_W / 2, t = y - FEET_H, r = l + FEET_W, b = y;
    for (const c of this.map.colliders) {
      if (l < c[0] + c[2] && r > c[0] && t < c[1] + c[3] && b > c[1]) return true;
    }
    return false;
  }
  buildGrid() {
    this.gw = Math.ceil(this.map.width / CELL); this.gh = Math.ceil(this.map.height / CELL);
    this.grid = new Uint8Array(this.gw * this.gh);
    for (let j = 0; j < this.gh; j++) for (let i = 0; i < this.gw; i++) {
      this.grid[j * this.gw + i] = this.hits(i * CELL + CELL / 2, j * CELL + CELL / 2 + 3) ? 1 : 0;
    }
  }
  nearestFree(ci: number, cj: number): [number, number] | null {
    for (let r = 0; r < 12; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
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
    const W = this.gw, N = W * this.gh, start = s[1] * W + s[0], goal = g[1] * W + g[0];
    const gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const open: number[] = [start]; const f = new Float32Array(N).fill(Infinity);
    gs[start] = 0; f[start] = 0;
    const h = (k: number) => { const dx = Math.abs((k % W) - g[0]), dy = Math.abs(Math.floor(k / W) - g[1]); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    let it = 0;
    while (open.length && it++ < 40000) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
      const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (cur === goal) break;
      if (closed[cur]) continue; closed[cur] = 1;
      const ci = cur % W, cj = Math.floor(cur / W);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= this.gh) continue;
        const nk = nj * W + ni; if (this.grid[nk] || closed[nk]) continue;
        if (di && dj && (this.grid[cj * W + ni] || this.grid[nj * W + ci])) continue;
        const ng = gs[cur] + (di && dj ? 1.414 : 1);
        if (ng < gs[nk]) { gs[nk] = ng; from[nk] = cur; f[nk] = ng + h(nk); open.push(nk); }
      }
    }
    if (from[goal] === -1 && goal !== start) return [];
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
      let j = pts.length - 1;
      while (j > i && !this.clearLine(cx, cy, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); cx = pts[j][0]; cy = pts[j][1]; i = j + 1;
    }
    return out;
  }

  // ---------------------------------------------------------------- input
  key(code: string, down: boolean) { if (down) this.keys.add(code); else this.keys.delete(code); if (down && this.dirKeys()) { this.player.path = []; this.pendingInteract = null; this.marker = null; } }
  dirKeys() { const k = this.keys; return k.has("KeyW") || k.has("KeyA") || k.has("KeyS") || k.has("KeyD") || k.has("ArrowUp") || k.has("ArrowDown") || k.has("ArrowLeft") || k.has("ArrowRight"); }
  screenToWorld(px: number, py: number) { return [px / this.zoom + this.camX, py / this.zoom + this.camY] as [number, number]; }
  click(px: number, py: number) {
    const [wx, wy] = this.screenToWorld(px, py);
    let target: Interact | null = null;
    for (const it of this.map.interact) if (wx >= it.x - 6 && wx <= it.x + it.w + 6 && wy >= it.y - 6 && wy <= it.y + it.h + 6) target = it;
    if (!target) {   // clicking a building facade walks to its door
      for (const o of this.map.objects) {
        const s = this.map.sprites[o.s]; const L = o.x - s.ax, T = o.y - s.ay;
        if (wx >= L && wx <= L + s.w && wy >= T && wy <= o.y) {
          const it = this.map.interact.find((q) => q.x >= L - 8 && q.x <= L + s.w && Math.abs(q.y - o.y) < 6);
          if (it && (o.s.startsWith("house") || ["town_hall", "supermarket", "tool_shop", "quest_board"].includes(o.s))) target = it;
        }
      }
    }
    let tx = wx, ty = wy;
    if (target) { tx = target.x + target.w / 2; ty = target.y + Math.min(target.h - 2, 14); }
    this.player.path = this.findPath(this.player.x, this.player.y, tx, ty);
    this.pendingInteract = target;
    this.marker = { x: tx, y: ty, t: 0 };
  }
  interact() { if (this.prompt) this.opts.onInteract(this.prompt); }

  // ---------------------------------------------------------------- update
  moveActor(a: Actor, dx: number, dy: number, dt: number, collide: boolean) {
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) { a.moving = false; return; }
    const sp = (a.isPlayer ? SPEED : SPEED * 0.55) * dt;
    const vx = (dx / len) * sp, vy = (dy / len) * sp;
    if (Math.abs(dx) > Math.abs(dy) * 1.05) a.dir = dx < 0 ? "left" : "right"; else a.dir = dy < 0 ? "up" : "down";
    if (!collide) { a.x += vx; a.y += vy; }
    else {
      if (!this.hits(a.x + vx, a.y)) a.x += vx;
      if (!this.hits(a.x, a.y + vy)) a.y += vy;
    }
    a.moving = true; a.anim += dt * 8;
  }
  followPath(a: Actor, dt: number) {
    const p = a.path[0]; if (!p) { a.moving = false; return true; }
    const dx = p[0] - a.x, dy = p[1] - a.y, d = Math.hypot(dx, dy);
    const step = (a.isPlayer ? SPEED : SPEED * 0.55) * dt;
    if (d <= step) { a.x = p[0]; a.y = p[1]; a.path.shift(); a.moving = true; a.anim += dt * 8; return !a.path.length; }
    this.moveActor(a, dx, dy, dt, false);
    return false;
  }
  update(dt: number) {
    this.t += dt;
    const p = this.player, k = this.keys;
    if (!this.paused) {
      let dx = 0, dy = 0;
      if (k.has("KeyA") || k.has("ArrowLeft")) dx -= 1;
      if (k.has("KeyD") || k.has("ArrowRight")) dx += 1;
      if (k.has("KeyW") || k.has("ArrowUp")) dy -= 1;
      if (k.has("KeyS") || k.has("ArrowDown")) dy += 1;
      if (dx || dy) this.moveActor(p, dx, dy, dt, true);
      else if (p.path.length) {
        if (this.followPath(p, dt)) { this.marker = null; if (this.pendingInteract) { const it = this.pendingInteract; this.pendingInteract = null; this.opts.onInteract(it); } }
      } else p.moving = false;
    } else p.moving = false;
    p.x = Math.max(8, Math.min(this.map.width - 8, p.x)); p.y = Math.max(12, Math.min(this.map.height - 4, p.y));

    for (const n of this.npcs) {
      if (n.path.length) { this.followPath(n, dt); continue; }
      n.moving = false;
      if (n.idle > 0) { n.idle -= dt; continue; }
      if (!n.route || n.route.length < 2) { n.idle = 3; n.dir = (["down", "left", "right", "down"] as Dir[])[Math.floor(this.t / 3) % 4]; continue; }
      n.routeIdx = (n.routeIdx + 1) % n.route.length;
      const [tx, ty] = n.route[n.routeIdx];
      n.path = this.findPath(n.x, n.y, tx, ty);
      n.idle = n.idleFor * (0.6 + ((n.routeIdx * 37) % 10) / 12);
    }

    // prompt
    this.prompt = null;
    for (const it of this.map.interact) {
      if (p.x >= it.x - 4 && p.x <= it.x + it.w + 4 && p.y >= it.y - 4 && p.y <= it.y + it.h + 6) { this.prompt = it; break; }
    }
    // smoke
    for (const s of this.map.smoke) if (Math.random() < dt * 3) this.smoke.push({ x: s[0] + (Math.random() - 0.5) * 4, y: s[1], vx: 4 + Math.random() * 4, life: 0, max: 2.4 + Math.random(), r: 3 });
    for (const s of this.smoke) { s.life += dt; s.y -= dt * 14; s.x += s.vx * dt; s.r += dt * 3; }
    this.smoke = this.smoke.filter((s) => s.life < s.max);

    const zone = this.map.zones.find((z) => p.x >= z.x && p.x < z.x + z.w && p.y >= z.y && p.y < z.y + z.h)?.name ?? "Old Forest Edge";
    const hud: HudState = { zone, tileX: Math.floor(p.x / 32), tileY: Math.floor(p.y / 32), prompt: this.prompt, online: this.npcs.length + 1 };
    const key = hud.zone + hud.tileX + "," + hud.tileY + (hud.prompt?.id ?? "");
    if (key !== this.lastHud) { this.lastHud = key; this.opts.onHud(hud); }
  }

  // ---------------------------------------------------------------- render
  resize(w: number, h: number) { this.canvas.width = w; this.canvas.height = h; }
  frameOf(a: Actor) { return a.moving ? Math.floor(a.anim) % 4 : 1; }
  drawActor(a: Actor) {
    const c = this.ctx, x = Math.round(a.x), y = Math.round(a.y);
    c.fillStyle = "rgba(34,28,58,0.30)";
    c.beginPath(); c.ellipse(x + 1, y - 1, 11, 4, 0, 0, Math.PI * 2); c.fill();
    c.drawImage(a.sheet, DIRS[a.dir] * 64, this.frameOf(a) * 64, 64, 64, x - 32, y - 61, 64, 64);
  }
  render() {
    const c = this.ctx, Z = this.zoom, cw = this.canvas.width, ch = this.canvas.height;
    const vw = cw / Z, vh = ch / Z, m = this.map, p = this.player;
    let cx = p.x - vw / 2, cy = p.y - 24 - vh / 2;
    cx = vw >= m.width ? (m.width - vw) / 2 : Math.max(0, Math.min(m.width - vw, cx));
    cy = vh >= m.height ? (m.height - vh) / 2 : Math.max(0, Math.min(m.height - vh, cy));
    this.camX = Math.round(cx * Z) / Z; this.camY = Math.round(cy * Z) / Z;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = "#24402c"; c.fillRect(0, 0, cw, ch);
    c.setTransform(Z, 0, 0, Z, -Math.round(this.camX * Z), -Math.round(this.camY * Z));
    c.drawImage(this.ground, 0, 0);

    // water shimmer
    for (const [wx, wy, ww, wh] of m.water) {
      for (let i = 0; i < 26; i++) {
        const ph = (this.t * 0.9 + i * 0.618) % 1; const a = Math.sin(ph * Math.PI);
        const u = ((i * 0.381966 + Math.floor(this.t * 0.9 + i * 0.618) * 0.137) % 1), v = ((i * 0.7236 + Math.floor(this.t * 0.9 + i * 0.618) * 0.291) % 1);
        const ex = (u - 0.5) * 2, ey = (v - 0.5) * 2; if (ex * ex + ey * ey > 0.8 || (Math.abs(ex) < 0.32 && ey < 0.3)) continue;
        c.fillStyle = "rgba(255,255,255," + (0.85 * a).toFixed(2) + ")";
        c.fillRect(Math.round(wx + ww / 2 + ex * ww / 2), Math.round(wy + wh / 2 + ey * wh / 2), a > 0.6 ? 2 : 1, 1);
      }
    }
    // click marker
    if (this.marker) {
      this.marker.t += 1 / 60; const r = 5 + Math.sin(this.marker.t * 8) * 1.5;
      c.strokeStyle = "rgba(255,226,140,0.9)"; c.lineWidth = 1;
      c.beginPath(); c.ellipse(Math.round(this.marker.x), Math.round(this.marker.y), r + 3, (r + 3) * 0.5, 0, 0, Math.PI * 2); c.stroke();
    }

    // y-sorted world
    const L = this.camX - 480, R = this.camX + vw + 480, T = this.camY - 40, B = this.camY + vh + 480;
    type D = { y: number; o?: MapObject; a?: Actor };
    const list: D[] = [];
    for (const o of m.objects) if (o.x > L && o.x < R && o.y > T && o.y < B) list.push({ y: o.sort, o });
    for (const a of [...this.npcs, p]) list.push({ y: a.y, a });
    list.sort((u, v) => u.y - v.y);
    for (const d of list) {
      if (d.o) { const s = m.sprites[d.o.s]; c.drawImage(this.sprites[d.o.s], Math.round(d.o.x - s.ax), Math.round(d.o.y - s.ay)); }
      else if (d.a) this.drawActor(d.a);
    }
    // player silhouette when hidden behind tall sprites
    c.globalAlpha = 0.28;
    for (const o of m.objects) {
      if (o.sort <= p.y) continue;
      const s = m.sprites[o.s]; const ox = o.x - s.ax, oy = o.y - s.ay;
      if (p.x > ox + 8 && p.x < ox + s.w - 8 && p.y - 50 > oy && p.y - 10 < o.y && o.sort - p.y < 140) { this.drawActor(p); break; }
    }
    c.globalAlpha = 1;
    // smoke
    for (const s of this.smoke) {
      const a = Math.min(1, s.life * 2) * (1 - s.life / s.max) * 0.55;
      c.fillStyle = "rgba(226,222,232," + a.toFixed(3) + ")";
      c.beginPath(); c.arc(Math.round(s.x), Math.round(s.y), s.r, 0, Math.PI * 2); c.fill();
    }

    // sunrise grade
    c.setTransform(1, 0, 0, 1, 0, 0);
    const g = c.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, "rgba(255,196,120,0.16)"); g.addColorStop(0.55, "rgba(255,226,180,0.04)"); g.addColorStop(1, "rgba(60,90,160,0.12)");
    c.globalCompositeOperation = "soft-light"; c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    // lights
    c.globalCompositeOperation = "lighter";
    for (const [lx, ly, r, kind] of m.lights) {
      const sx = (lx - this.camX) * Z, sy = (ly - this.camY) * Z, rr = r * Z;
      if (sx < -rr || sy < -rr || sx > cw + rr || sy > ch + rr) continue;
      const fl = kind === "forge" ? 0.82 + Math.sin(this.t * 9 + lx) * 0.1 + Math.sin(this.t * 23) * 0.06 : kind === "crystal" ? 0.85 + Math.sin(this.t * 1.6 + ly) * 0.15 : 0.92 + Math.sin(this.t * 3 + lx * 0.1) * 0.05;
      const col = kind === "crystal" ? "110,236,255" : kind === "forge" ? "255,128,48" : "255,196,112";
      const gr = c.createRadialGradient(sx, sy, 0, sx, sy, rr);
      gr.addColorStop(0, "rgba(" + col + "," + (0.34 * fl).toFixed(3) + ")"); gr.addColorStop(0.45, "rgba(" + col + "," + (0.12 * fl).toFixed(3) + ")"); gr.addColorStop(1, "rgba(" + col + ",0)");
      c.fillStyle = gr; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    c.globalCompositeOperation = "source-over";
    // vignette
    const vg = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.45, cw / 2, ch / 2, Math.max(cw, ch) * 0.78);
    vg.addColorStop(0, "rgba(10,20,30,0)"); vg.addColorStop(1, "rgba(10,20,30,0.32)");
    c.fillStyle = vg; c.fillRect(0, 0, cw, ch);

    // name tags (screen space, crisp)
    if (this.opts.tags !== false) {
      c.font = "600 12px ui-sans-serif, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      for (const a of this.npcs) {
        const sx = Math.round((a.x - this.camX) * Z), sy = Math.round((a.y - 66 - this.camY) * Z);
        if (sx < -50 || sy < -20 || sx > cw + 50 || sy > ch + 20) continue;
        const w = c.measureText(a.name).width + 12;
        c.fillStyle = "rgba(10,32,36,0.62)"; this.round(sx - w / 2, sy - 9, w, 18, 9); c.fill();
        c.fillStyle = "#e9fff9"; c.fillText(a.name, sx, sy + 1);
      }
    }
    this.drawPrompt();
  }
  drawPrompt() {
    if (!this.prompt || this.paused) return;
    const c = this.ctx, [sx, sy] = this.promptScreen();
    c.font = "600 14px ui-sans-serif, system-ui, sans-serif"; c.textAlign = "left"; c.textBaseline = "middle";
    const label = this.prompt.prompt, tw = c.measureText(label).width, w = tw + 46, h = 30;
    const cw = this.canvas.width;
    const x = Math.round(Math.max(12, Math.min(cw - w - 12, sx - w / 2))), y = Math.round(Math.max(12, sy - h - Math.sin(this.t * 4) * 2));
    c.fillStyle = "rgba(8,30,34,0.78)"; this.round(x, y, w, h, 10); c.fill();
    c.strokeStyle = "rgba(244,200,96,0.85)"; c.lineWidth = 1.5; this.round(x + 0.5, y + 0.5, w - 1, h - 1, 10); c.stroke();
    c.fillStyle = "#f4c860"; this.round(x + 7, y + 6, 20, 18, 5); c.fill();
    c.fillStyle = "#1a2a22"; c.font = "800 12px ui-sans-serif, system-ui, sans-serif"; c.textAlign = "center"; c.fillText("E", x + 17, y + 15.5);
    c.fillStyle = "#f2fff9"; c.font = "600 14px ui-sans-serif, system-ui, sans-serif"; c.textAlign = "left"; c.fillText(label, x + 35, y + 15.5);
    c.fillStyle = "rgba(8,30,34,0.78)"; const ax = Math.max(x + 14, Math.min(x + w - 14, sx)); c.beginPath(); c.moveTo(ax - 6, y + h); c.lineTo(ax + 6, y + h); c.lineTo(ax, y + h + 6); c.closePath(); c.fill();
  }
  round(x: number, y: number, w: number, h: number, r: number) {
    const c = this.ctx; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  promptScreen() {
    const p = this.player; return [(p.x - this.camX) * this.zoom, (p.y - 70 - this.camY) * this.zoom] as [number, number];
  }
  start() {
    const loop = (ts: number) => {
      const dt = Math.min(0.05, this.last ? (ts - this.last) / 1000 : 0.016); this.last = ts;
      this.update(dt); this.render(); this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); }
}
