#!/usr/bin/env node
/**
 * Restores the unified 3072x2304 Crystal Hollow city (from commit 6dddff0) with:
 * - Zero stitch seams (single uniform street-grid ground + 506 y-sorted sprites)
 * - High-quality WebP compression for city.webp and home.webp (fast OpenGame loads)
 * - All d305699 tight interior/outer colliders preserved, exits re-pointed to unified city
 * - Full collider + 16px-grid BFS walkability validation across every door, deed, NPC, and exit
 */
import sharp from "sharp";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUB = path.join(ROOT, "apps/web/public");
const SCENES_DIR = path.join(PUB, "city/v3/scenes");
const SPRITES_DIR = path.join(PUB, "city/v3/sprites");

function gitShowBuf(revPath) {
  return execFileSync("git", ["-C", ROOT, "show", revPath], { maxBuffer: 64 * 1024 * 1024 });
}

function hits(sc, x, y) {
  const k = sc.charScale ?? 1;
  const fw = 14 * k, fh = 6 * k;
  const l = x - fw / 2, t = y - fh, r = l + fw, b = y;
  if (l < 0 || r > sc.width || t < 0 || b > sc.height) return true;
  for (const c of sc.colliders) {
    if (l < c[0] + c[2] && r > c[0] && t < c[1] + c[3] && b > c[1]) return true;
  }
  return false;
}

function nearestWalkable(sc, x, y) {
  if (!hits(sc, x, y)) return [x, y];
  for (let r = 4; r <= 120; r += 4) {
    for (const [dx, dy] of [[0, r], [0, -r], [r, 0], [-r, 0], [r, r], [-r, r], [r, -r], [-r, -r]]) {
      if (!hits(sc, x + dx, y + dy)) return [x + dx, y + dy];
    }
  }
  throw new Error(`No walkable point near (${x}, ${y}) in ${sc.id}`);
}

