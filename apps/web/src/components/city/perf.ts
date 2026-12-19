/* Opt-in (?perf=1) frame-time sampler and corner overlay.
   Zero cost when ?perf=1 is absent: CityEngine skips creating PerfSampler entirely. */

const BUFFER_SIZE = 600;
const REFRESH_MS = 1000;
const CIURA_GAPS = [301, 132, 57, 23, 10, 4, 1];

export interface PerfSnapshot {
  samples: number;
  medianMs: number;
  p99Ms: number;
  onePctLowFps: number;
  worstMs: number;
  worstRatio: number;
  over2x: number;
  width: number;
  height: number;
  dpr: number;
}

export function isPerfEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("perf") === "1";
  } catch {
    return false;
  }
}

function sortFloat32(a: Float32Array, n: number): void {
  for (let g = 0; g < CIURA_GAPS.length; g++) {
    const gap = CIURA_GAPS[g];
    if (gap >= n) continue;
    for (let i = gap; i < n; i++) {
      const v = a[i];
      let j = i;
      while (j >= gap && a[j - gap] > v) {
        a[j] = a[j - gap];
        j -= gap;
      }
      a[j] = v;
    }
  }
}

export class PerfSampler {
  private readonly ring = new Float32Array(BUFFER_SIZE);
  private readonly sorted = new Float32Array(BUFFER_SIZE);
  private head = 0;
  private count = 0;
  private lastTs = 0;
  private lastRefresh = 0;

  private hasStats = false;
  private medianMs = 0;
  private p99Ms = 0;
  private onePctLowFps = 0;
  private worstMs = 0;
  private worstRatio = 1;
  private over2x = 0;

  private dirtyText = true;
  private lastCw = 0;
  private lastCh = 0;
  private lastDpr = 0;
  private font = "";
  private line1Fps = "1%L --.-fps";
  private line1Rest = " · med --.-ms · p99 --.-ms";
  private line2 = "w/m -.--x · >2x 0 · 0x0 @1.00";
  private fpsWidth = 0;
  private pillWidth = 0;

  resetClock(): void {
    this.lastTs = 0;
  }

  /** Record a presented frame timestamp (rAF high-res ms). */
  record(ts: number): void {
    if (this.lastTs === 0) {
      this.lastTs = ts;
      return;
    }
    const dt = ts - this.lastTs;
    this.lastTs = ts;
    // Ignore non-positive deltas or tab-background pauses (>2s)
    if (dt <= 0 || dt > 2000) return;

    this.ring[this.head] = dt;
    this.head = this.head + 1 === BUFFER_SIZE ? 0 : this.head + 1;
    if (this.count < BUFFER_SIZE) this.count++;

    if (
      (this.lastRefresh === 0 && this.count >= 15) ||
      (this.lastRefresh > 0 && ts - this.lastRefresh >= REFRESH_MS)
    ) {
      this.recompute(ts);
    }
  }

  private recompute(now: number): void {
    const n = this.count;
    if (n === 0) return;
    this.lastRefresh = now;

    for (let i = 0; i < n; i++) this.sorted[i] = this.ring[i];
    sortFloat32(this.sorted, n);

    const mid = n >> 1;
    const median = (n & 1) === 1 ? this.sorted[mid] : (this.sorted[mid - 1] + this.sorted[mid]) * 0.5;
    const p99 = this.sorted[Math.min(n - 1, Math.floor((n - 1) * 0.99))];
    const worst = this.sorted[n - 1];

    const slowCount = Math.max(1, Math.ceil(n * 0.01));
    let slowSum = 0;
    for (let i = n - slowCount; i < n; i++) slowSum += this.sorted[i];
    const slowAvg = slowSum / slowCount;

    const thresh = median * 2;
    let over = 0;
    for (let i = n - 1; i >= 0 && this.sorted[i] > thresh; i--) over++;

    this.medianMs = median;
    this.p99Ms = p99;
    this.onePctLowFps = slowAvg > 0 ? 1000 / slowAvg : 0;
    this.worstMs = worst;
    this.worstRatio = median > 0 ? worst / median : 1;
    this.over2x = over;
    this.hasStats = true;
    this.dirtyText = true;
  }

