#!/usr/bin/env node
/**
 * CrystalRush v9 Connected Town Builder
 *
 * Stitches all 8 painted v8 district screens into ONE seamless 5120x1440 town
 * (`apps/web/public/city/v8/scenes/city_connected_v9.webp`), generates the unified
 * `apps/web/public/city/v3/scenes/city.json`, re-points all interior & outer scene
 * exits to land inside `city`, validates every collider/door/deed/NPC/spawn/fast-travel
 * point with a full 16px-grid BFS walkability check, and exports visual overview PNGs.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const V8_DIR = path.join(ROOT, "apps/web/public/city/v8/scenes");
const SCENES_DIR = path.join(ROOT, "apps/web/public/city/v3/scenes");
const OUT_WEBP = path.join(V8_DIR, "city_connected_v9.webp");
const OVERVIEW_DIR = process.env.OVERVIEW_DIR || "/Users/elvolution/.gemini/antigravity/brain/47358907-4a1f-4a85-aaec-aab3cc5d7437/scratch";
const OVERVIEW_PNG = path.join(OVERVIEW_DIR, "city_v9_overview.png");
const COLLIDERS_PNG = path.join(OVERVIEW_DIR, "city_v9_colliders.png");

const W = 5120;
const H = 1440;
const BW = 1280;
const BH = 720;
const ROAD_TOP = 602;
const ROAD_BOT = 674;

// Player physics constants matching apps/web/src/components/city/engine.ts
const CHAR_SCALE = 1.05;
const FEET_W = 14;
const FEET_H = 6;
const CELL = 16;

// ---------------------------------------------------------------------------
// Image buffer helpers
// ---------------------------------------------------------------------------
async function loadRGBA(filename) {
  const { data, info } = await sharp(path.join(V8_DIR, filename))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

function createCanvas(w, h) {
  return { data: new Uint8Array(w * h * 4), w, h };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function sampleBilinear(src, fx, fy, out, oi) {
  const x0 = clamp(Math.floor(fx), 0, src.w - 1);
  const y0 = clamp(Math.floor(fy), 0, src.h - 1);
  const x1 = clamp(x0 + 1, 0, src.w - 1);
  const y1 = clamp(y0 + 1, 0, src.h - 1);
  const tx = fx - Math.floor(fx);
  const ty = fy - Math.floor(fy);
  const i00 = (y0 * src.w + x0) * 4;
  const i10 = (y0 * src.w + x1) * 4;
  const i01 = (y1 * src.w + x0) * 4;
  const i11 = (y1 * src.w + x1) * 4;
  const w00 = (1 - tx) * (1 - ty);
  const w10 = tx * (1 - ty);
  const w01 = (1 - tx) * ty;
  const w11 = tx * ty;
  out[oi] = Math.round(src.data[i00] * w00 + src.data[i10] * w10 + src.data[i01] * w01 + src.data[i11] * w11);
  out[oi + 1] = Math.round(src.data[i00 + 1] * w00 + src.data[i10 + 1] * w10 + src.data[i01 + 1] * w01 + src.data[i11 + 1] * w11);
  out[oi + 2] = Math.round(src.data[i00 + 2] * w00 + src.data[i10 + 2] * w10 + src.data[i01 + 2] * w01 + src.data[i11 + 2] * w11);
  out[oi + 3] = 255;
}

function blendPixel(dst, x, y, r, g, b, alpha) {
  if (x < 0 || x >= dst.w || y < 0 || y >= dst.h || alpha <= 0) return;
  const i = (y * dst.w + x) * 4;
  if (alpha >= 0.999) {
    dst.data[i] = r;
    dst.data[i + 1] = g;
    dst.data[i + 2] = b;
    dst.data[i + 3] = 255;
  } else {
    const inv = 1 - alpha;
    dst.data[i] = Math.round(dst.data[i] * inv + r * alpha);
    dst.data[i + 1] = Math.round(dst.data[i + 1] * inv + g * alpha);
    dst.data[i + 2] = Math.round(dst.data[i + 2] * inv + b * alpha);
    dst.data[i + 3] = 255;
  }
}

function copyPixel(dst, dx, dy, src, sx, sy, alpha = 1) {
  if (dx < 0 || dx >= dst.w || dy < 0 || dy >= dst.h) return;
  const sxC = clamp(sx, 0, src.w - 1);
  const syC = clamp(sy, 0, src.h - 1);
  const si = (syC * src.w + sxC) * 4;
  blendPixel(dst, dx, dy, src.data[si], src.data[si + 1], src.data[si + 2], alpha);
}

/**
 * Build a clean seamless 1280 x fillH forest canopy strip from lush tree/grass regions
 * (never copying roof tops). Tiled horizontally with feathered joins and gently
 * color-matched to the target block's top foliage.
 */
function paintForestCanopy(canvas, ox, oy, fillH, tiles, targetSrc) {
  // Compute average top green of targetSrc (rows 0..10, greenish pixels only)
  let tr = 0, tg = 0, tb = 0, tn = 0;
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < targetSrc.w; x++) {
      const i = (y * targetSrc.w + x) * 4;
      const r = targetSrc.data[i], g = targetSrc.data[i + 1], b = targetSrc.data[i + 2];
      if (g > r + 6 && g > b + 15) {
        tr += r; tg += g; tb += b; tn++;
      }
    }
  }
  const avgTarget = tn > 0 ? [tr / tn, tg / tn, tb / tn] : [75, 100, 26];

  // Assemble a 1280 x 100 horizontal forest band from tiles with 24px crossfades
  const bandH = 96;
  const band = createCanvas(BW, bandH);
  // Precompute tile averages for subtle tone harmony
  const tileAvgs = tiles.map(({ src, sx, sy, sw, sh }) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = sy; y < sy + Math.min(sh, bandH); y += 2) {
      for (let x = sx; x < sx + sw; x += 2) {
        const i = (y * src.w + x) * 4;
        r += src.data[i]; g += src.data[i + 1]; b += src.data[i + 2]; n++;
      }
    }
    return [r / n, g / n, b / n];
  });

  // Tile horizontally across BW with 28px overlap blending
  const overlap = 28;
  let curX = 0;
  let tIdx = 0;
  while (curX < BW) {
    const t = tiles[tIdx % tiles.length];
    const tAvg = tileAvgs[tIdx % tiles.length];
    const dr = (avgTarget[0] - tAvg[0]) * 0.45;
    const dg = (avgTarget[1] - tAvg[1]) * 0.45;
    const db = (avgTarget[2] - tAvg[2]) * 0.45;
    const drawW = Math.min(t.sw, BW - curX);
    for (let y = 0; y < bandH; y++) {
      const sy = t.sy + (y % t.sh);
      for (let lx = 0; lx < drawW; lx++) {
        const dx = curX + lx;
        const sx = t.sx + lx;
        const si = (sy * t.src.w + sx) * 4;
        const r = clamp(Math.round(t.src.data[si] + dr), 0, 255);
        const g = clamp(Math.round(t.src.data[si + 1] + dg), 0, 255);
        const b = clamp(Math.round(t.src.data[si + 2] + db), 0, 255);
        const a = curX > 0 && lx < overlap ? lx / overlap : 1;
        blendPixel(band, dx, y, r, g, b, a);
      }
    }
    curX += t.sw - overlap;
    tIdx++;
  }

  // Paint band into canvas oy .. oy + fillH + 10 (mirrored vertically if fillH > bandH)
  const totalH = fillH + 10;
  for (let y = 0; y < totalH; y++) {
    let by;
    if (y < bandH) {
      by = y;
    } else {
      // Smooth mirrored continuation from bottom of band upward
      by = bandH - 1 - ((y - bandH) % bandH);
    }
    for (let x = 0; x < BW; x++) {
      const si = (by * BW + x) * 4;
      blendPixel(canvas, ox + x, oy + y, band.data[si], band.data[si + 1], band.data[si + 2], 1);
    }
  }
}

/**
 * Paint a standard road-aligned district block onto the canvas.
 * - Top 0..srcRoadTop shifted down by dy = ROAD_TOP - srcRoadTop
 * - Road srcRoadTop..srcRoadBot compressed smoothly -> ROAD_TOP..ROAD_BOT (602..674)
 * - Bottom srcRoadBot..720 mapped -> ROAD_BOT..720 (674..720)
 */
