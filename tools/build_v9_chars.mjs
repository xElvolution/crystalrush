#!/usr/bin/env node
/**
 * Extracts clean, pixel-crisp 256x256 (4x4 grid of 64x64 cells) transparent RGBA
 * walk sprite sheets from the 1024x1024 magenta-keyed Nano Banana character sheets.
 *
 * Columns: 0=down, 1=left, 2=up, 3=right
 * Rows:    0=stride A, 1=idle/neutral, 2=stride B, 3=idle/neutral
 */
import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "apps/web/public/city/chars/v8");
const BRAIN = "/Users/elvolution/.gemini/antigravity/brain/8c911f75-d433-4373-84c6-5dbd58abdecc";

const JOBS = [
  {
    name: "miner",
    src: path.join(BRAIN, "male_miner_spritesheet_4x4_v3_1797654062816.jpg"),
    mirrorDownRow2: true,   // symmetric front: flip row 0 -> row 2 for crisp alternating step
    mirrorUpRow2: false,    // up row 0 & 2 already alternate
    mirrorSideFrom: null,   // left & right already cleanly match
    keepLowerFlipDown: false,
  },
  {
    name: "fisher",
    src: path.join(BRAIN, "fisher_spritesheet_4x4_v3_1797654057364.jpg"),
    mirrorDownRow2: false,  // down row 0 & 2 already alternate
    mirrorUpRow2: true,     // symmetric back: flip row 0 -> row 2 for crisp alternating step
    mirrorSideFrom: 3,      // col 3 (right) has cleanest arm swing; mirror -> col 1 (left)
    keepLowerFlipDown: false,
  },
  {
    name: "farmer",
    src: path.join(BRAIN, "female_farmer_spritesheet_fixed_1797654023647.jpg"),
    mirrorDownRow2: false,
    keepLowerFlipDown: true, // keep braid on same side while mirroring legs from row 0 -> row 2
    mirrorUpRow2: true,      // symmetric back: flip row 0 -> row 2
    mirrorSideFrom: null,    // left & right already correctly oriented (col 1 left, col 3 right)
  },
];

function isMagentaBg(r, g, b) {
  // Bright magenta chroma key (#FF00FF) with tolerance for JPEG compression
  const m = Math.min(r, b) - g;
  return m > 55 && r > 120 && b > 120;
}

function isMagentaFringe(r, g, b) {
  const m = Math.min(r, b) - g;
  return m > 22 && r > 90 && b > 90;
}

function removeBackground(buf, w, h) {
  const out = Buffer.from(buf);
  const visited = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let head = 0, tail = 0;

  const push = (x, y) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (!isMagentaBg(out[p], out[p + 1], out[p + 2])) return;
    visited[idx] = 1;
    q[tail++] = idx;
  };

  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }

  while (head < tail) {
    const idx = q[head++];
    out[idx * 4 + 3] = 0;
    const x = idx % w, y = (idx / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x + 1 < w) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y + 1 < h) push(x, y + 1);
  }

  // Also clear any tiny enclosed magenta pockets between legs/arms
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (out[p + 3] === 0) continue;
      const r = out[p], g = out[p + 1], b = out[p + 2];
      if (Math.min(r, b) - g > 95 && r > 175 && b > 175 && g < 85) {
        out[p + 3] = 0;
      }
    }
  }

  // Clean 2-pass magenta fringe along silhouette boundary
  for (let pass = 0; pass < 2; pass++) {
    const toZero = [];
    const toDarken = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const p = idx * 4;
        if (out[p + 3] === 0) continue;
        let touchesBg = false;
        for (let dy = -1; dy <= 1 && !touchesBg; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h || out[(ny * w + nx) * 4 + 3] === 0) {
              touchesBg = true; break;
            }
          }
        }
        if (!touchesBg) continue;
        const r = out[p], g = out[p + 1], b = out[p + 2];
        if (isMagentaFringe(r, g, b)) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (Math.min(r, b) - g > 40 || lum > 110) toZero.push(idx);
          else toDarken.push(idx);
        }
      }
    }
    for (const idx of toZero) out[idx * 4 + 3] = 0;
    for (const idx of toDarken) {
      const p = idx * 4;
      out[p] = 32; out[p + 1] = 24; out[p + 2] = 46; out[p + 3] = 255;
    }
  }
  return out;
}

function getBBox(buf, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (buf[(y * w + x) * 4 + 3] > 128) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function flipH(buf, w, h) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      const di = (y * w + (w - 1 - x)) * 4;
      out[di] = buf[si]; out[di + 1] = buf[si + 1]; out[di + 2] = buf[si + 2]; out[di + 3] = buf[si + 3];
    }
  }
  return out;
}