  snapshot(): PerfSnapshot {
    return {
      samples: this.count,
      medianMs: this.medianMs,
      p99Ms: this.p99Ms,
      onePctLowFps: this.onePctLowFps,
      worstMs: this.worstMs,
      worstRatio: this.worstRatio,
      over2x: this.over2x,
      width: this.lastCw,
      height: this.lastCh,
      dpr: this.lastDpr,
    };
  }

  /** Draw a compact corner perf pill on the canvas. Strings and measurements refresh at most 1 Hz. */
  draw(ctx: CanvasRenderingContext2D, cw: number, ch: number, dpr: number): void {
    const d = dpr || 1;
    if (this.dirtyText || cw !== this.lastCw || ch !== this.lastCh || d !== this.lastDpr) {
      this.lastCw = cw;
      this.lastCh = ch;
      this.lastDpr = d;
      this.dirtyText = false;

      const fs = Math.max(10, Math.round(10 * d));
      this.font = "600 " + fs + "px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
      if (this.hasStats) {
        this.line1Fps = "1%L " + this.onePctLowFps.toFixed(1) + "fps";
        this.line1Rest = " · med " + this.medianMs.toFixed(1) + "ms · p99 " + this.p99Ms.toFixed(1) + "ms";
        this.line2 =
          "w/m " + this.worstRatio.toFixed(2) + "x · >2x " + this.over2x + " · " + cw + "x" + ch + " @" + d.toFixed(2);
      } else {
        this.line1Fps = "1%L --.-fps";
        this.line1Rest = " · sampling...";
        this.line2 = cw + "x" + ch + " @" + d.toFixed(2);
      }

      ctx.font = this.font;
      this.fpsWidth = ctx.measureText(this.line1Fps).width;
      const w1 = this.fpsWidth + ctx.measureText(this.line1Rest).width;
      const w2 = ctx.measureText(this.line2).width;
      this.pillWidth = Math.ceil(Math.max(w1, w2) + 22 * d);
    }

    const padX = Math.round(10 * d);
    const padY = Math.round(10 * d);
    const pillH = Math.round(32 * d);
    const pillW = this.pillWidth;
    const x = cw - padX - pillW;
    const y = ch - padY - pillH;
    const r = Math.round(5 * d);

    ctx.fillStyle = "rgba(12, 14, 22, 0.84)";
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + pillW, y, x + pillW, y + pillH, r);
    ctx.arcTo(x + pillW, y + pillH, x, y + pillH, r);
    ctx.arcTo(x, y + pillH, x, y, r);
    ctx.arcTo(x, y, x + pillW, y, r);
    ctx.closePath();
    ctx.fill();

    const ok = !this.hasStats || this.onePctLowFps >= 60;
    const accent = ok ? "#4ce08a" : "#f4c84b";
    ctx.strokeStyle = ok ? "rgba(76, 224, 138, 0.45)" : "rgba(244, 200, 75, 0.55)";
    ctx.lineWidth = Math.max(1, d);
    ctx.stroke();

    ctx.font = this.font;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    const tx = x + Math.round(15 * d);
    const y1 = y + Math.round(10.5 * d);
    const y2 = y + Math.round(22.5 * d);

    // Status dot (green >= 60, yellow < 60, no red)
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x + Math.round(8 * d), y1, Math.max(2, 2.5 * d), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillText(this.line1Fps, tx, y1);
    ctx.fillStyle = "#e6eaf2";
    ctx.fillText(this.line1Rest, tx + this.fpsWidth, y1);
    ctx.fillStyle = "#9aa3b5";
    ctx.fillText(this.line2, tx, y2);
  }
}