function paintAlignedBlock(canvas, src, ox, oy, cfg, forestTiles) {
  const { srcRoadTop, srcRoadBot, topFill } = cfg;
  const dy = ROAD_TOP - srcRoadTop;

  // 1. Fill top 0..dy
  if (dy > 0) {
    if (topFill === "mirror") {
      // Mirror rows 0..dy-1 from top of src (preserves Park Mine Gate paths and Promenade lake water!)
      for (let y = 0; y < dy; y++) {
        const sy = clamp(dy - 1 - y, 0, src.h - 1);
        for (let x = 0; x < BW; x++) {
          copyPixel(canvas, ox + x, oy + y, src, x, sy, 1);
        }
      }
    } else if (topFill === "forest") {
      paintForestCanopy(canvas, ox, oy, dy, forestTiles, src);
    }
  }

  // 2. Copy top section 0..srcRoadTop -> dy..ROAD_TOP
  const tmp = new Uint8Array(4);
  for (let sy = 0; sy < srcRoadTop; sy++) {
    const dstY = oy + sy + dy;
    for (let x = 0; x < BW; x++) {
      const si = (sy * BW + x) * 4;
      const r = src.data[si], g = src.data[si + 1], b = src.data[si + 2];
      // For forest-filled tops, softly feather only green foliage pixels over the first 8 rows
      // so roof peaks & chimneys stay 100% razor sharp!
      let alpha = 1;
      if (dy > 0 && topFill === "forest" && sy < 8) {
        const isGreen = g > r + 4 && g > b + 12;
        if (isGreen) alpha = (sy + 1) / 9;
      }
      blendPixel(canvas, ox + x, dstY, r, g, b, alpha);
    }
  }

  // 3. Compress road srcRoadTop..srcRoadBot -> ROAD_TOP..ROAD_BOT (602..674)
  const dstRoadH = ROAD_BOT - ROAD_TOP;
  const srcRoadH = srcRoadBot - srcRoadTop;
  for (let ly = 0; ly < dstRoadH; ly++) {
    const fy = srcRoadTop + (ly + 0.5) * (srcRoadH / dstRoadH) - 0.5;
    const dstY = oy + ROAD_TOP + ly;
    for (let x = 0; x < BW; x++) {
      sampleBilinear(src, x, fy, tmp, 0);
      blendPixel(canvas, ox + x, dstY, tmp[0], tmp[1], tmp[2], 1);
    }
  }

  // 4. Map bottom srcRoadBot..720 -> ROAD_BOT..720 (674..720)
  const dstBotH = BH - ROAD_BOT;
  const srcBotH = BH - srcRoadBot;
  for (let ly = 0; ly < dstBotH; ly++) {
    const fy = srcRoadBot + (ly + 0.5) * (srcBotH / dstBotH) - 0.5;
    const dstY = oy + ROAD_BOT + ly;
    for (let x = 0; x < BW; x++) {
      sampleBilinear(src, x, fy, tmp, 0);
      blendPixel(canvas, ox + x, dstY, tmp[0], tmp[1], tmp[2], 1);
    }
  }
}

/**
 * Paint Hollow Crossroads (Col 2, Row 1):
 * - Compress entire 1280x720 into 1280x602 at (2560, 720)
 * - Draw continuous South Boulevard strip at local y = 602..720 sampled from Exchange road
 */
function paintCrossroadsBlock(canvas, crossSrc, roadDonorSrc, ox, oy) {
  const tmp = new Uint8Array(4);
  // 1. Compress full 720px height -> 602px
  for (let ly = 0; ly < ROAD_TOP; ly++) {
    const fy = (ly + 0.5) * (BH / ROAD_TOP) - 0.5;
    for (let x = 0; x < BW; x++) {
      sampleBilinear(crossSrc, x, fy, tmp, 0);
      blendPixel(canvas, ox + x, oy + ly, tmp[0], tmp[1], tmp[2], 1);
    }
  }

  // 2. Synthesize continuous South Boulevard strip (y = 598..720 local) from Exchange clean straight road
  // Clean straight section of Exchange road without side-road trees: x = 440..840 (w = 400px, exact dash cadence!)
  // Measure dash period on Exchange road: let's tile x = 442..838 (396px) with 24px crossfade.
  const sx0 = 442;
  const sw = 396;
  const fade = 24;
  // First paint clean top curb (y = 598..602) subtly blended into bottom of Crossroads
  for (let ly = 598; ly < BH; ly++) {
    // Map Exchange y=600..720 -> local 600..720; slight stretch for 602..674 alignment
    let sy;
    if (ly < 602) {
      sy = ly; // top curb 598..601
    } else if (ly < 674) {
      // Exchange asphalt is 602..670 -> map cleanly to 602..674
      sy = 602 + ((ly - 602) * (670 - 602)) / (674 - 602);
    } else {
      // Exchange bottom sidewalk + verge 670..720 -> 674..720
      sy = 670 + ((ly - 674) * (720 - 670)) / (720 - 674);
    }
    const alpha = ly < 600 ? (ly - 597) / 3 : 1;
    let curX = 0;
    while (curX < BW) {
      const drawW = Math.min(sw, BW - curX);
      for (let lx = 0; lx < drawW; lx++) {
        const dx = curX + lx;
        const blend = curX > 0 && lx < fade ? lx / fade : 1;
        sampleBilinear(roadDonorSrc, sx0 + lx, sy, tmp, 0);
        blendPixel(canvas, ox + dx, oy + ly, tmp[0], tmp[1], tmp[2], alpha * blend);
      }
      curX += sw - fade;
    }
  }
}

/**
 * Paint a color-matched asphalt T-intersection patch sampled from Crossroads's intersection texture
 * (x = 602..678, y = 332..392), tinted smoothly across x0..x1 to match the left & right boulevard
 * asphalt colors with a clean horizontal feather so there is zero rectangular brightness step!
 */
function paintAsphaltBox(canvas, crossSrc, x0, y0, x1, y1, featherX = 12, featherY = 3) {
  const ax0 = 602, ay0 = 332, aw = 76, ah = 60;
  // Average Crossroads asphalt reference color
  let refR = 0, refG = 0, refB = 0, refN = 0;
  for (let y = ay0; y < ay0 + ah; y += 2) {
    for (let x = ax0; x < ax0 + aw; x += 2) {
      const i = (y * crossSrc.w + x) * 4;
      refR += crossSrc.data[i]; refG += crossSrc.data[i + 1]; refB += crossSrc.data[i + 2]; refN++;
    }
  }
  refR /= refN; refG /= refN; refB /= refN;

  // Sample target boulevard asphalt color just left (x0 - 12) and just right (x1 + 12)
  const sampleBand = (cx) => {
    let sr = 0, sg = 0, sb = 0, sn = 0;
    const midY0 = y0 + 10, midY1 = Math.max(midY0 + 10, y1 - 10);
    for (let y = midY0; y < midY1; y += 2) {
      for (let x = clamp(cx - 4, 0, W - 1); x <= clamp(cx + 4, 0, W - 1); x++) {
        const i = (y * W + x) * 4;
        const r = canvas.data[i], g = canvas.data[i + 1], b = canvas.data[i + 2];
        // Ignore yellow dashes, crosswalk stripes, or trees — only sample dark neutral asphalt
        if (r > 38 && r < 105 && g > 38 && g < 105 && b > 38 && b < 110 && Math.abs(r - g) < 12 && Math.abs(g - b) < 15) {
          sr += r; sg += g; sb += b; sn++;
        }
      }
    }
    return sn > 10 ? [sr / sn, sg / sn, sb / sn] : [refR, refG, refB];
  };

  const leftCol = sampleBand(x0 - 10);
  const rightCol = sampleBand(x1 + 10);
  const boxW = Math.max(1, x1 - x0 - 1);

  for (let y = y0; y < y1; y++) {
    const sy = ay0 + (((y - y0) % ah) + ah) % ah;
    let ay = 1;
    if (y - y0 < featherY) ay = Math.min(ay, (y - y0 + 1) / (featherY + 1));
    if (y1 - 1 - y < featherY) ay = Math.min(ay, (y1 - y) / (featherY + 1));
    for (let x = x0; x < x1; x++) {
      const sx = ax0 + (((x - x0) % aw) + aw) % aw;
      const si = (sy * crossSrc.w + sx) * 4;
      const t = (x - x0) / boxW;
      const tgtR = leftCol[0] * (1 - t) + rightCol[0] * t;
      const tgtG = leftCol[1] * (1 - t) + rightCol[1] * t;
      const tgtB = leftCol[2] * (1 - t) + rightCol[2] * t;
      // Preserve crisp pixel-art grain from Crossroads asphalt while matching local boulevard tone
      const r = clamp(Math.round(tgtR + (crossSrc.data[si] - refR)), 0, 255);
      const g = clamp(Math.round(tgtG + (crossSrc.data[si + 1] - refG)), 0, 255);
      const b = clamp(Math.round(tgtB + (crossSrc.data[si + 2] - refB)), 0, 255);
      let ax = 1;
      if (x - x0 < featherX) ax = Math.min(ax, (x - x0 + 1) / (featherX + 1));
      if (x1 - 1 - x < featherX) ax = Math.min(ax, (x1 - x) / (featherX + 1));
      blendPixel(canvas, x, y, r, g, b, Math.min(ax, ay));
    }
  }
}

/**
 * Paint a vertical-road zebra crosswalk (stripes arranged horizontally across a vertical street),
 * sampled from Crossroads's north crosswalk (x = 582..698, y = 246..285).
 */
function paintHorizontalCrosswalk(canvas, crossSrc, x0, x1, y0, y1) {
  const tmp = new Uint8Array(4);
  const srcX0 = 584, srcX1 = 696;
  const srcY0 = 246, srcY1 = 285;
  const dstW = x1 - x0;
  const dstH = y1 - y0;
  for (let ly = 0; ly < dstH; ly++) {
    const fy = srcY0 + (ly + 0.5) * ((srcY1 - srcY0) / dstH) - 0.5;
    for (let lx = 0; lx < dstW; lx++) {
      const fx = srcX0 + (lx + 0.5) * ((srcX1 - srcX0) / dstW) - 0.5;
      sampleBilinear(crossSrc, fx, fy, tmp, 0);
      blendPixel(canvas, x0 + lx, y0 + ly, tmp[0], tmp[1], tmp[2], 1);
    }
  }
}

/**
 * Paint a horizontal-road zebra crosswalk (stripes arranged vertically across a horizontal street),
 * sampled cleanly from the lamp-free upper half of Crossroads's west crosswalk (x = 494..534, y = 326..362)
 * and mirrored vertically so there are zero streetlamp artifacts!
 */
function paintVerticalCrosswalk(canvas, crossSrc, x0, x1, y0, y1) {
  const tmp = new Uint8Array(4);
  const srcX0 = 494, srcX1 = 534;
  const srcY0 = 326, srcYMid = 362;
  const dstW = x1 - x0;
  const dstH = y1 - y0;
  for (let ly = 0; ly < dstH; ly++) {
    const u = (ly + 0.5) / dstH; // 0..1
    const symU = u <= 0.5 ? u * 2 : (1 - u) * 2; // 0 -> 1 -> 0 (clean symmetric stripes)
    const fy = srcY0 + symU * (srcYMid - srcY0);
    for (let lx = 0; lx < dstW; lx++) {
      const fx = srcX0 + (lx + 0.5) * ((srcX1 - srcX0) / dstW) - 0.5;
      sampleBilinear(crossSrc, fx, fy, tmp, 0);
      blendPixel(canvas, x0 + lx, y0 + ly, tmp[0], tmp[1], tmp[2], 1);
    }
  }
}