async function main() {
  fs.mkdirSync(SPRITES_DIR, { recursive: true });

  // 1. Restore unified 3072x2304 city.json from 6dddff0
  const city = JSON.parse(gitShowBuf("6dddff0:apps/web/public/city/v3/scenes/city.json").toString("utf8"));
  city.ground = "scenes/city.webp";
  city.view = 560;
  city.bg = "#3a5a2a";

  // Point Arena & Exchange doors directly into their painted interiors (seamless, no redundant exterior screen)
  for (const it of city.interact) {
    if (it.id === "door_arena") {
      it.to = "arena";
      it.at = [640, 636];
      it.face = "up";
    } else if (it.id === "talk_exchange") {
      it.to = "exchange";
      it.at = [640, 636];
      it.face = "up";
    } else if (it.id === "exit_farm") {
      it.to = "farm";
      it.at = [80, 345];
      it.face = "right";
    } else if (it.id === "exit_dock") {
      it.to = "dock";
      it.at = [1180, 620];
      it.face = "left";
    } else if (it.id === "exit_mine") {
      it.to = "minegate";
      it.at = [350, 640];
      it.face = "up";
    }
  }

  // 2. Convert 6dddff0 city.png -> crisp high-quality WebP (~9x smaller)
  const cityPngBuf = gitShowBuf("6dddff0:apps/web/public/city/v3/scenes/city.png");
  const cityWebpPath = path.join(SCENES_DIR, "city.webp");
  await sharp(cityPngBuf).webp({ quality: 92, effort: 6 }).toFile(cityWebpPath);
  console.log(`Encoded city.webp: ${(fs.statSync(cityWebpPath).size / 1024).toFixed(1)} KB (was ${(cityPngBuf.length / 1024).toFixed(1)} KB)`);

  // 3. Restore all 113 sprites declared in city.json from 6dddff0
  const spriteNames = new Set([
    ...Object.keys(city.sprites || {}),
    ...(city.extraSprites || []),
  ]);
  for (const o of city.objects || []) {
    spriteNames.add(o.s);
    if (o.fr) {
      for (let i = 0; i < o.fr; i++) spriteNames.add(`${o.s}_${i}`);
    }
  }
  let restoredSprites = 0;
  for (const name of spriteNames) {
    const dst = path.join(SPRITES_DIR, `${name}.png`);
    const buf = gitShowBuf(`6dddff0:apps/web/public/city/v3/sprites/${name}.png`);
    fs.writeFileSync(dst, buf);
    restoredSprites++;
  }
  console.log(`Restored ${restoredSprites} city sprite PNGs from 6dddff0`);

  // Write unified city.json
  fs.writeFileSync(path.join(SCENES_DIR, "city.json"), JSON.stringify(city));

  // 4. Convert home.png -> home.webp and prune unused sprites map in home.json (objects is [])
  const homeJsonPath = path.join(SCENES_DIR, "home.json");
  const home = JSON.parse(fs.readFileSync(homeJsonPath, "utf8"));
  const homePngPath = path.join(SCENES_DIR, "home.png");
  if (fs.existsSync(homePngPath)) {
    const homeWebpPath = path.join(SCENES_DIR, "home.webp");
    await sharp(homePngPath).webp({ quality: 90, effort: 6 }).toFile(homeWebpPath);
    console.log(`Encoded home.webp: ${(fs.statSync(homeWebpPath).size / 1024).toFixed(1)} KB (was ${(fs.statSync(homePngPath).size / 1024).toFixed(1)} KB)`);
    fs.unlinkSync(homePngPath);
    home.ground = "scenes/home.webp";
  }
  if (!home.objects || home.objects.length === 0) {
    home.sprites = {};
  }
  fs.writeFileSync(homeJsonPath, JSON.stringify(home));

  // 5. Re-point all interior and outer exits back to the unified 3072x2304 city coordinates
  const arenaDoor = city.interact.find((i) => i.id === "door_arena");
  const exchDoor = city.interact.find((i) => i.id === "talk_exchange");
  const arenaLanding = nearestWalkable(city, Math.round(arenaDoor.x + arenaDoor.w / 2), Math.round(arenaDoor.y + arenaDoor.h + 18));
  const exchLanding = nearestWalkable(city, Math.round(exchDoor.x + exchDoor.w / 2), Math.round(exchDoor.y + exchDoor.h + 18));

  const exitMap = {
    exit_townhall: ["city", nearestWalkable(city, 1536, 954), "down"],
    exit_market: ["city", nearestWalkable(city, 304, 1702), "down"],
    exit_toolshop: ["city", nearestWalkable(city, 624, 1702), "down"],
    exit_home: ["city", nearestWalkable(city, 256, 2086), "down"],
    exit_arena: ["city", arenaLanding, "down"],
    exit_exchange: ["city", exchLanding, "down"],
    exit_dock_town: ["city", nearestWalkable(city, 160, 1344), "right"],
    exit_dock_town2: ["city", nearestWalkable(city, 160, 1344), "right"],
    exit_farm_town: ["city", nearestWalkable(city, 2880, 1344), "left"],
    exit_farm_town2: ["city", nearestWalkable(city, 2880, 1344), "left"],
    exit_minegate_town: ["city", nearestWalkable(city, 1536, 176), "down"],
  };

  for (const f of fs.readdirSync(SCENES_DIR).sort()) {
    if (!f.endsWith(".json")) continue;
    const p = path.join(SCENES_DIR, f);
    const d = JSON.parse(fs.readFileSync(p, "utf8"));
    let changed = false;
    for (const it of d.interact || []) {
      if (exitMap[it.id]) {
        const [to, at, face] = exitMap[it.id];
        it.to = to; it.at = at; it.face = face;
        changed = true;
      }
    }
    if (changed) {
      fs.writeFileSync(p, JSON.stringify(d));
      console.log(`Updated exits in ${f}`);
    }
  }

  // 6. Remove obsolete stitched map artifacts under public/city/v8/scenes
  for (const stale of ["city/v8/scenes/city_connected_v9.webp", "city/v8/scenes/city_promenade_v8r2.webp"]) {
    const sp = path.join(PUB, stale);
    if (fs.existsSync(sp)) {
      fs.unlinkSync(sp);
      console.log(`Removed obsolete ${stale}`);
    }
  }
  const v8ScenesDir = path.join(PUB, "city/v8/scenes");
  if (fs.existsSync(v8ScenesDir) && fs.readdirSync(v8ScenesDir).length === 0) {
    fs.rmdirSync(v8ScenesDir);
    const v8Dir = path.join(PUB, "city/v8");
    if (fs.existsSync(v8Dir) && fs.readdirSync(v8Dir).length === 0) fs.rmdirSync(v8Dir);
  }

  // 7. Full validation + BFS walkability on unified city
  const CELL = 16;
  const gw = Math.ceil(city.width / CELL), gh = Math.ceil(city.height / CELL);
  const grid = new Uint8Array(gw * gh);
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      grid[j * gw + i] = hits(city, i * CELL + CELL / 2, j * CELL + CELL / 2 + 3) ? 1 : 0;
    }
  }
  const seen = new Uint8Array(gw * gh);
  const si = Math.floor(city.spawn[0] / CELL), sj = Math.floor(city.spawn[1] / CELL);
  const q = [sj * gw + si];
  seen[q[0]] = 1;
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    const ci = cur % gw, cj = (cur / gw) | 0;
    for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= gw || nj >= gh) continue;
      const nk = nj * gw + ni;
      if (!seen[nk] && !grid[nk]) { seen[nk] = 1; q.push(nk); }
    }
  }
  const isReachable = (x, y) => {
    const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
    for (let dj = -2; dj <= 2; dj++) {
      for (let di = -2; di <= 2; di++) {
        const ni = ci + di, nj = cj + dj;
        if (ni >= 0 && nj >= 0 && ni < gw && nj < gh && seen[nj * gw + ni]) return true;
      }
    }
    return false;
  };

  let issues = 0;
  if (hits(city, city.spawn[0], city.spawn[1])) { console.error("BAD spawn blocked"); issues++; }
  for (const [k, [, at]] of Object.entries(exitMap)) {
    if (hits(city, at[0], at[1]) || !isReachable(at[0], at[1])) {
      console.error(`BAD exit landing ${k} @ ${JSON.stringify(at)}`);
      issues++;
    }
  }
  for (const it of city.interact) {
    const cx = it.x + it.w / 2, cy = it.y + it.h + 6;
    if (!isReachable(cx, cy)) {
      console.error(`BAD interact unreachable ${it.id} @ (${cx}, ${cy})`);
      issues++;
    }
  }
  const fastTravelStops = {
    plaza: nearestWalkable(city, 1536, 1010),
    market: nearestWalkable(city, 464, 1740),
    park: nearestWalkable(city, 1980, 1840),
    arena: arenaLanding,
    exchange: exchLanding,
    lantern: nearestWalkable(city, 720, 2120),
  };
  for (const [name, pt] of Object.entries(fastTravelStops)) {
    if (!isReachable(pt[0], pt[1])) { console.error(`BAD fast travel ${name}`); issues++; }
  }

  console.log(`BFS walkable cells: ${q.length} / ${gw * gh}`);
  console.log("Verified fast travel stops:", JSON.stringify(fastTravelStops));
  console.log("Verified arena/exchange landings:", JSON.stringify({ arenaLanding, exchLanding }));
  console.log(issues === 0 ? "ALL VALIDATION CHECKS PASSED (0 issues)" : `${issues} ISSUES FOUND`);
  if (issues > 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