async function processChar(job) {
  const { data, info } = await sharp(job.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const cw = Math.floor(info.width / 4);
  const ch = Math.floor(info.height / 4);

  // Step 1: extract & clean all 16 cells, find consistent target scale from idle frames (row 1)
  const cells = [];
  for (let r = 0; r < 4; r++) {
    cells[r] = [];
    for (let c = 0; c < 4; c++) {
      const cellBuf = Buffer.alloc(cw * ch * 4);
      for (let y = 0; y < ch; y++) {
        const srcOff = ((r * ch + y) * info.width + c * cw) * 4;
        data.copy(cellBuf, y * cw * 4, srcOff, srcOff + cw * 4);
      }
      const cleaned = removeBackground(cellBuf, cw, ch);
      const bb = getBBox(cleaned, cw, ch);
      cells[r][c] = { buf: cleaned, w: cw, h: ch, bb };
    }
  }

  // Reference character height in source pixels (average of idle row 1)
  const idleHeights = [0, 1, 2, 3].map((c) => cells[1][c].bb.h);
  const refH = idleHeights.reduce((a, b) => a + b, 0) / 4;
  const TARGET_H = 48; // 48px tall inside 64x64 cell — crisp, expressive, matches town scale cleanly
  const scale = TARGET_H / refH;

  // Step 2: render each cell cleanly into 64x64 with feet anchored at y = 60
  const frames = [];
  for (let r = 0; r < 4; r++) {
    frames[r] = [];
    for (let c = 0; c < 4; c++) {
      const { buf, w, h, bb } = cells[r][c];
      const crop = Buffer.alloc(bb.w * bb.h * 4);
      for (let y = 0; y < bb.h; y++) {
        const s = ((bb.y0 + y) * w + bb.x0) * 4;
        buf.copy(crop, y * bb.w * 4, s, s + bb.w * 4);
      }
      const nw = Math.max(1, Math.round(bb.w * scale));
      const nh = Math.max(1, Math.round(bb.h * scale));
      const resized = await sharp(crop, { raw: { width: bb.w, height: bb.h, channels: 4 } })
        .resize(nw, nh, { kernel: sharp.kernel.lanczos3 })
        .raw()
        .toBuffer();

      // Harden alpha + remove any residual magenta tint on semi-transparent edges
      const cell64 = Buffer.alloc(64 * 64 * 4);
      const ox = Math.round((64 - nw) / 2);
      const oy = 60 - nh; // feet sit cleanly at y = 60
      for (let y = 0; y < nh; y++) {
        for (let x = 0; x < nw; x++) {
          const si = (y * nw + x) * 4;
          const a = resized[si + 3];
          if (a < 130) continue;
          let rr = resized[si], gg = resized[si + 1], bb2 = resized[si + 2];
          if (Math.min(rr, bb2) - gg > 30 && a < 230) {
            rr = 32; gg = 24; bb2 = 46;
          }
          const dx = ox + x, dy = oy + y;
          if (dx < 0 || dy < 0 || dx >= 64 || dy >= 64) continue;
          const di = (dy * 64 + dx) * 4;
          cell64[di] = rr; cell64[di + 1] = gg; cell64[di + 2] = bb2; cell64[di + 3] = 255;
        }
      }
      frames[r][c] = cell64;
    }
  }

  // Step 3: apply clean walk-cycle fixes
  if (job.mirrorDownRow2) {
    frames[2][0] = flipH(frames[0][0], 64, 64);
  }
  if (job.keepLowerFlipDown) {
    // Keep top (head + braid, y < 44) from row 2, mirror legs (y >= 44) from row 0 for alternating feet
    const legFlip = flipH(frames[0][0], 64, 64);
    const merged = Buffer.from(frames[2][0]);
    legFlip.copy(merged, 44 * 64 * 4, 44 * 64 * 4);
    frames[2][0] = merged;
  }
  if (job.mirrorUpRow2) {
    frames[2][2] = flipH(frames[0][2], 64, 64);
  }
  if (job.mirrorSideFrom === 3) {
    for (let r = 0; r < 4; r++) frames[r][1] = flipH(frames[r][3], 64, 64);
  } else if (job.mirrorSideFrom === 1) {
    for (let r = 0; r < 4; r++) frames[r][3] = flipH(frames[r][1], 64, 64);
  }

  // Ensure idle row 3 matches idle row 1 cleanly for zero pop
  for (let c = 0; c < 4; c++) frames[3][c] = Buffer.from(frames[1][c]);

  // Step 4: assemble 256x256 sheet
  const sheet = Buffer.alloc(256 * 256 * 4);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const f = frames[r][c];
      for (let y = 0; y < 64; y++) {
        f.copy(sheet, ((r * 64 + y) * 256 + c * 64) * 4, y * 64 * 4, (y + 1) * 64 * 4);
      }
    }
  }

  const outPath = path.join(OUT_DIR, `${job.name}_walk.png`);
  await sharp(sheet, { raw: { width: 256, height: 256, channels: 4 } }).png().toFile(outPath);
  console.log("Wrote", outPath);
  return sheet;
}

(async () => {
  const sheets = [];
  for (const j of JOBS) sheets.push(await processChar(j));

  // Render a 2x zoomed inspection preview on grass-green background so any magenta fringe would pop immediately
  const preview = await sharp({ create: { width: 768, height: 256, channels: 4, background: { r: 78, g: 122, b: 64, alpha: 1 } } })
    .composite(sheets.map((s, idx) => ({
      input: s, raw: { width: 256, height: 256, channels: 4 }, left: idx * 256, top: 0,
    })))
    .resize(768 * 2, 256 * 2, { kernel: sharp.kernel.nearest })
    .png()
    .toFile(path.join(BRAIN, "scratch/v9_chars_preview.png"));
  console.log("Preview ready:", preview.width, "x", preview.height);
})();