/**
 * Paint one of the 3 seam vertical cross-streets (West Ave, Central-West Ave, East Ave)
 * with 88px asphalt (x0..x1), 18px stone sidewalks on both sides, crisp curbs, yellow dashed
 * centerline, T-intersection boxes & zebra crosswalks at North Blvd and South Blvd, and
 * optional T-intersection with Crossroads's middle horizontal road.
 */
function paintSeamCrossStreet(canvas, crossSrc, x0, x1, opts = {}) {
  const swW = 18;
  const asphaltW = x1 - x0; // 88px
  const dashPeriod = 184; // exact 4 periods (4 * 46px) from y = 11..195 in city_crossroads_v8r2.webp
  const dashBaseY = 11;

  // Build x-mapping for the 88px asphalt from Crossroads's vertical road (x = 578..702):
  // Left curb + left lane: 38px (578..615), center yellow dash band: 12px (634..645), right lane + right curb: 38px (665..702)
  const asphaltSrcX = (lx) => {
    if (lx < 38) return 578 + lx;
    if (lx < 50) return 634 + (lx - 38);
    return 665 + (lx - 50);
  };

  const yStart = 674;
  const yEnd = 1322;

  // 1. Paint vertical road shaft (y = 674..1322)
  for (let y = yStart; y < yEnd; y++) {
    const sy = dashBaseY + (((y - yStart) % dashPeriod) + dashPeriod) % dashPeriod;

    // Left sidewalk (x0 - swW .. x0)
    const skipLeftSW = opts.openWest && y >= 984 && y <= 1062;
    if (!skipLeftSW) {
      for (let lx = 0; lx < swW; lx++) {
        const a = lx < 3 ? (lx + 1) / 4 : 1;
        copyPixel(canvas, x0 - swW + lx, y, crossSrc, 560 + lx, sy, a);
      }
    }

    // Asphalt + yellow centerline
    for (let lx = 0; lx < asphaltW; lx++) {
      copyPixel(canvas, x0 + lx, y, crossSrc, asphaltSrcX(lx), sy, 1);
    }

    // Right sidewalk (x1 .. x1 + swW)
    const skipRightSW = opts.openEast && y >= 984 && y <= 1062;
    if (!skipRightSW) {
      for (let lx = 0; lx < swW; lx++) {
        const a = lx >= swW - 3 ? (swW - lx) / 4 : 1;
        copyPixel(canvas, x1 + lx, y, crossSrc, 703 + lx, sy, a);
      }
    }
  }

  // 2. Clean T-intersection at North Blvd (y = 604..678), color-matched & feathered
  paintAsphaltBox(canvas, crossSrc, x0 - 4, 604, x1 + 4, 679, 10, 3);
  // Clean 4px asphalt apron below crosswalk so no stray yellow dash clips the stripes
  paintAsphaltBox(canvas, crossSrc, x0 + 3, 710, x1 - 3, 716, 2, 1);
  // Zebra crosswalk right below North Blvd
  paintHorizontalCrosswalk(canvas, crossSrc, x0 + 4, x1 - 4, 680, 710);

  // 3. Clean T-intersection at South Blvd (y = 1317..1392), color-matched & feathered
  paintAsphaltBox(canvas, crossSrc, x0 - 4, 1317, x1 + 4, 1392, 10, 3);
  // Clean 4px asphalt apron above crosswalk so no stray yellow dash clips the stripes
  paintAsphaltBox(canvas, crossSrc, x0 + 3, 1280, x1 - 3, 1286, 2, 1);
  // Zebra crosswalk right above South Blvd
  paintHorizontalCrosswalk(canvas, crossSrc, x0 + 4, x1 - 4, 1286, 1316);

  // 4. Optional T-intersection with Crossroads middle horizontal road (y = 988..1057)
  if (opts.openEast) {
    // Open east side into Crossroads horizontal street
    paintAsphaltBox(canvas, crossSrc, x0 + 3, 988, x1 + swW + 6, 1057, 6, 3);
    // Horizontal curb lip at top & bottom of opening
    for (let x = x1; x < x1 + swW + 4; x++) {
      copyPixel(canvas, x, 986, crossSrc, 250, 319, 1);
      copyPixel(canvas, x, 987, crossSrc, 250, 321, 1);
      copyPixel(canvas, x, 1057, crossSrc, 250, 403, 1);
      copyPixel(canvas, x, 1058, crossSrc, 250, 405, 1);
    }
    paintVerticalCrosswalk(canvas, crossSrc, x1 + 4, x1 + 32, 991, 1054);
  }
  if (opts.openWest) {
    // Open west side into Crossroads horizontal street
    paintAsphaltBox(canvas, crossSrc, x0 - swW - 6, 988, x1 - 3, 1057, 6, 3);
    for (let x = x0 - swW - 4; x < x0; x++) {
      copyPixel(canvas, x, 986, crossSrc, 250, 319, 1);
      copyPixel(canvas, x, 987, crossSrc, 250, 321, 1);
      copyPixel(canvas, x, 1057, crossSrc, 250, 403, 1);
      copyPixel(canvas, x, 1058, crossSrc, 250, 405, 1);
    }
    paintVerticalCrosswalk(canvas, crossSrc, x0 - 32, x0 - 4, 991, 1054);
  }
}

/**
 * Extend Crossroads's own vertical central spine (x = 3141..3257, sidewalks 3103..3141 & 3257..3295)
 * cleanly UP across y = 674..722 into Town Hall Plaza's North Blvd and cleanly DOWN into South Blvd!
 */
function paintCrossroadsCentralSpine(canvas, crossSrc) {
  const x0 = 3141;
  const x1 = 3257;
  const swL0 = 3103;
  const swR1 = 3295;

  // 1. Bridge North across Plaza's bottom verge (y = 674..724)
  for (let y = 674; y < 724; y++) {
    const sy = 11 + ((y - 674) % 46);
    for (let x = swL0; x < swR1; x++) {
      const sx = 543 + (x - swL0);
      let a = 1;
      if (x - swL0 < 3) a = (x - swL0 + 1) / 4;
      if (swR1 - 1 - x < 3) a = (swR1 - x) / 4;
      copyPixel(canvas, x, y, crossSrc, clamp(sx, 543, 737), sy, a);
    }
  }
  // Clean color-matched T-intersection box into Plaza's North Blvd (y = 604..679)
  paintAsphaltBox(canvas, crossSrc, x0 - 4, 604, x1 + 4, 679, 12, 3);
  // Clean 5px asphalt apron below top crosswalk so no yellow dash peeks out
  paintAsphaltBox(canvas, crossSrc, x0 + 3, 712, x1 - 3, 720, 2, 1);
  // Crisp zebra crosswalk right below North Blvd
  paintHorizontalCrosswalk(canvas, crossSrc, x0 + 4, x1 - 4, 680, 712);

  // 2. Bridge South into South Blvd (y = 1317..1392), color-matched & feathered
  paintAsphaltBox(canvas, crossSrc, x0 - 4, 1317, x1 + 4, 1392, 12, 3);
  // Clean 5px asphalt apron above bottom crosswalk so no yellow dash peeks out
  paintAsphaltBox(canvas, crossSrc, x0 + 3, 1278, x1 - 3, 1286, 2, 1);
  // Crisp zebra crosswalk right above South Blvd
  paintHorizontalCrosswalk(canvas, crossSrc, x0 + 4, x1 - 4, 1286, 1316);
}

/**
 * Smooth vertical seams above North Blvd (y = 0..602), bottom sidewalks/verges (y = 1394..1440),
 * and horizontal seam between Row 0 & Row 1 (y = 720) including a natural mossy/stone shoreline
 * embankment above Willow Promenade's Crystal Lake.
 */
