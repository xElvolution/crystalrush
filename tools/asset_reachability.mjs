#!/usr/bin/env node
/**
 * CrystalRush Asset Reachability & Trimming Tool
 *
 * Computes exact reachability for all files under apps/web/public/ by:
 *   1. Extracting root scene IDs from CityGame.tsx (SCENES, LAZY_SCENES, HOUSE_INTERIORS)
 *      and v7/ui.tsx (DESTS), plus transitively following every `interact[].to`.
 *   2. Collecting each reachable scene's JSON, `ground` image, `sprites`, `extraSprites`,
 *      object `s` and animated frames `o.s + "_" + i` (0..o.fr-1), and any `setSprite()` swap names.
 *   3. Keeping all dynamically constructed asset directories:
 *      - city/chars/layers/
 *      - city/chars/v8/
 *      - city/v3/icons/
 *      - city/v7/icons/
 *   4. Scanning every file under apps/web/src/** (and next.config.ts) for literal paths
 *      (/city/..., /sprites/..., CSS url(...), image/audio/json paths).
 *
 * Usage:
 *   node tools/asset_reachability.mjs          # Dry-run audit report
 *   node tools/asset_reachability.mjs --move   # Move unreferenced files to /tmp/crystalrush_trimmed_public/
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(REPO_ROOT, "apps/web/public");
const SRC_DIR = path.join(REPO_ROOT, "apps/web/src");
const NEXT_CONFIG = path.join(REPO_ROOT, "apps/web/next.config.ts");
const TRIM_DEST = "/tmp/crystalrush_trimmed_public";

const ALWAYS_KEEP_PREFIXES = [
  "city/chars/layers/",
  "city/chars/v8/",
  "city/v3/icons/",
  "city/v7/icons/",
];

function walkFiles(dir, base = dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, base));
    } else if (entry.isFile()) {
      results.push(path.relative(base, full).split(path.sep).join("/"));
    }
  }
  return results.sort();
}

function fmtBytes(n) {
  if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(2) + " MB";
  if (n >= 1024) return (n / 1024).toFixed(1) + " KB";
  return n + " B";
}

function extractStringArray(content, constName) {
  const re = new RegExp(`const\\s+${constName}\\s*=\\s*\\[([\\s\\S]*?)\\]`);
  const m = re.exec(content);
  if (!m) return [];
  const items = [];
  const strRe = /["']([^"']+)["']/g;
  let sm;
  while ((sm = strRe.exec(m[1]))) items.push(sm[1]);
  return items;
}

function extractDestScenes(content) {
  const m = /const\s+DESTS[^=]*=\s*\[([\s\S]*?)\];/.exec(content);
  if (!m) return [];
  const scenes = [];
  const re = /scene\s*:\s*["']([^"']+)["']/g;
  let sm;
  while ((sm = re.exec(m[1]))) scenes.push(sm[1]);
  return scenes;
}

// Track kept files with reasons: Map<relPath, Set<string>>
const kept = new Map();
const missingRefs = new Map();

function markKeep(relPath, reason) {
  const clean = relPath.replace(/^\/+/, "").split("?")[0].split("#")[0];
  if (!clean) return;
  const full = path.join(PUBLIC_DIR, clean);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    if (!missingRefs.has(clean)) missingRefs.set(clean, new Set());
    missingRefs.get(clean).add(reason);
    return;
  }
  if (!kept.has(clean)) kept.set(clean, new Set());
  kept.get(clean).add(reason);
}

// 1. Collect all public files
const allPublicFiles = walkFiles(PUBLIC_DIR);

// 2. Always-keep dynamic directories
for (const rel of allPublicFiles) {
  for (const prefix of ALWAYS_KEEP_PREFIXES) {
    if (rel.startsWith(prefix)) {
      markKeep(rel, `always-keep:${prefix}`);
    }
  }
}

// 3. Scan apps/web/src/** and next.config.ts for explicit asset references & setSprite calls
const srcFiles = walkFiles(SRC_DIR).map((f) => path.join(SRC_DIR, f));
if (fs.existsSync(NEXT_CONFIG)) srcFiles.push(NEXT_CONFIG);

const swapSprites = new Set();
const codeReferencedPaths = new Set();

for (const file of srcFiles) {
  const relSrc = path.relative(REPO_ROOT, file);
  const text = fs.readFileSync(file, "utf8");

  // Match /city/... or /sprites/... paths (in quotes or CSS url(...))
  const pathRe = /(?:["'`(])(\/(?:city|sprites)\/[A-Za-z0-9_./-]+)(?=["'`)\s,;])/g;
  let m;
  while ((m = pathRe.exec(text))) {
    const p = m[1];
    // Skip directory prefixes like /city/v3/ or /city/v7/icons/
    if (p.endsWith("/")) continue;
    codeReferencedPaths.add(p);
    markKeep(p, `src:${relSrc}`);
  }

  // Match any root-level /filename.ext in public (e.g., favicon, audio, images, json)
  const rootAssetRe = /(?:["'`(])(\/[A-Za-z0-9_./-]+\.(?:png|webp|jpg|jpeg|gif|svg|ico|mp3|ogg|wav|json|woff2?))(?=["'`)\s,;])/gi;
  while ((m = rootAssetRe.exec(text))) {
    const p = m[1];
    codeReferencedPaths.add(p);
    markKeep(p, `src:${relSrc}`);
  }

  // Match setSprite(id, "spriteName")
  const swapRe = /setSprite\s*\(\s*[^,]+,\s*["']([^"']+)["']\s*\)/g;
  while ((m = swapRe.exec(text))) {
    swapSprites.add(m[1]);
    markKeep(`city/v3/sprites/${m[1]}.png`, `setSprite:${relSrc}`);
  }
}

// 4. Transitive scene reachability
const cityGameSrc = fs.readFileSync(path.join(SRC_DIR, "components/city/CityGame.tsx"), "utf8");
const v7UiSrc = fs.readFileSync(path.join(SRC_DIR, "components/city/v7/ui.tsx"), "utf8");

const rootScenes = new Set([
  ...extractStringArray(cityGameSrc, "SCENES"),
  ...extractStringArray(cityGameSrc, "LAZY_SCENES"),
  ...extractStringArray(cityGameSrc, "HOUSE_INTERIORS"),
  ...extractDestScenes(v7UiSrc),
]);

// Also check explicit loadScene("...") calls in src
for (const file of srcFiles) {
  const text = fs.readFileSync(file, "utf8");
  const loadRe = /loadScene\s*\(\s*["']([^"']+)["']/g;
  let m;
  while ((m = loadRe.exec(text))) rootScenes.add(m[1]);
}

const visitedScenes = new Set();
const sceneQueue = [...rootScenes];
const sceneDetails = [];

while (sceneQueue.length > 0) {
  const id = sceneQueue.shift();
  if (visitedScenes.has(id)) continue;
  visitedScenes.add(id);

  const sceneRel = `city/v3/scenes/${id}.json`;
  const sceneFull = path.join(PUBLIC_DIR, sceneRel);
  if (!fs.existsSync(sceneFull)) {
    markKeep(sceneRel, `scene-missing:${id}`);
    continue;
  }

  markKeep(sceneRel, `scene:${id}`);
  const sc = JSON.parse(fs.readFileSync(sceneFull, "utf8"));

  // Ground image: absolute if starts with '/', else relative to /city/v3/
  let groundRel = null;
  if (sc.ground) {
    groundRel = sc.ground.startsWith("/") ? sc.ground.slice(1) : `city/v3/${sc.ground}`;
    markKeep(groundRel, `scene-ground:${id}`);
  }

  // Sprites dict
  const spriteNames = new Set();
  for (const name of Object.keys(sc.sprites ?? {})) spriteNames.add(name);
  for (const name of sc.extraSprites ?? []) spriteNames.add(name);

  // Objects & animated frames
  for (const o of sc.objects ?? []) {
    if (o.s) {
      spriteNames.add(o.s);
      if (o.fr && Number.isInteger(o.fr)) {
        for (let i = 0; i < o.fr; i++) spriteNames.add(`${o.s}_${i}`);
      }
    }
  }

  for (const name of spriteNames) {
    markKeep(`city/v3/sprites/${name}.png`, `scene-sprite:${id}`);
  }

  // Follow interact[].to
  const nextScenes = [];
  for (const it of sc.interact ?? []) {
    if (it.to && typeof it.to === "string") {
      nextScenes.push(it.to);
      if (!visitedScenes.has(it.to)) sceneQueue.push(it.to);
    }
  }

  sceneDetails.push({
    id,
    ground: groundRel,
    spriteCount: spriteNames.size,
    objectCount: (sc.objects ?? []).length,
    nextScenes: [...new Set(nextScenes)],
  });
}

// 5. Partition all public files into kept vs unreferenced
const keptFiles = [];
const unreferencedFiles = [];
let totalBytes = 0;
let keptBytes = 0;
let unrefBytes = 0;

for (const rel of allPublicFiles) {
  const size = fs.statSync(path.join(PUBLIC_DIR, rel)).size;
  totalBytes += size;
  if (kept.has(rel)) {
    keptBytes += size;
    keptFiles.push({ rel, size, reasons: [...kept.get(rel)] });
  } else {
    unrefBytes += size;
    unreferencedFiles.push({ rel, size });
  }
}

// Group helper
function groupByDir(items) {
  const map = new Map();
  for (const item of items) {
    const dir = path.dirname(item.rel);
    if (!map.has(dir)) map.set(dir, { count: 0, bytes: 0, files: [] });
    const g = map.get(dir);
    g.count++;
    g.bytes += item.size;
    g.files.push(item);
  }
  return [...map.entries()].sort((a, b) => b[1].bytes - a[1].bytes);
}

console.log("=== CRYSTALRUSH ASSET REACHABILITY AUDIT ===");
console.log(`Total public files: ${allPublicFiles.length} (${fmtBytes(totalBytes)} / ${totalBytes.toLocaleString()} bytes)`);
console.log(`Kept files:         ${keptFiles.length} (${fmtBytes(keptBytes)} / ${keptBytes.toLocaleString()} bytes)`);
console.log(`Unreferenced files: ${unreferencedFiles.length} (${fmtBytes(unrefBytes)} / ${unrefBytes.toLocaleString()} bytes)`);
console.log(`Savings:            ${((unrefBytes / totalBytes) * 100).toFixed(1)}%`);

console.log(`\n--- Reachable Scenes (${visitedScenes.size}) ---`);
for (const s of sceneDetails.sort((a, b) => a.id.localeCompare(b.id))) {
  console.log(`  ${s.id.padEnd(12)} -> ground=${s.ground} (sprites=${s.spriteCount}, objs=${s.objectCount}, to=[${s.nextScenes.join(", ")}])`);
}

if (missingRefs.size > 0) {
  console.log(`\n--- WARNING: Missing Referenced Assets (${missingRefs.size}) ---`);
  for (const [rel, reasons] of missingRefs) {
    console.log(`  MISSING: ${rel} (from ${[...reasons].join(", ")})`);
  }
}

console.log("\n--- Kept Files by Directory ---");
for (const [dir, g] of groupByDir(keptFiles)) {
  console.log(`  ${dir.padEnd(28)} ${String(g.count).padStart(4)} files  ${fmtBytes(g.bytes).padStart(10)}`);
}

console.log("\n--- Unreferenced Files by Directory ---");
for (const [dir, g] of groupByDir(unreferencedFiles)) {
  console.log(`  ${dir.padEnd(28)} ${String(g.count).padStart(4)} files  ${fmtBytes(g.bytes).padStart(10)}`);
}

console.log("\n--- Unreferenced File Details (excluding city/v3/sprites if >20, summarized) ---");
for (const [dir, g] of groupByDir(unreferencedFiles)) {
  console.log(`\n[${dir}] (${g.count} files, ${fmtBytes(g.bytes)}):`);
  if (g.files.length <= 40) {
    for (const f of g.files.sort((a, b) => b.size - a.size)) {
      console.log(`  ${fmtBytes(f.size).padStart(10)}  ${f.rel}`);
    }
  } else {
    const sorted = [...g.files].sort((a, b) => b.size - a.size);
    for (const f of sorted.slice(0, 10)) {
      console.log(`  ${fmtBytes(f.size).padStart(10)}  ${f.rel}`);
    }
    console.log(`  ... and ${sorted.length - 10} more files in ${dir}`);
  }
}

console.log("\n--- Large Kept Files (> 250 KB; highlighting > 500 KB) ---");
for (const f of keptFiles.filter((x) => x.size > 250 * 1024).sort((a, b) => b.size - a.size)) {
  const tag = f.size > 500 * 1024 ? "[>500KB]" : "[>250KB]";
  console.log(`  ${tag} ${fmtBytes(f.size).padStart(10)}  ${f.rel}  (${f.reasons.join(", ")})`);
}

// 6. Optional --move mode
if (process.argv.includes("--move")) {
  console.log(`\n=== MOVING ${unreferencedFiles.length} UNREFERENCED FILES TO ${TRIM_DEST} ===`);
  let moved = 0;
  for (const f of unreferencedFiles) {
    const src = path.join(PUBLIC_DIR, f.rel);
    const dst = path.join(TRIM_DEST, f.rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.renameSync(src, dst);
    moved++;
  }
  // Prune empty directories under PUBLIC_DIR
  function pruneEmpty(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) pruneEmpty(path.join(dir, entry.name));
    }
    if (dir !== PUBLIC_DIR && fs.readdirSync(dir).length === 0) {
      fs.rmdirSync(dir);
    }
  }
  pruneEmpty(PUBLIC_DIR);
  console.log(`Moved ${moved} files (${fmtBytes(unrefBytes)}) to ${TRIM_DEST}.`);
}