function smoothSeams(canvas, promenadeSrc) {
  // 1. Vertical seams in Row 0 (y = 0..602) and Row 1 bottom verge (y = 1394..1440) at x = 1280, 2560, 3840
  const seamXs = [1280, 2560, 3840];
  const half = 12;
  const blendVerticalRange = (yStart, yEnd) => {
    for (const sx of seamXs) {
      for (let y = yStart; y < yEnd; y++) {
        const leftBuf = new Uint8Array(half * 2 * 3);
        const rightBuf = new Uint8Array(half * 2 * 3);
        for (let d = -half; d < half; d++) {
          const li = (y * W + (sx - half + ((d + half) % half))) * 4;
          const ri = (y * W + (sx + ((d + half) % half))) * 4;
          const k = (d + half) * 3;
          leftBuf[k] = canvas.data[li];
          leftBuf[k + 1] = canvas.data[li + 1];
          leftBuf[k + 2] = canvas.data[li + 2];
          rightBuf[k] = canvas.data[ri];
          rightBuf[k + 1] = canvas.data[ri + 1];
          rightBuf[k + 2] = canvas.data[ri + 2];
        }
        for (let d = -half; d < half; d++) {
          const t = (d + half + 0.5) / (half * 2);
          const idx = (y * W + (sx + d)) * 4;
          const k = (d + half) * 3;
          const mix = 1 - Math.abs(t - 0.5) * 2;
          const curR = canvas.data[idx], curG = canvas.data[idx + 1], curB = canvas.data[idx + 2];
          const blR = leftBuf[k] * (1 - t) + rightBuf[k] * t;
          const blG = leftBuf[k + 1] * (1 - t) + rightBuf[k + 1] * t;
          const blB = leftBuf[k + 2] * (1 - t) + rightBuf[k + 2] * t;
          canvas.data[idx] = Math.round(curR * (1 - mix * 0.85) + blR * (mix * 0.85));
          canvas.data[idx + 1] = Math.round(curG * (1 - mix * 0.85) + blG * (mix * 0.85));
          canvas.data[idx + 2] = Math.round(curB * (1 - mix * 0.85) + blB * (mix * 0.85));
        }
      }
    }
  };
  blendVerticalRange(0, 602);
  blendVerticalRange(1394, 1440);

  // 2. Horizontal seam between Row 0 bottom grass verge and Row 1 top trees/lake (y = 720)
  const hHalf = 8;
  for (let x = 0; x < W; x++) {
    const isLake = x >= 415 && x <= 1090;
    if (isLake) {
      // Paint a natural organic mossy grass & stone embankment along y = 716..738
      // with soft undulating shoreline shadow into Willow Promenade's lake water!
      const wave = Math.round(Math.sin(x * 0.045) * 2.5 + Math.cos(x * 0.11) * 1.5);
      const bankEnd = 728 + wave;
      for (let y = 716; y <= bankEnd + 10; y++) {
        const idx = (y * W + x) * 4;
        if (y < bankEnd - 2) {
          // Lush mossy green grass embankment overhanging the shoreline
          const shade = 0.88 + 0.12 * Math.sin(x * 0.17 + y * 0.4);
          const gr = Math.round(62 * shade), gg = Math.round(92 * shade), gb = Math.round(28 * shade);
          const a = y < 720 ? (y - 715) / 5 : 1;
          blendPixel(canvas, x, y, gr, gg, gb, a * 0.92);
        } else if (y <= bankEnd + 1) {
          // Crisp dark earth / stone shoreline lip
          const a = 0.85;
          blendPixel(canvas, x, y, 48, 56, 36, a);
        } else {
          // Soft dark water reflection shadow fading into Crystal Lake
          const dist = y - (bankEnd + 1);
          const sh = Math.max(0, 1 - dist / 9) * 0.42;
          canvas.data[idx] = Math.round(canvas.data[idx] * (1 - sh) + 28 * sh);
          canvas.data[idx + 1] = Math.round(canvas.data[idx + 1] * (1 - sh) + 58 * sh);
          canvas.data[idx + 2] = Math.round(canvas.data[idx + 2] * (1 - sh) + 74 * sh);
        }
      }
      continue;
    }

    for (let d = -hHalf; d < hHalf; d++) {
      const y = 720 + d;
      const t = (d + hHalf + 0.5) / (hHalf * 2);
      const topI = ((720 - hHalf - 1) * W + x) * 4;
      const botI = ((720 + hHalf) * W + x) * 4;
      const curI = (y * W + x) * 4;
      const mix = 1 - Math.abs(t - 0.5) * 2;
      const blR = canvas.data[topI] * (1 - t) + canvas.data[botI] * t;
      const blG = canvas.data[topI + 1] * (1 - t) + canvas.data[botI + 1] * t;
      const blB = canvas.data[topI + 2] * (1 - t) + canvas.data[botI + 2] * t;
      canvas.data[curI] = Math.round(canvas.data[curI] * (1 - mix * 0.78) + blR * (mix * 0.78));
      canvas.data[curI + 1] = Math.round(canvas.data[curI + 1] * (1 - mix * 0.78) + blG * (mix * 0.78));
      canvas.data[curI + 2] = Math.round(canvas.data[curI + 2] * (1 - mix * 0.78) + blB * (mix * 0.78));
    }
  }
}


/**
 * Landscaped median along the horizontal seam (y = 720).
 * The top row's bottom verge is cut flat at y = 720 straight through the tree
 * canopies that top the bottom row. Cover that cut with a continuous planted
 * verge (grass + real hedge bushes sampled from Market Street's bottom verge),
 * feathered into the grass above and below. Paved pixels (roads, sidewalks,
 * curbs, cul-de-sac ends) and the lake are never painted over, so every
 * north-south street and side road keeps its own shape.
 */
function isPavedPixel(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  // neutral greys: asphalt, stone sidewalks, curbs, crosswalk stripes, lamp posts
  if (mx - mn < 34) return true;
  // warm beige paving / kerb stones
  if (r > 150 && g > 130 && b > 95 && r - b < 95 && Math.abs(r - g) < 40) return true;
  return false;
}

function paintSeamMedian(canvas, marketSrc) {
  // Donor: Market Street bottom verge, real grass + round hedge bushes, no trunks.
  const DX0 = 236, DX1 = 470, DY0 = 664, DY1 = 719;
  const dw = DX1 - DX0, dh = DY1 - DY0;
  const top = 720 - Math.floor(dh / 2); // band starts
  const feather = 7;
  for (let x = 0; x < W; x++) {
    if (x >= 400 && x <= 1105) continue; // Crystal Lake shoreline handled by smoothSeams
    // mirror-tile the donor so repeats don't show a hard join
    const k = Math.floor(x / dw);
    let lx = x % dw;
    if (k % 2 === 1) lx = dw - 1 - lx;
    for (let j = 0; j < dh; j++) {
      const y = top + j;
      const i = (y * W + x) * 4;
      const r = canvas.data[i], g = canvas.data[i + 1], b = canvas.data[i + 2];
      if (isPavedPixel(r, g, b)) continue;
      // water safety
      if (b > g + 10) continue;
      let a = 1;
      if (j < feather) a = (j + 1) / (feather + 1);
      if (dh - 1 - j < feather) a = Math.min(a, (dh - j) / (feather + 1));
      // soften where neighbouring pixels are paved (sidewalk edges): handled by paved skip itself
      copyPixel(canvas, x, y, marketSrc, DX0 + lx, DY0 + j, a);
    }
  }
  // Second pass: soften the hard edge where the median meets paved areas by
  // blending median pixels that sit within 2px of a paved pixel.
}


/**
 * Hide the vertical block seams (x = 1280, 2560, 3840) in the forest bands above
 * North Avenue and in the bottom verge, where neighbouring district edges cut
 * tree canopies along a straight vertical line. Plant a staggered row of real
 * bright bush canopies (sampled from the Market Street forest) along each seam.
 * Paved pixels and anything within 3px of paving are never painted, so paths,
 * sidewalks and roads keep their shape.
 */
function paintVerticalSeamFoliage(canvas, donor) {
  const BX0 = 1430, BX1 = 1484, BY0 = 24, BY1 = 90;
  const bw = BX1 - BX0, bh = BY1 - BY0;
  // dilated paved mask
  const paved = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (isPavedPixel(canvas.data[i], canvas.data[i + 1], canvas.data[i + 2])) paved[y * W + x] = 1;
    }
  }
  const nearPaved = (x, y) => {
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        if (paved[yy * W + xx]) return true;
      }
    }
    return false;
  };
  const stamp = (cx, cy, flip) => {
    const x0 = Math.round(cx - bw / 2), y0 = Math.round(cy - bh / 2);
    for (let j = 0; j < bh; j++) {
      for (let i = 0; i < bw; i++) {
        const x = x0 + i, y = y0 + j;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const ex = (i - bw / 2) / (bw / 2 * 0.96);
        const ey = (j - bh / 2) / (bh / 2 * 0.96);
        const rr = ex * ex + ey * ey;
        if (rr > 1) continue;
        const di = (y * W + x) * 4;
        if (canvas.data[di + 2] > canvas.data[di + 1] + 10) continue; // water
        if (nearPaved(x, y)) continue;
        const a = rr < 0.7 ? 1 : (1 - rr) / 0.3;
        copyPixel(canvas, x, y, donor, flip ? BX1 - 1 - i : BX0 + i, BY0 + j, a);
      }
    }
  };
  for (const sx of [1280, 2560, 3840]) {
    let k = 0;
    for (let y = 20; y < 600; y += 44) {
      stamp(sx + (k % 2 ? 10 : -10), y, k % 2 === 1);
      k++;
    }
  }
}

// ---------------------------------------------------------------------------
// Coordinate transformation & collider geometry helpers
// ---------------------------------------------------------------------------
function makeMapper(ox, oy, spec) {
  const mapY = (y) => {
    if (spec.kind === "identity") return oy + y;
    if (spec.kind === "scale") return oy + Math.round(y * spec.scaleY);
    const { srcRoadTop, srcRoadBot } = spec;
    const dy = ROAD_TOP - srcRoadTop;
    if (y <= srcRoadTop) return oy + y + dy;
    if (y <= srcRoadBot) {
      return oy + Math.round(ROAD_TOP + ((y - srcRoadTop) * (ROAD_BOT - ROAD_TOP)) / (srcRoadBot - srcRoadTop));
    }
    return oy + Math.round(ROAD_BOT + ((y - srcRoadBot) * (BH - ROAD_BOT)) / (BH - srcRoadBot));
  };

  const mapPt = ([x, y]) => [ox + Math.round(x), mapY(y)];

  const mapRect = ([x, y, w, h], extendTop = false) => {
    const x1 = ox + Math.round(x);
    const x2 = ox + Math.round(x + w);
    let y1 = mapY(y);
    const y2 = mapY(y + h);
    if (extendTop && y === 0) y1 = oy;
    return [x1, y1, Math.max(1, x2 - x1), Math.max(1, y2 - y1)];
  };

  return { mapY, mapPt, mapRect, ox, oy };
}

/**
 * Subtract a cut rectangle [cx, cy, cw, ch] from a list of collider rectangles.
 * Any overlapping collider is split into up to 4 non-overlapping remainders.
 */
function subtractCutRect(colliders, cut) {
  const [cx, cy, cw, ch] = cut;
  const cx2 = cx + cw, cy2 = cy + ch;
  const out = [];
  for (const r of colliders) {
    const [rx, ry, rw, rh] = r;
    const rx2 = rx + rw, ry2 = ry + rh;
    const ix1 = Math.max(rx, cx), iy1 = Math.max(ry, cy);
    const ix2 = Math.min(rx2, cx2), iy2 = Math.min(ry2, cy2);
    if (ix1 >= ix2 || iy1 >= iy2) {
      out.push(r);
      continue;
    }
    // Top piece
    if (iy1 > ry) out.push([rx, ry, rw, iy1 - ry]);
    // Bottom piece
    if (iy2 < ry2) out.push([rx, iy2, rw, ry2 - iy2]);
    // Left piece
    if (ix1 > rx) out.push([rx, iy1, ix1 - rx, iy2 - iy1]);
    // Right piece
    if (ix2 < rx2) out.push([ix2, iy1, rx2 - ix2, iy2 - iy1]);
  }
  return out.filter((r) => r[2] > 0 && r[3] > 0);
}

// ---------------------------------------------------------------------------
// Scene builders (matching tools/v8_city.py + Willow Promenade)
// ---------------------------------------------------------------------------
const lamp = (x, y) => [x - 9, y - 22, 18, 24];
const ex = (id, prompt, x, y, w, h, to, at, face = "down", title = null) => {
  const d = { id, prompt, x, y, w, h, kind: "travel", to, at, face };
  if (title) d.title = title;
  return d;
};
const door = (id, prompt, x, y, w, h, to, title, extra = {}) => ({
  id, prompt, x, y, w, h, kind: "door", to, title, ...extra,
});
const deed = (house, title, to, cx, y) => ({
  id: "deed_" + house,
  prompt: "Check the deed: " + title,
  x: cx - 34,
  y,
  w: 68,
  h: 40,
  kind: "deed",
  house,
  title,
  to,
});
const npc = (name, sheet, route, face = "down", idle = 3, id = null) => {
  const d = { name, sheet, route, idle, face };
  if (id) d.id = id;
  return d;
};

function buildUnifiedCityJson() {
  // Exact 4x2 block mappers
  const M = {
    park: makeMapper(0, 0, { kind: "piecewise", srcRoadTop: 579, srcRoadBot: 674 }),
    market: makeMapper(1280, 0, { kind: "piecewise", srcRoadTop: 460, srcRoadBot: 611 }),
    plaza: makeMapper(2560, 0, { kind: "identity" }),
    resid: makeMapper(3840, 0, { kind: "piecewise", srcRoadTop: 480, srcRoadBot: 634 }),
    promenade: makeMapper(0, 720, { kind: "piecewise", srcRoadTop: 578, srcRoadBot: 674 }),
    exchange: makeMapper(1280, 720, { kind: "identity" }),
    crossroads: makeMapper(2560, 720, { kind: "scale", scaleY: ROAD_TOP / BH }),
    arena: makeMapper(3840, 720, { kind: "piecewise", srcRoadTop: 503, srcRoadBot: 629 }),
  };

  let colliders = [];
  const interact = [];
  const npcs = [];

  const addBlockColliders = (mapper, rects, extendTop = true) => {
    for (const r of rects) colliders.push(mapper.mapRect(r, extendTop));
  };

  // ==================== 1. Hollow Park (Col 0, Row 0) ====================
  addBlockColliders(M.park, [
    [0, 0, 110, 237],   // extended from [0, 47, 110, 190] up to y=0 so top canopy strip is solid
    [194, 0, 94, 206],  // extended from [194, 94, 94, 112] up to y=0 (leaves Mine Gate path x=110..194 open!)
    [281, 0, 282, 150], [453, 250, 62, 100], [563, 0, 47, 40], [610, 0, 120, 90],
    [875, 0, 125, 100], [1000, 0, 280, 230], [1140, 273, 140, 190],
    [86, 245, 242, 70],
    [70, 340, 275, 105],
    [730, 120, 210, 255],
    [600, 270, 175, 140], [870, 240, 105, 180],
    [508, 391, 94, 62],
    [445, 456, 320, 82], [883, 440, 280, 98], [1137, 497, 143, 42],
    [625, 125, 70, 70], [966, 140, 70, 65],
    [153, 130, 18, 26], [375, 320, 18, 26], [14, 500, 18, 26], [1158, 520, 18, 26], [598, 668, 18, 26],
    [0, 696, 1280, 24],
  ]);
  {
    const [cx, cy, cw, ch] = M.park.mapRect([120, 440, 200, 60]);
    interact.push({ id: "cart_park", prompt: "Ride the cart", x: cx, y: cy, w: cw, h: ch, kind: "cart", npc: "otto" });
  }
  npcs.push(
    npc("Otto", "npc_4", [M.park.mapPt([300, 480])], "down", 4, "otto"),
    npc("Strolling Mae", "npc_5", [[400, 620], [1000, 620], [1060, 380], [800, 420]].map(M.park.mapPt)),
    npc("Kid Bisi", "npc_2", [[480, 400], [380, 230]].map(M.park.mapPt)),
    npc("Kid Tunde", "npc_3", [[1040, 260], [800, 70]].map(M.park.mapPt)),
  );

  // ==================== 2. Market Street (Col 1, Row 0) ====================
  addBlockColliders(M.market, [
    [0, 0, 227, 414], [273, 0, 735, 414], [1070, 0, 210, 414],
    [227, 0, 46, 286], [1008, 0, 62, 290],
    [178, 412, 18, 26], [306, 412, 18, 26], [919, 412, 18, 26], [1130, 412, 18, 26],
    [0, 670, 1280, 50],
  ]);
  {
    const [x1, y1, w1, h1] = M.market.mapRect([215, 285, 70, 50]);
    const [x2, y2, w2, h2] = M.market.mapRect([1004, 285, 70, 50]);
    interact.push(
      door("door_market", "Enter the Supermarket", x1, y1, w1, h1, "market", "Supermarket"),
      door("door_tools", "Enter the Tool Shop", x2, y2, w2, h2, "toolshop", "Tool Shop"),
    );
  }
  npcs.push(
    npc("Kofi", "npc_2", [[420, 440], [820, 440]].map(M.market.mapPt)),
    npc("Pip", "npc_5", [[900, 650], [360, 650]].map(M.market.mapPt)),
  );

  // ==================== 3. Town Hall Plaza (Col 2, Row 0) ====================
  addBlockColliders(M.plaza, [
    [266, 0, 742, 300], [266, 300, 218, 52], [796, 300, 212, 52],
    [0, 0, 266, 180], [1008, 0, 272, 180], [234, 180, 32, 120], [1008, 180, 38, 120],
    [0, 180, 70, 410], [1210, 180, 70, 410],
    [234, 352, 64, 248], [982, 352, 64, 248],
    [496, 383, 288, 158],
    [356, 403, 66, 40], [856, 403, 66, 40], [352, 488, 66, 40], [852, 488, 66, 40],
    [446, 380, 50, 24], [782, 380, 50, 24],
    lamp(309, 474), lamp(1093 - 140, 474), lamp(486, 578), lamp(786, 578), lamp(193, 584), lamp(1076, 584),
    [0, 686, 1280, 34],
  ]);
  {
    const [dx, dy, dw, dh] = M.plaza.mapRect([590, 300, 100, 60]);
    const [tx, ty, tw, th] = M.plaza.mapRect([520, 548, 80, 50]);
    const [bx, by, bw, bh] = M.plaza.mapRect([664, 540, 56, 40]);
    interact.push(
      door("door_townhall", "Enter the Town Hall", dx, dy, dw, dh, "townhall", "Town Hall"),
      { id: "talk_board", prompt: "Talk to Zara", x: tx, y: ty, w: tw, h: th, kind: "talk", npc: "zara", title: "Task Board" },
      { id: "board_community_city", prompt: "Read the Deepvein Union board", x: bx, y: by, w: bw, h: bh, kind: "talk", npc: "community", title: "Deepvein Union" },
    );
  }
  npcs.push(
    npc("Zara", "npc_5", [M.plaza.mapPt([560, 574])], "down", 4, "zara"),
    npc("Femi", "npc_2", [[380, 580], [900, 580]].map(M.plaza.mapPt)),
    npc("Oma", "npc_3", [[900, 640], [340, 640]].map(M.plaza.mapPt)),
    npc("Ada", "npc_6", [[640, 372], [420, 460]].map(M.plaza.mapPt), "down", 4),
    npc("Sol", "npc_4", [[140, 420], [140, 620], [140, 260]].map(M.plaza.mapPt)),
  );

  // ==================== 4. Lantern Row (Col 3, Row 0) ====================
  addBlockColliders(M.resid, [
    [0, 0, 231, 430], [278, 0, 339, 430], [664, 0, 359, 430], [1070, 0, 210, 430],
    [231, 0, 47, 305], [617, 0, 47, 300], [1023, 0, 47, 297],
    [175, 428, 18, 26], [303, 428, 18, 26], [921, 428, 18, 26], [1135, 428, 18, 26],
    [0, 676, 1280, 44],
  ]);
  interact.push(
    deed("lantern2", "Lantern Cottage", "cottage", M.resid.ox + 254, M.resid.mapY(300)),
    deed("lantern3", "Lantern Lodge", "manor", M.resid.ox + 640, M.resid.mapY(294)),
    deed("lantern5", "Willow Townhouse", "villa", M.resid.ox + 1046, M.resid.mapY(292)),
  );
  npcs.push(npc("Lumi", "npc_3", [[300, 560], [980, 560]].map(M.resid.mapPt)));

  // ==================== 5. Willow Promenade (Col 0, Row 1) ====================
  // Measured directly from city_promenade_v8r2.webp coordinate grid (raw y before +24 shift & +720 oy)
  addBlockColliders(M.promenade, [
    // Top forest, lake water & stone railing
    [0, 0, 405, 110],
    [405, 0, 680, 142],
    [1085, 0, 195, 195],
    [1110, 195, 115, 95],   // big right cherry tree trunk
    // Cafe kiosk, deck & left-side foliage
    [0, 110, 120, 230],
    [115, 70, 270, 250],
    [68, 265, 265, 150],    // lower-left deck (keeps stone walkway x>=335 open!)
    [333, 215, 118, 108],   // upper-right deck seating
    [0, 340, 125, 195],     // left cherry tree & picket fence
    [135, 480, 140, 52],    // bottom-left hedge
    [285, 495, 36, 36],     // bottom-left planter
    // Lakeside willow tree trunks
    [455, 145, 65, 75],
    [985, 145, 65, 75],
    // Upper garden hedges, flower beds, lamps & benches
    [524, 180, 142, 42], [524, 215, 44, 96], [568, 222, 118, 34], [602, 242, 68, 50],
    [822, 180, 144, 42], [922, 215, 44, 96], [802, 222, 120, 34], [822, 242, 68, 50],
    [672, 175, 22, 34], [794, 175, 22, 34],
    // Central crystal wishing well
    [695, 268, 96, 106],
    // Lower garden benches, trees, hedges, flowers & planters
    [602, 392, 64, 50], [435, 380, 82, 105], [524, 360, 44, 130], [568, 375, 42, 105], [445, 482, 185, 50], [652, 492, 42, 40],
    [826, 392, 64, 50], [880, 375, 42, 105], [922, 360, 44, 130], [972, 380, 82, 105], [858, 482, 185, 50], [794, 492, 42, 40],
    // Right bench & right cherry tree (kept < 1226 for West Ave)
    [1088, 298, 66, 56],
    [1150, 340, 76, 195],
    // Sidewalk lamp posts along y = 534..560
    [13, 534, 18, 26], [246, 534, 18, 26], [416, 534, 18, 26], [631, 534, 18, 26], [836, 534, 18, 26], [1046, 534, 18, 26],
    // Bottom verge below South Blvd sidewalk
    [0, 686, 1280, 34],
  ]);
  // Ambient NPC strolling Willow Promenade garden paths & sidewalk (clean walkway route!)
  npcs.push(
    npc(
      "Mina",
      "npc_6",
      [[375, 562], [744, 562], [1112, 562], [1112, 415], [1005, 342], [850, 342], [805, 385], [744, 435], [744, 562]].map(M.promenade.mapPt),
      "down",
      3,
    ),
  );

  // ==================== 6. Crystal Exchange (Col 1, Row 1) ====================
  addBlockColliders(M.exchange, [
    [266, 0, 748, 345], [266, 345, 226, 46], [789, 345, 225, 46],
    [0, 0, 266, 170], [1014, 0, 266, 170], [234, 170, 32, 175], [1014, 170, 32, 175],
    [0, 170, 66, 420], [1214, 170, 66, 420], [234, 345, 64, 255], [982, 345, 64, 255],
    [355, 405, 50, 45], [875, 405, 50, 45], [450, 410, 45, 30], [785, 410, 45, 30],
    [320, 476, 125, 62], [515, 445, 98, 93], [664, 445, 102, 93], [820, 476, 133, 62],
    lamp(309, 474), lamp(956, 474), lamp(521, 466), lamp(750, 466), lamp(480, 578), lamp(792, 578), lamp(188, 584), lamp(1075, 584),
    [0, 686, 1280, 34],
  ]);
  {
    const [dx, dy, dw, dh] = M.exchange.mapRect([590, 345, 100, 50]);
    const [tx, ty, tw, th] = M.exchange.mapRect([600, 560, 90, 50]);
    interact.push(
      door("door_exchange", "Enter the Crystal Exchange", dx, dy, dw, dh, "exchange", "Crystal Exchange", { at: [640, 636], face: "up" }),
      { id: "talk_exchange_ines", prompt: "Talk to Ines", x: tx, y: ty, w: tw, h: th, kind: "talk", npc: "ines", title: "Crystal Exchange" },
    );
  }
  npcs.push(npc("Ines", "npc_3", [M.exchange.mapPt([640, 572])], "down", 4, "ines"));

  // ==================== 7. Hollow Crossroads (Col 2, Row 1) ====================
  addBlockColliders(M.crossroads, [
    [0, 0, 539, 215], [734, 0, 546, 215],
    [0, 437, 539, 178], [734, 437, 546, 178],
    [400, 248, 54, 30], [478, 240, 50, 36], [752, 240, 50, 36], [826, 248, 54, 30], [985, 248, 54, 30],
    [478, 446, 50, 36], [752, 446, 50, 36],
    [530, 268, 18, 22], [728, 268, 18, 22], [522, 372, 18, 22], [522, 456, 18, 22], [733, 372, 18, 22], [733, 456, 18, 22],
    [210, 676, 70, 44], [380, 676, 70, 44], [0, 690, 90, 30], [780, 676, 70, 44], [1000, 676, 70, 44], [1180, 676, 100, 44],
  ], false);
  // Bottom verge below synthesized South Blvd across Col 2
  colliders.push([2560, 720 + 686, 1280, 34]);
  {
    const [hx, hy, hw, hh] = M.crossroads.mapRect([122, 205, 68, 40]);
    interact.push(
      door("door_home", "Go home", hx, hy, hw, hh, "home", "Your House", { house: "starter" }),
      deed("lantern4", "Brickwell House", "cottage", M.crossroads.ox + 334, M.crossroads.mapY(200)),
      deed("north1", "Ridge Manor", "manor", M.crossroads.ox + 919, M.crossroads.mapY(205)),
      deed("lantern6", "Lantern End Cottage", "cottage", M.crossroads.ox + 1078, M.crossroads.mapY(210)),
      deed("orchard1", "Orchard Villa", "villa", M.crossroads.ox + 148, M.crossroads.mapY(600)),
      deed("orchard2", "Orchard Cottage", "cottage", M.crossroads.ox + 356, M.crossroads.mapY(596)),
      deed("exchange1", "Exchange House", "manor", M.crossroads.ox + 938, M.crossroads.mapY(600)),
      deed("park1", "Parkside Cottage", "cottage", M.crossroads.ox + 1125, M.crossroads.mapY(600)),
    );
  }
  npcs.push(
    npc("Nia", "npc_6", [[620, 120], [620, 600]].map(M.crossroads.mapPt)),
    npc("Tobi", "npc_2", [[200, 262], [380, 262]].map(M.crossroads.mapPt)),
  );

  // ==================== 8. Crystal Arena (Col 3, Row 1) ====================
  addBlockColliders(M.arena, [
    [0, 0, 1280, 300], [0, 300, 516, 50], [750, 300, 530, 50],
    [0, 250, 312, 220], [963, 250, 317, 220],
    [312, 190, 65, 230], [898, 190, 65, 230],
    [437, 368, 62, 100], [773, 368, 60, 100], [375, 410, 48, 60], [843, 410, 50, 60],
    [470, 622, 22, 40], [780, 622, 22, 40], [0, 664, 531, 56], [734, 664, 546, 56],
  ]);
  // Also seal the bottom verge below South Blvd sidewalk across Arena center gap (531..734)
  colliders.push([3840 + 531, 720 + 686, 203, 34]);
  {
    const [dx, dy, dw, dh] = M.arena.mapRect([570, 290, 140, 60]);
    interact.push(
      door("door_arena", "Enter the Crystal Arena", dx, dy, dw, dh, "arena", "Crystal Arena", { at: [640, 636], face: "up" }),
    );
  }
  npcs.push(
    npc("Fan Kio", "npc_2", [[560, 420], [720, 420], [640, 560]].map(M.arena.mapPt)),
    npc("Rue", "npc_5", [[200, 560], [1080, 560]].map(M.arena.mapPt)),
  );

  // ==================== Cut 4 Vertical Cross-Street Corridors ====================
  // Guarantees smooth, unobstructed walking between North Blvd (y=602..674) and South Blvd (y=1322..1394)
  // AND smooth T-intersections with Crossroads's middle horizontal road!
  const crossStreetCuts = [
    [1226, 602, 108, 792], // West Avenue (x = 1226..1334)
    [2506, 602, 108, 792], // Central-West Avenue (x = 2506..2614)
    [3135, 602, 128, 792], // Crossroads Central Spine (x = 3135..3263)
    [3786, 602, 108, 792], // East Avenue (x = 3786..3894)
    // Crossroads middle horizontal street meeting Central-West Ave & East Ave
    [2506, 955, 1388, 120],
  ];
  for (const cut of crossStreetCuts) {
    colliders = subtractCutRect(colliders, cut);
  }

  // ==================== Outer World Exits ====================
  interact.push(
    // West edges -> Crystal Lake Dock
    ex("exit_park_w", "Walk to Crystal Lake", 0, 595, 30, 85, "dock", [1180, 620], "left", "Crystal Lake"),
    ex("exit_promenade_w", "Walk to Crystal Lake", 0, 1315, 30, 85, "dock", [1180, 620], "left", "Crystal Lake"),
    // North edges -> Mine Gate (Hollow Park)
    ex("exit_park_n", "Walk up to the Mine Gate", 112, 0, 76, 30, "minegate", [350, 640], "up", "Crystal Mine"),
    ex("exit_park_n2", "Walk up to the Mine Gate", 734, 0, 64, 30, "minegate", [350, 640], "up", "Crystal Mine"),
    // East edges -> Sunfield Farm
    ex("exit_res_e", "Walk to Sunfield Farm", 5090, 595, 30, 85, "farm", [80, 345], "right", "Sunfield Farm"),
    ex("exit_arena_e", "Walk to Sunfield Farm", 5090, 1315, 30, 85, "farm", [80, 345], "right", "Sunfield Farm"),
  );

  // ==================== 8 District Zones ====================
  const zones = [
    { name: "Hollow Park", x: 0, y: 0, w: 1280, h: 720 },
    { name: "Market Street", x: 1280, y: 0, w: 1280, h: 720 },
    { name: "Town Hall Plaza", x: 2560, y: 0, w: 1280, h: 720 },
    { name: "Lantern Row", x: 3840, y: 0, w: 1280, h: 720 },
    { name: "Willow Promenade", x: 0, y: 720, w: 1280, h: 720 },
    { name: "Crystal Exchange", x: 1280, y: 720, w: 1280, h: 720 },
    { name: "Hollow Crossroads", x: 2560, y: 720, w: 1280, h: 720 },
    { name: "Crystal Arena", x: 3840, y: 720, w: 1280, h: 720 },
  ];

  return {
    id: "city",
    width: W,
    height: H,
    city: "Crystal Hollow",
    spawn: [3200, 585],
    ground: "/city/v8/scenes/city_connected_v9.webp",
    sprites: {},
    objects: [],
    colliders,
    interact,
    lights: [],
    smoke: [],
    water: [],
    zones,
    npcs,
    extraSprites: [],
    view: 580,
    charScale: CHAR_SCALE,
    music: "town",
    bg: "#3a5a2a",
  };
}

// ---------------------------------------------------------------------------
// Re-point interior & outer scene exits into unified `city`
// ---------------------------------------------------------------------------
function repointOtherScenes() {
  const land = {
    exit_townhall: ["city", [3200, 380], "down"],
    exit_market: ["city", [1530, 487], "down"],
    exit_toolshop: ["city", [2319, 487], "down"],
    exit_arena: ["city", [4480, 1199], "down"],
    exit_exchange: ["city", [1920, 1140], "down"],
    exit_home: ["city", [2716, 939], "down"],
    exit_farm_town: ["city", [5050, 1356], "left"],
    exit_farm_town2: ["city", [5050, 636], "left"],
    exit_dock_town: ["city", [65, 636], "right"],
    exit_dock_town2: ["city", [65, 1356], "right"],
    exit_minegate_town: ["city", [766, 70], "down"],
  };

  const updated = [];
  for (const f of fs.readdirSync(SCENES_DIR).sort()) {
    if (!f.endsWith(".json")) continue;
    const p = path.join(SCENES_DIR, f);
    const d = JSON.parse(fs.readFileSync(p, "utf8"));
    let changed = false;
    for (const it of d.interact || []) {
      if (land[it.id]) {
        const [to, at, face] = land[it.id];
        it.to = to;
        it.at = at;
        it.face = face;
        changed = true;
        updated.push(`${f}:${it.id} -> ${to}@${JSON.stringify(at)} (${face})`);
      }
    }
    if (changed) {
      fs.writeFileSync(p, JSON.stringify(d));
    }
  }
  return { land, updated };
}

// ---------------------------------------------------------------------------
// Validation & Full 16px-Grid BFS Walkability Test
// ---------------------------------------------------------------------------
function makeHits(scene) {
  const k = scene.charScale ?? 1.15;
  const fw = FEET_W * k;
  const fh = FEET_H * k;
  return (x, y) => {
    const l = x - fw / 2, t = y - fh, r = x + fw / 2, b = y;
    if (l < 0 || r > scene.width || t < 0 || b > scene.height) return true;
    for (const c of scene.colliders) {
      if (l < c[0] + c[2] && r > c[0] && t < c[1] + c[3] && b > c[1]) return true;
    }
    return false;
  };
}

function validateAll(cityScene, land) {
  const errors = [];
  const cityHits = makeHits(cityScene);

  // Load all scenes for cross-scene landing validation
  const byId = {};
  for (const f of fs.readdirSync(SCENES_DIR)) {
    if (!f.endsWith(".json")) continue;
    const d = JSON.parse(fs.readFileSync(path.join(SCENES_DIR, f), "utf8"));
    byId[d.id] = d;
  }

  // 1. Spawn
  if (cityHits(cityScene.spawn[0], cityScene.spawn[1])) {
    errors.push(`city spawn blocked: ${JSON.stringify(cityScene.spawn)}`);
  }

  // 2. Fast-travel destinations
  const fastTravel = [
    ["Hollow Park", [560, 620]],
    ["Market Street", [1920, 620]],
    ["Town Hall Plaza", [3200, 585]],
    ["Lantern Row", [4480, 620]],
    ["Willow Promenade", [640, 1345]],
    ["Crystal Exchange", [1920, 1345]],
    ["Hollow Crossroads", [3198, 1022]],
    ["Crystal Arena", [4480, 1345]],
  ];
  for (const [name, pt] of fastTravel) {
    if (cityHits(pt[0], pt[1])) errors.push(`fast-travel blocked: ${name} ${JSON.stringify(pt)}`);
  }

  // 3. NPC routes
  for (const n of cityScene.npcs) {
    for (const pt of n.route) {
      if (cityHits(pt[0], pt[1])) errors.push(`NPC ${n.name} route point blocked: ${JSON.stringify(pt)}`);
    }
  }

  // 4. All interacts & cross-scene landings
  for (const it of cityScene.interact) {
    const samples = [];
    for (const fx of [0.2, 0.5, 0.8]) {
      for (const fy of [0.3, 0.7, 1.0]) {
        samples.push([it.x + it.w * fx, it.y + it.h * fy]);
      }
    }
    samples.push([it.x + it.w / 2, it.y + it.h + 6]);
    const ok = samples.some(([x, y]) => !cityHits(x, y));
    if (!ok) errors.push(`interact unreachable: ${it.id} (${it.x},${it.y},${it.w},${it.h})`);
    if (it.to && it.at && byId[it.to]) {
      const toHits = makeHits(byId[it.to]);
      if (toHits(it.at[0], it.at[1])) errors.push(`exit ${it.id} lands blocked in ${it.to} at ${JSON.stringify(it.at)}`);
    }
  }

  // 5. All re-pointed scene exits landing in `city`
  for (const [exitId, [to, at]] of Object.entries(land)) {
    if (to === "city" && cityHits(at[0], at[1])) {
      errors.push(`re-pointed ${exitId} lands blocked in city at ${JSON.stringify(at)}`);
    }
  }

  // 6. Full 16px-grid BFS walkability test matching engine.ts!
  const gw = Math.ceil(cityScene.width / CELL);
  const gh = Math.ceil(cityScene.height / CELL);
  const blocked = new Uint8Array(gw * gh);
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      blocked[j * gw + i] = cityHits(i * CELL + CELL / 2, j * CELL + CELL / 2 + 3) ? 1 : 0;
    }
  }

  const nearestFree = (px, py) => {
    const ci = Math.floor(px / CELL), cj = Math.floor(py / CELL);
    for (let r = 0; r <= 3; r++) {
      for (let dj = -r; dj <= r; dj++) {
        for (let di = -r; di <= r; di++) {
          const i = ci + di, j = cj + dj;
          if (i >= 0 && j >= 0 && i < gw && j < gh && !blocked[j * gw + i]) return j * gw + i;
        }
      }
    }
    return -1;
  };

  const startIdx = nearestFree(cityScene.spawn[0], cityScene.spawn[1]);
  const visited = new Uint8Array(gw * gh);
  const queue = new Int32Array(gw * gh);
  let qh = 0, qt = 0;
  if (startIdx >= 0) {
    visited[startIdx] = 1;
    queue[qt++] = startIdx;
  }
  while (qh < qt) {
    const cur = queue[qh++];
    const ci = cur % gw, cj = (cur - ci) / gw;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= gw || nj >= gh) continue;
      const nk = nj * gw + ni;
      if (!blocked[nk] && !visited[nk]) {
        visited[nk] = 1;
        queue[qt++] = nk;
      }
    }
  }

  const isReachable = (px, py) => {
    const idx = nearestFree(px, py);
    return idx >= 0 && visited[idx] === 1;
  };

  // Verify ALL 8 districts & fast-travel points reachable by walking from Town Hall Plaza!
  const districtResults = [];
  for (const [name, pt] of fastTravel) {
    const ok = isReachable(pt[0], pt[1]);
    districtResults.push({ name, pt, ok });
    if (!ok) errors.push(`BFS UNREACHABLE district/fast-travel: ${name} at ${JSON.stringify(pt)}`);
  }

  // Verify ALL 4 vertical cross-street midpoints (y = 1000) reachable!
  const crossMidpoints = [
    ["West Avenue", [1280, 1000]],
    ["Central-West Avenue", [2560, 1000]],
    ["Crossroads Central Spine", [3198, 700]],
    ["East Avenue", [3840, 1000]],
  ];
  for (const [name, pt] of crossMidpoints) {
    if (!isReachable(pt[0], pt[1])) errors.push(`BFS UNREACHABLE cross-street: ${name} at ${JSON.stringify(pt)}`);
  }

  // Verify ALL interacts reachable by walking from Town Hall Plaza!
  let reachableInteracts = 0;
  for (const it of cityScene.interact) {
    const pts = [
      [it.x + it.w / 2, it.y + it.h / 2],
      [it.x + it.w / 2, it.y + it.h + 8],
      [it.x + it.w / 2, it.y - 8],
      [it.x + it.w + 8, it.y + it.h / 2],
      [it.x - 8, it.y + it.h / 2],
    ];
    const ok = pts.some(([x, y]) => !cityHits(x, y) && isReachable(x, y));
    if (ok) reachableInteracts++;
    else errors.push(`BFS UNREACHABLE interact: ${it.id} (${it.x},${it.y},${it.w},${it.h})`);
  }

  // Verify ALL re-pointed scene landings reachable by walking from Town Hall Plaza!
  for (const [exitId, [to, at]] of Object.entries(land)) {
    if (to === "city" && !isReachable(at[0], at[1])) {
      errors.push(`BFS UNREACHABLE landing for ${exitId} at ${JSON.stringify(at)}`);
    }
  }

  return {
    errors,
    walkableCells: qt,
    totalCells: gw * gh,
    districtResults,
    reachableInteracts,
    totalInteracts: cityScene.interact.length,
  };
}

// ---------------------------------------------------------------------------
// Overview & Collider Debug Overlay PNG Export
// ---------------------------------------------------------------------------
async function exportOverviews(cityCanvas, cityScene) {
  fs.mkdirSync(OVERVIEW_DIR, { recursive: true });
  const ow = 2560, oh = 720;
  const basePng = await sharp(cityCanvas.data, { raw: { width: W, height: H, channels: 4 } })
    .resize(ow, oh, { kernel: "lanczos3" })
    .png()
    .toBuffer();

  fs.writeFileSync(OVERVIEW_PNG, basePng);

  // Build SVG overlay at 2560x720 (0.5x scale)
  const s = 0.5;
  const els = [];
  // Colliders in semi-transparent red
  for (const [x, y, w, h] of cityScene.colliders) {
    els.push(`<rect x="${(x * s).toFixed(1)}" y="${(y * s).toFixed(1)}" width="${(w * s).toFixed(1)}" height="${(h * s).toFixed(1)}" fill="rgba(255,40,40,0.34)" stroke="rgba(255,100,100,0.65)" stroke-width="0.8"/>`);
  }
  // Cross-street corridor guides in cyan outline
  for (const [x, y, w, h] of [
    [1226, 602, 108, 792],
    [2506, 602, 108, 792],
    [3135, 602, 128, 792],
    [3786, 602, 108, 792],
  ]) {
    els.push(`<rect x="${x * s}" y="${y * s}" width="${w * s}" height="${h * s}" fill="none" stroke="rgba(0,255,255,0.65)" stroke-width="1.5" stroke-dasharray="5,4"/>`);
  }
  // Interacts: doors/deeds/talk/cart in green, travel exits in blue
  for (const it of cityScene.interact) {
    const isExit = it.kind === "travel";
    const fill = isExit ? "rgba(40,140,255,0.55)" : "rgba(40,240,100,0.55)";
    const stroke = isExit ? "#66ccff" : "#88ffaa";
    els.push(`<rect x="${(it.x * s).toFixed(1)}" y="${(it.y * s).toFixed(1)}" width="${(it.w * s).toFixed(1)}" height="${(it.h * s).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`);
  }
  // NPC routes in yellow
  for (const n of cityScene.npcs) {
    if (n.route.length > 1) {
      const pts = n.route.map(([x, y]) => `${(x * s).toFixed(1)},${(y * s).toFixed(1)}`).join(" ");
      els.push(`<polyline points="${pts}" fill="none" stroke="rgba(255,230,40,0.85)" stroke-width="1.6"/>`);
    }
    for (const [x, y] of n.route) {
      els.push(`<circle cx="${(x * s).toFixed(1)}" cy="${(y * s).toFixed(1)}" r="3" fill="#ffe628" stroke="#000" stroke-width="0.7"/>`);
    }
  }
  // Spawn star in magenta
  els.push(`<circle cx="${cityScene.spawn[0] * s}" cy="${cityScene.spawn[1] * s}" r="6" fill="#ff00ff" stroke="#fff" stroke-width="1.8"/>`);
  // Zone labels
  for (const z of cityScene.zones) {
    els.push(`<rect x="${z.x * s + 6}" y="${z.y * s + 6}" width="175" height="22" rx="4" fill="rgba(0,0,0,0.65)"/>`);
    els.push(`<text x="${z.x * s + 14}" y="${z.y * s + 21}" fill="#fff" font-family="sans-serif" font-size="13" font-weight="bold">${z.name}</text>`);
  }

  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ow}" height="${oh}">${els.join("")}</svg>`);
  await sharp(basePng).composite([{ input: svg }]).png().toFile(COLLIDERS_PNG);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const t0 = Date.now();
  console.log("Loading 8 painted v8 district scenes...");
  const [park, market, plaza, resid, promenade, exchange, crossroads, arena] = await Promise.all([
    loadRGBA("city_park_v8r2.webp"),
    loadRGBA("city_market_row_v8r2.webp"),
    loadRGBA("city_plaza_v8r2.webp"),
    loadRGBA("city_residential_v8r2.webp"),
    loadRGBA("city_promenade_v8r2.webp"),
    loadRGBA("city_exchange_ext_v8r2.webp"),
    loadRGBA("city_crossroads_v8r2.webp"),
    loadRGBA("city_arena_ext_v8r2.webp"),
  ]);

  // Clean forest canopy donor tiles (zero roof tops!)
  const forestTiles = [
    { src: plaza, sx: 0, sy: 0, sw: 240, sh: 100 },
    { src: market, sx: 455, sy: 0, sw: 370, sh: 96 },
    { src: plaza, sx: 1040, sy: 0, sw: 240, sh: 100 },
    { src: exchange, sx: 0, sy: 0, sw: 240, sh: 100 },
  ];

  console.log("Stitching 5120x1440 connected town canvas...");
  const canvas = createCanvas(W, H);

  // Row 0 (y = 0..720)
  paintAlignedBlock(canvas, park, 0, 0, { srcRoadTop: 579, srcRoadBot: 674, topFill: "mirror" }, forestTiles);
  paintAlignedBlock(canvas, market, 1280, 0, { srcRoadTop: 460, srcRoadBot: 611, topFill: "forest" }, forestTiles);
  paintAlignedBlock(canvas, plaza, 2560, 0, { srcRoadTop: 602, srcRoadBot: 674, topFill: "none" }, forestTiles);
  paintAlignedBlock(canvas, resid, 3840, 0, { srcRoadTop: 480, srcRoadBot: 634, topFill: "forest" }, forestTiles);

  // Row 1 (y = 720..1440)
  paintAlignedBlock(canvas, promenade, 0, 720, { srcRoadTop: 578, srcRoadBot: 674, topFill: "mirror" }, forestTiles);
  paintAlignedBlock(canvas, exchange, 1280, 720, { srcRoadTop: 602, srcRoadBot: 674, topFill: "none" }, forestTiles);
  paintCrossroadsBlock(canvas, crossroads, exchange, 2560, 720);
  paintAlignedBlock(canvas, arena, 3840, 720, { srcRoadTop: 503, srcRoadBot: 629, topFill: "forest" }, forestTiles);

  // Smooth forest/grass/shoreline seams before painting the 4 vertical cross-streets
  smoothSeams(canvas, promenade);

  // Plant a continuous landscaped median over the y=720 cut (keeps roads/sidewalks/lake)
  paintSeamMedian(canvas, market);

  // Plant bush rows along the vertical block seams in the forest bands
  // (donor = the freshly stitched canvas, copied before stamping)
  const donorCopy = { data: new Uint8Array(canvas.data), w: W, h: H };
  paintVerticalSeamFoliage(canvas, donorCopy);

  // Paint the 4 seamless vertical cross-streets connecting North Blvd <-> South Blvd
  paintSeamCrossStreet(canvas, crossroads, 1236, 1324, {});                            // 1. West Avenue
  paintSeamCrossStreet(canvas, crossroads, 2516, 2604, { openEast: true });            // 2. Central-West Avenue
  paintCrossroadsCentralSpine(canvas, crossroads);                                     // 3. Crossroads Central Spine
  paintSeamCrossStreet(canvas, crossroads, 3796, 3884, { openWest: true });            // 4. East Avenue

  // Save final 5120x1440 WebP
  console.log(`Encoding ${OUT_WEBP}...`);
  await sharp(canvas.data, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 88, effort: 5 })
    .toFile(OUT_WEBP);
  const webpSize = fs.statSync(OUT_WEBP).size;
  console.log(`Wrote ${OUT_WEBP} (${(webpSize / 1024).toFixed(1)} KB)`);

  // Build and write unified city.json
  const cityScene = buildUnifiedCityJson();
  fs.writeFileSync(path.join(SCENES_DIR, "city.json"), JSON.stringify(cityScene));
  console.log(`Wrote city.json (${cityScene.colliders.length} colliders, ${cityScene.interact.length} interacts, ${cityScene.npcs.length} NPCs, ${cityScene.zones.length} zones)`);

  // Re-point interior & outer scene exits
  const { land, updated } = repointOtherScenes();
  console.log(`Re-pointed ${updated.length} exits across interior/outer scenes:`);
  for (const u of updated) console.log("  " + u);

  // Export overview & collider inspection PNGs
  console.log("Exporting 2560x720 overview and collider overlay PNGs...");
  await exportOverviews(canvas, cityScene);

  // Run full validation + BFS walkability test
  console.log("Running full collider & 16px-grid BFS walkability validation...");
  const val = validateAll(cityScene, land);
  console.log(`BFS reachable cells from Town Hall Plaza [3200,585]: ${val.walkableCells} / ${val.totalCells}`);
  console.log(`Reachable interacts: ${val.reachableInteracts} / ${val.totalInteracts}`);
  for (const d of val.districtResults) {
    console.log(`  [${d.ok ? "OK" : "FAIL"}] ${d.name} ${JSON.stringify(d.pt)}`);
  }
  if (val.errors.length) {
    console.error(`VALIDATION FAILED (${val.errors.length} issues):`);
    for (const e of val.errors) console.error("  - " + e);
    process.exitCode = 1;
  } else {
    console.log(`ALL VALIDATIONS PASSED (0 issues) in ${((Date.now() - t0) / 1000).toFixed(2)}s!`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
