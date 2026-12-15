import {
  MAP_HEIGHT,
  MAP_WIDTH,
  NPC_LOCATIONS,
  SPONSOR_CAVE_SLOTS,
  TILE_SIZE,
  type FarmPlot,
  type FloatingFeedback,
  type PlayerState,
  type RemotePlayerSnapshot,
  type ResourceNode,
  type SponsorCave,
  type TileKind,
  type ToolType,
} from '@crystalrush/shared';
import { getPixelTile } from './pixelArt';
import { getCharacterSheet, getSprite, type SpriteKey } from './sprites';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface InteractionPrompt {
  x: number;
  y: number;
  keyLabel: string;
  label: string;
}

export interface RenderState {
  tiles: TileKind[][];
  self: PlayerState;
  remotePlayers: RemotePlayerSnapshot[];
  nodes: ResourceNode[];
  farmPlots: FarmPlot[];
  sponsorCaves: SponsorCave[];
  floatingTexts: Array<FloatingFeedback & { createdAt: number }>;
  particles: Particle[];
  shakeUntil: number;
  now: number;
  camX: number;
  camY: number;
  interior: 'none' | 'supermarket';
  interiorPos: { x: number; y: number; dir: string };
  isMoving: boolean;
  nearestPrompt?: InteractionPrompt | null;
}

export const WORLD_SCALE = 2.65; // Intimate Spellborne GBA camera zoom!

// Cozy town props & Spellborne building footprints
const TOWN_BUILDINGS: Array<{
  id: string;
  sprite: SpriteKey | 'battlepass_pavilion';
  x: number; // center x in tile coords
  y: number; // bottom anchor y in tile coords
  w: number; // world px width
  h: number; // world px height
  signLabel: string;
  signColor: string;
}> = [
  {
    id: 'supermarket',
    sprite: 'building_supermarket',
    x: 25.5,
    y: 14.3,
    w: 168,
    h: 138,
    signLabel: 'SUPERMARKET',
    signColor: '#16a34a',
  },
  {
    id: 'battlepass',
    sprite: 'battlepass_pavilion',
    x: 33.5,
    y: 12.6,
    w: 164,
    h: 102,
    signLabel: 'CRYSTAL GUILD',
    signColor: '#7c3aed',
  },
  {
    id: 'market',
    sprite: 'building_market',
    x: 41.5,
    y: 14.3,
    w: 158,
    h: 132,
    signLabel: 'MARKET STALL',
    signColor: '#ea580c',
  },
  {
    id: 'cottage_w',
    sprite: 'building_cottage',
    x: 25.0,
    y: 28.2,
    w: 148,
    h: 134,
    signLabel: 'TOWN HOUSE',
    signColor: '#2563eb',
  },
  {
    id: 'cottage_e',
    sprite: 'building_cottage',
    x: 42.0,
    y: 28.2,
    w: 148,
    h: 134,
    signLabel: 'MINER LODGE',
    signColor: '#2563eb',
  },
];

function drawBattlePassPavilion(ctx: CanvasRenderingContext2D, cx: number, bottomY: number, w: number, h: number) {
  const x = cx - w / 2;
  const y = bottomY - h;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, bottomY - 4, w * 0.48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm cream plaster walls with timber frame
  ctx.fillStyle = '#1e1b2e';
  ctx.fillRect(x + 8, y + 36, w - 16, h - 38);
  ctx.fillStyle = '#f5ebd6';
  ctx.fillRect(x + 11, y + 39, w - 22, h - 44);
  // Dark timber pillars
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(x + 11, y + 39, 8, h - 44);
  ctx.fillRect(x + w - 19, y + 39, 8, h - 44);
  // Arched purple velvet doorway
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(cx - 18, bottomY - 38, 36, 36);
  ctx.fillStyle = '#7e22ce';
  ctx.fillRect(cx - 15, bottomY - 35, 30, 33);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(cx - 18, bottomY - 38, 36, 3);
  // Glowing stained-glass windows
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x + 26, y + 52, 22, 18);
  ctx.fillRect(x + w - 48, y + 52, 22, 18);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(x + 29, y + 55, 7, 7);
  ctx.fillRect(x + w - 45, y + 55, 7, 7);

  // Ornate royal purple shingled roof with gold trim
  ctx.fillStyle = '#1e1033';
  ctx.fillRect(x, y + 6, w, 38);
  ctx.fillStyle = '#6d28d9';
  ctx.fillRect(x + 3, y + 9, w - 6, 32);
  for (let row = 0; row < 4; row++) {
    ctx.fillStyle = row % 2 === 0 ? '#7c3aed' : '#5b21b6';
    ctx.fillRect(x + 4, y + 10 + row * 7, w - 8, 5);
  }
  // Golden ridge & crystal crest
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(x + 2, y + 38, w - 4, 4);
  ctx.fillRect(x + 6, y + 6, w - 12, 4);
  ctx.fillStyle = '#e879f9';
  ctx.beginPath();
  ctx.moveTo(cx, y - 4);
  ctx.lineTo(cx + 12, y + 12);
  ctx.lineTo(cx, y + 26);
  ctx.lineTo(cx - 12, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTownFountain(ctx: CanvasRenderingContext2D, cx: number, cy: number, now: number) {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 34, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer carved stone basin
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 32, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 30, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sparkling animated cyan water basin
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const ripple = 8 + ((now / 70) % 14);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, ripple, ripple * 0.55, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Center crystal pillar & water spray
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(cx - 6, cy - 16, 12, 20);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - 4, cy - 16, 4, 18);

  const bob = Math.sin(now / 220) * 2;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 30 + bob);
  ctx.lineTo(cx + 8, cy - 18 + bob);
  ctx.lineTo(cx, cy - 10 + bob);
  ctx.lineTo(cx - 8, cy - 18 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 2, cy - 24 + bob, 3, 5);
}

function drawWaterTile(ctx: CanvasRenderingContext2D, px: number, py: number, tx: number, ty: number, deep: boolean, now: number, tiles: TileKind[][]) {
  ctx.fillStyle = deep ? '#1d65b8' : '#2e86de';
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

  // Natural sandy/grassy shoreline edge if adjacent to non-water!
  const isWater = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return true;
    const t = tiles[y][x];
    return t === 'water' || t === 'water_deep' || t === 'pier';
  };

  if (!isWater(tx, ty - 1)) {
    ctx.fillStyle = '#d4b483';
    ctx.fillRect(px, py, TILE_SIZE, 5);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(px, py + 5, TILE_SIZE, 2);
  }
  if (!isWater(tx + 1, ty)) {
    ctx.fillStyle = '#d4b483';
    ctx.fillRect(px + TILE_SIZE - 5, py, 5, TILE_SIZE);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(px + TILE_SIZE - 7, py, 2, TILE_SIZE);
  }
  if (!isWater(tx, ty + 1)) {
    ctx.fillStyle = '#d4b483';
    ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
  }
  if (!isWater(tx - 1, ty)) {
    ctx.fillStyle = '#d4b483';
    ctx.fillRect(px, py, 4, TILE_SIZE);
  }

  // Animated GBA water shimmer ripples
  const phase = Math.floor((now / 420 + tx * 0.8 + ty * 0.6) % 4);
  ctx.fillStyle = deep ? '#3b82f6' : '#60a5fa';
  ctx.fillRect(px + 5 + phase * 2, py + 11, 9, 2);
  ctx.fillStyle = 'rgba(224,242,254,0.65)';
  ctx.fillRect(px + 16 - phase * 2, py + 23, 7, 2);

  // Occasional lily pad
  if (!deep && (tx * 7 + ty * 13) % 19 === 0) {
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(px + 16, py + 16, 7, 0.2, Math.PI * 1.9);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(px + 15, py + 13, 4, 4);
  }
}

function drawResourceNode(ctx: CanvasRenderingContext2D, node: ResourceNode, now: number) {
  if (node.depletedUntil > 0) return;
  const px = node.tx * TILE_SIZE;
  const py = node.ty * TILE_SIZE;
  const pulse = 0.72 + Math.sin(now / 260 + node.tx) * 0.28;

  if (node.kind === 'copper_rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(px + 16, py + 26, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#292524';
    ctx.fillRect(px + 3, py + 7, 26, 20);
    ctx.fillStyle = '#57534e';
    ctx.fillRect(px + 5, py + 9, 22, 16);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(px + 6, py + 8, 18, 8);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(px + 9, py + 12, 6, 5);
    ctx.fillRect(px + 18, py + 17, 5, 4);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(px + 10, py + 13, 2, 2);
  } else if (node.kind === 'quartz_rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(px + 16, py + 26, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + 4, py + 11, 24, 16);
    ctx.fillStyle = '#475569';
    ctx.fillRect(px + 6, py + 13, 20, 12);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(px + 9, py + 3, 6, 16);
    ctx.fillRect(px + 17, py + 6, 6, 13);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 10, py + 4, 2, 8);
  } else if (node.kind === 'void_geode') {
    ctx.fillStyle = `rgba(192, 132, 252, ${pulse * 0.35})`;
    ctx.beginPath();
    ctx.arc(px + 16, py + 16, 19, 0, Math.PI * 2);
    ctx.fill();
    const geodeSprite = getSprite('prop_geode');
    if (geodeSprite) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(geodeSprite, px - 4, py - 8, 40, 40);
    } else {
      ctx.fillStyle = '#581c87';
      ctx.fillRect(px + 5, py + 8, 22, 19);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(px + 9, py + 3, 7, 17);
      ctx.fillRect(px + 16, py + 7, 7, 14);
    }
  } else if (node.kind === 'sponsored_crystal') {
    const accent = node.accentColor || '#10b981';
    ctx.fillStyle = accent;
    ctx.globalAlpha = pulse * 0.35;
    ctx.beginPath();
    ctx.arc(px + 16, py + 16, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px + 5, py + 11, 22, 16);
    ctx.fillStyle = accent;
    ctx.fillRect(px + 9, py + 3, 6, 17);
    ctx.fillRect(px + 16, py + 6, 7, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 10, py + 5, 2, 7);
  } else if (node.kind === 'fishing_spot') {
    const r = 6 + Math.sin(now / 300 + node.ty) * 3;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + 16, py + 16, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 14, py + 14, 4, 4);
  }

  if (node.hp < node.maxHp && node.kind !== 'fishing_spot') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(px + 3, py - 6, 26, 5);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px + 4, py - 5, Math.round((24 * node.hp) / node.maxHp), 3);
  }
}

function drawFarmPlot(ctx: CanvasRenderingContext2D, plot: FarmPlot, now: number) {
  const px = plot.tx * TILE_SIZE;
  const py = plot.ty * TILE_SIZE;

  if (plot.stage === 'watered') {
    ctx.fillStyle = 'rgba(23, 37, 84, 0.38)';
    ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(px + 14, py + 15, 4, 9);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(px + 9, py + 12, 6, 4);
    ctx.fillRect(px + 17, py + 12, 6, 4);
  } else if (plot.stage === 'ready') {
    const sway = Math.sin(now / 260 + plot.tx) * 1.5;
    if (plot.crop === 'glowberry') {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(px + 6, py + 9, 20, 17);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(px + 8, py + 10, 16, 14);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(px + 9 + sway, py + 8, 5, 5);
      ctx.fillRect(px + 18 + sway, py + 13, 5, 5);
      ctx.fillStyle = '#f3e8ff';
      ctx.fillRect(px + 10 + sway, py + 9, 2, 2);
    } else {
      ctx.fillStyle = '#a16207';
      ctx.fillRect(px + 7, py + 12, 18, 15);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px + 8 + sway, py + 5, 4, 14);
      ctx.fillRect(px + 14 + sway, py + 4, 4, 15);
      ctx.fillRect(px + 20 + sway, py + 6, 4, 13);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(px + 15 + sway, py + 5, 2, 5);
    }
  }
}

function drawToolOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tool: ToolType,
  swinging: boolean,
  glowing?: boolean
) {
  ctx.save();
  ctx.translate(x + 13, y + 2);
  if (swinging) ctx.rotate(-0.95);
  if (glowing) {
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 10;
  }
  if (tool === 'pickaxe') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1, -6, 3, 14);
    ctx.fillStyle = glowing ? '#e879f9' : '#cbd5e1';
    ctx.fillRect(-6, -8, 13, 4);
  } else if (tool === 'rod') {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, -13, 2, 18);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(2, -13, 1, 10);
  } else {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-1, -6, 3, 14);
    ctx.fillStyle = glowing ? '#38bdf8' : '#e2e8f0';
    ctx.fillRect(-5, -8, 11, 3);
  }
  ctx.restore();
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    name: string;
    spriteKey: SpriteKey;
    dir: string;
    isSelf?: boolean;
    hasHoldLock?: boolean;
    equippedTool?: ToolType;
    swinging?: boolean;
    glowingTool?: boolean;
    questAlert?: string;
    isMoving?: boolean;
    now: number;
  }
) {
  const { x, y, name, spriteKey, dir, isSelf, hasHoldLock, equippedTool, swinging, glowingTool, questAlert, isMoving, now } =
    params;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y + 11, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const sheet = getCharacterSheet(spriteKey);
  if (sheet && sheet.naturalWidth >= 192) {
    // 4x4 directional walk-cycle spritesheet (row 0=down, 1=left, 2=right, 3=up; 4 frames of 48x48)
    const row = dir === 'left' ? 1 : dir === 'right' ? 2 : dir === 'up' ? 3 : 0;
    const col = isMoving ? Math.floor(now / 130) % 4 : 0;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, col * 48, row * 48, 48, 48, Math.round(x - 19), Math.round(y - 26), 38, 38);
  } else {
    const sprite = getSprite(spriteKey);
    if (sprite && sprite.naturalHeight > 0) {
      const drawH = 38;
      const drawW = Math.round((sprite.naturalWidth / sprite.naturalHeight) * drawH);
      ctx.save();
      ctx.translate(x, y + 11);
      if (dir === 'left') ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, -Math.round(drawW / 2), -drawH, drawW, drawH);
      ctx.restore();
    } else {
      ctx.fillStyle = isSelf ? '#3b82f6' : '#f59e0b';
      ctx.fillRect(x - 8, y - 10, 16, 18);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x - 6, y - 19, 12, 10);
    }
  }

  const bob = isMoving ? Math.sin(now / 110) * 1.0 : 0;

  if (equippedTool) {
    drawToolOverlay(ctx, x, y + bob, equippedTool, Boolean(swinging), glowingTool);
  }

  // Pulsing Hold-Invoice crystal orb above head
  if (hasHoldLock) {
    const pulse = 0.65 + Math.sin(now / 180) * 0.35;
    ctx.fillStyle = `rgba(192, 132, 252, ${pulse})`;
    ctx.beginPath();
    ctx.arc(x, y - 34 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 2, y - 36 + bob, 4, 4);
  }

  // Classic floating golden "!" quest marker
  if (questAlert) {
    const qBob = Math.sin(now / 200) * 2.5;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(x - 7, y - 40 + qBob, 14, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x - 6, y - 39 + qBob, 12, 12);
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#09090b';
    ctx.fillText(questAlert, x, y - 30 + qBob);
  }

  // Clean Spellborne nameplate
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  const tw = ctx.measureText(name).width + 8;
  ctx.fillStyle = 'rgba(10, 10, 14, 0.78)';
  ctx.fillRect(x - tw / 2, y + 14, tw, 11);
  ctx.fillStyle = isSelf ? '#fde047' : '#f4f4f5';
  ctx.fillText(name, x, y + 22);
}

function drawPromptBubble(ctx: CanvasRenderingContext2D, prompt: InteractionPrompt, now: number) {
  const bob = Math.sin(now / 240) * 2;
  const text = `[${prompt.keyLabel}] ${prompt.label}`;
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 14;
  const bx = prompt.x - w / 2;
  const by = prompt.y - 44 + bob;

  ctx.fillStyle = '#09090b';
  ctx.fillRect(bx - 1, by - 1, w + 2, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx, by, w, 14);
  ctx.fillStyle = '#09090b';
  ctx.fillText(text, prompt.x, by + 10);
}

/**
 * Walkable Spellborne "Greater Market" Supermarket Interior!
 * Inspired directly by Spellborne's bright checkered-floor market interior.
 */
function renderSupermarketInterior(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  state: RenderState
) {
  const { self, interiorPos, now, nearestPrompt } = state;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#08080a';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Room size in world coordinates: 14 x 11 tiles (448 x 352)
  const roomW = 14 * TILE_SIZE;
  const roomH = 11 * TILE_SIZE;
  const scale = Math.min(2.6, Math.min((canvasW - 140) / roomW, (canvasH - 120) / roomH));
  const offsetX = Math.round((canvasW - roomW * scale) / 2);
  const offsetY = Math.round((canvasH - roomH * scale) / 2);

  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  // Bright emerald-green Spellborne Greater Market outer walls
  ctx.fillStyle = '#15803d';
  ctx.fillRect(-8, -8, roomW + 16, roomH + 16);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(-5, -5, roomW + 10, roomH + 10);

  // Back wall strip
  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(0, 0, roomW, TILE_SIZE * 2);
  ctx.fillStyle = '#d6cfc2';
  ctx.fillRect(0, TILE_SIZE * 2 - 4, roomW, 4);

  // Bright checkered cream-and-tan linoleum floor (just like Greater Market!)
  for (let ty = 2; ty < 11; ty++) {
    for (let tx = 0; tx < 14; tx++) {
      ctx.fillStyle = (tx + ty) % 2 === 0 ? '#f4ebd9' : '#dfc8a6';
      ctx.fillRect(tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
  }

  // Exit doorway mat at bottom center
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(6 * TILE_SIZE, roomH - 4, 2 * TILE_SIZE, 12);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(6 * TILE_SIZE + 4, roomH - 18, 2 * TILE_SIZE - 8, 16);
  ctx.fillStyle = '#fef2f2';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', 7 * TILE_SIZE, roomH - 7);

  // Back wall decor: Shelves, Clock, STAFF Door, Ice Cream / Fiber Cooler Sign
  // Wall shelves
  ctx.fillStyle = '#78350f';
  ctx.fillRect(4 * TILE_SIZE, 10, 68, 36);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(4 * TILE_SIZE + 3, 13, 62, 13);
  ctx.fillRect(4 * TILE_SIZE + 3, 29, 62, 13);
  // Colorful bottles/jars
  const bottleColors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4'];
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = bottleColors[i % bottleColors.length];
    ctx.fillRect(4 * TILE_SIZE + 6 + i * 6, 15, 4, 10);
    ctx.fillStyle = bottleColors[(i + 2) % bottleColors.length];
    ctx.fillRect(4 * TILE_SIZE + 6 + i * 6, 31, 4, 10);
  }

  // Green wall clock
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(7 * TILE_SIZE + 12, 26, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(7 * TILE_SIZE + 12, 26, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(7 * TILE_SIZE + 11, 19, 2, 8);
  ctx.fillRect(7 * TILE_SIZE + 11, 25, 6, 2);

  // Orange STAFF door
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(9 * TILE_SIZE, 12, 34, 52);
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(9 * TILE_SIZE + 3, 15, 28, 46);
  ctx.fillStyle = '#431407';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('STAFF', 9 * TILE_SIZE + 17, 30);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(9 * TILE_SIZE + 25, 38, 4, 4);

  // Fiber Cold Cooler & Sign
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(10.8 * TILE_SIZE, 10, 74, 24);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(10.8 * TILE_SIZE + 3, 13, 68, 18);
  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('FIBER MART!', 10.8 * TILE_SIZE + 37, 25);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(10.8 * TILE_SIZE, 38, 74, 26);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(10.8 * TILE_SIZE + 4, 42, 30, 18);
  ctx.fillRect(10.8 * TILE_SIZE + 40, 42, 30, 18);

  // Bread / Stamina Food wooden rack (left back wall)
  ctx.fillStyle = '#78350f';
  ctx.fillRect(18, 22, 62, 42);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(22, 26, 54, 15);
  ctx.fillRect(22, 45, 54, 15);
  ctx.fillStyle = '#f59e0b';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(26 + i * 12, 30, 9, 8);
    ctx.fillRect(26 + i * 12, 49, 9, 8);
  }
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(30, 12, 38, 11);
  ctx.fillStyle = '#78350f';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('FOOD', 49, 20);

  // Checkout Counter (Center-Top)
  ctx.fillStyle = '#334155';
  ctx.fillRect(4 * TILE_SIZE, 3 * TILE_SIZE, 4.5 * TILE_SIZE, 30);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(4 * TILE_SIZE + 3, 3 * TILE_SIZE + 3, 4.5 * TILE_SIZE - 6, 16);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(4 * TILE_SIZE + 3, 3 * TILE_SIZE + 19, 4.5 * TILE_SIZE - 6, 8);
  // Register & Gold badge
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(5.8 * TILE_SIZE, 3 * TILE_SIZE - 4, 22, 16);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('GOLD UDT', 6.25 * TILE_SIZE, 3 * TILE_SIZE + 26);

  // Shopkeeper behind counter
  drawCharacter(ctx, {
    x: 6.25 * TILE_SIZE,
    y: 2.55 * TILE_SIZE,
    name: 'Clerk Mina',
    spriteKey: 'ember_smith',
    dir: 'down',
    questAlert: '$',
    now,
  });

  // 4 Stocked Market Aisles (2 rows x 2 columns)
  const drawAisle = (ax: number, ay: number, items: string[]) => {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(ax + 3, ay + 40, 96, 8);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(ax, ay, 96, 42);
    ctx.fillStyle = '#a16207';
    ctx.fillRect(ax + 3, ay + 3, 90, 36);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(ax + 5, ay + 6, 86, 12);
    ctx.fillRect(ax + 5, ay + 22, 86, 12);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = items[i % items.length];
      ctx.fillRect(ax + 8 + i * 10, ay + 8, 7, 8);
      ctx.fillStyle = items[(i + 2) % items.length];
      ctx.fillRect(ax + 8 + i * 10, ay + 24, 7, 8);
    }
  };

  drawAisle(2.2 * TILE_SIZE, 5.2 * TILE_SIZE, ['#38bdf8', '#fbbf24', '#94a3b8', '#f87171']);
  drawAisle(8.6 * TILE_SIZE, 5.2 * TILE_SIZE, ['#4ade80', '#facc15', '#c084fc', '#60a5fa']);
  drawAisle(2.2 * TILE_SIZE, 7.8 * TILE_SIZE, ['#ef4444', '#fb923c', '#22c55e', '#facc15']);
  drawAisle(8.6 * TILE_SIZE, 7.8 * TILE_SIZE, ['#a855f7', '#34d399', '#fbbf24', '#f472b6']);

  // Player inside Supermarket
  drawCharacter(ctx, {
    x: interiorPos.x,
    y: interiorPos.y,
    name: self.name,
    spriteKey: self.skin as SpriteKey,
    dir: interiorPos.dir,
    isSelf: true,
    equippedTool: self.tools[self.equippedTool] ? self.equippedTool : undefined,
    glowingTool: Boolean(self.tools[self.equippedTool]?.glowing),
    isMoving: state.isMoving,
    now,
  });

  if (nearestPrompt) {
    drawPromptBubble(ctx, nearestPrompt, now);
  }

  ctx.restore();
}

export function renderWorld(ctx: CanvasRenderingContext2D, canvasW: number, canvasH: number, state: RenderState) {
  if (state.interior === 'supermarket') {
    renderSupermarketInterior(ctx, canvasW, canvasH, state);
    return;
  }

  const {
    tiles,
    self,
    remotePlayers,
    nodes,
    farmPlots,
    sponsorCaves,
    floatingTexts,
    particles,
    shakeUntil,
    now,
    camX,
    camY,
    nearestPrompt,
  } = state;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0a0a0c';
  ctx.fillRect(0, 0, canvasW, canvasH);

  const viewW = canvasW / WORLD_SCALE;
  const viewH = canvasH / WORLD_SCALE;

  let cx = camX;
  let cy = camY;
  if (now < shakeUntil) {
    cx += (Math.random() - 0.5) * 5;
    cy += (Math.random() - 0.5) * 5;
  }

  ctx.scale(WORLD_SCALE, WORLD_SCALE);
  ctx.translate(-Math.round(cx), -Math.round(cy));

  const startTx = Math.max(0, Math.floor(cx / TILE_SIZE) - 2);
  const endTx = Math.min(MAP_WIDTH - 1, Math.ceil((cx + viewW) / TILE_SIZE) + 2);
  const startTy = Math.max(0, Math.floor(cy / TILE_SIZE) - 2);
  const endTy = Math.min(MAP_HEIGHT - 1, Math.ceil((cy + viewH) / TILE_SIZE) + 2);

  // 1. Base ground tiles (skip tree/building tiles — those render as Y-sorted Nano Banana sprites over ground!)
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const kind = tiles[ty][tx];
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;

      if (kind === 'water' || kind === 'water_deep') {
        drawWaterTile(ctx, px, py, tx, ty, kind === 'water_deep', now, tiles);
      } else if (kind === 'gate_city') {
        const plaza = getPixelTile('cobble_plaza', 0);
        if (plaza) ctx.drawImage(plaza, px, py);
        const pulse = 0.45 + Math.sin(now / 280) * 0.25;
        ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(px + 6, py + 14, TILE_SIZE - 12, 4);
      } else if (
        kind === 'building_roof_blue' ||
        kind === 'building_roof_red' ||
        kind === 'building_roof_green' ||
        kind === 'building_roof_purple' ||
        kind === 'building_wall'
      ) {
        const base = getPixelTile('cobble', (tx + ty) % 2);
        if (base) ctx.drawImage(base, px, py);
      } else if (kind === 'tree') {
        const base = getPixelTile('grass', (tx + ty) % 2);
        if (base) ctx.drawImage(base, px, py);
      } else {
        const tile = getPixelTile(kind, (tx * 3 + ty) % 3);
        if (tile) ctx.drawImage(tile, px, py);
      }
    }
  }

  // 2. Cozy Spellborne Yorokobi Town ground props (checkered picnic blanket + crosswalks!)
  const blanketX = 36.5 * TILE_SIZE;
  const blanketY = 23.5 * TILE_SIZE;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#dc2626' : '#fef2f2';
      ctx.fillRect(blanketX + c * 9, blanketY + r * 9, 9, 9);
    }
  }

  // Wooden benches in town square
  const benches = [
    [29.2, 24.4],
    [35.2, 16.4],
  ];
  for (const [bx, by] of benches) {
    const px = bx * TILE_SIZE;
    const py = by * TILE_SIZE;
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(px + 2, py + 15, 42, 6);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(px, py, 44, 16);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(px + 2, py + 2, 40, 5);
    ctx.fillRect(px + 2, py + 9, 40, 5);
  }

  // 3. Farm plots & Mine Sponsored Cave Banners
  for (const plot of farmPlots) {
    drawFarmPlot(ctx, plot, now);
  }

  for (const cave of sponsorCaves) {
    if (cave.status !== 'active') continue;
    const slot = SPONSOR_CAVE_SLOTS[cave.slotIndex];
    if (!slot) continue;
    const bx = slot.bannerTx * TILE_SIZE + 16;
    const by = slot.bannerTy * TILE_SIZE + 8;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(bx - 68, by - 20, 136, 32);
    ctx.strokeStyle = cave.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 68, by - 20, 136, 32);

    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = cave.accentColor;
    ctx.fillText(`★ ${cave.brandName.toUpperCase()}`, bx, by - 7);
    ctx.font = '7px monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(cave.bannerMessage.slice(0, 26), bx, by + 5);
  }

  // 4. Y-Sorted Render Queue (Trees, Buildings, Fountain, Resource Nodes, NPCs, Players!)
  const drawables: Array<{ y: number; draw: () => void }> = [];

  // Lush Nano Banana Trees
  const treeSprite = getSprite('prop_tree');
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      if (tiles[ty][tx] !== 'tree') continue;
      // Sparse density on outer border so trees look lush & overlapping without visual clutter
      if ((ty === 0 || ty === MAP_HEIGHT - 1) && tx % 2 === 1) continue;
      const cxTree = tx * TILE_SIZE + 16;
      const cyTree = ty * TILE_SIZE + 26;
      drawables.push({
        y: cyTree,
        draw: () => {
          ctx.fillStyle = 'rgba(0,0,0,0.24)';
          ctx.beginPath();
          ctx.ellipse(cxTree, cyTree + 2, 18, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          if (treeSprite && treeSprite.naturalHeight > 0) {
            const drawH = 52;
            const drawW = Math.round((treeSprite.naturalWidth / treeSprite.naturalHeight) * drawH);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(treeSprite, cxTree - Math.round(drawW / 2), cyTree - drawH + 4, drawW, drawH);
          } else {
            ctx.fillStyle = '#713f12';
            ctx.fillRect(cxTree - 4, cyTree - 10, 8, 12);
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.arc(cxTree, cyTree - 20, 16, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      });
    }
  }

  // Town Buildings (Nano Banana sprites + Crystal Guild Pavilion)
  for (const b of TOWN_BUILDINGS) {
    const bx = b.x * TILE_SIZE;
    const by = b.y * TILE_SIZE;
    drawables.push({
      y: by - 4,
      draw: () => {
        if (b.sprite === 'battlepass_pavilion') {
          drawBattlePassPavilion(ctx, bx, by, b.w, b.h);
        } else {
          const sp = getSprite(b.sprite);
          ctx.fillStyle = 'rgba(0,0,0,0.26)';
          ctx.beginPath();
          ctx.ellipse(bx, by - 4, b.w * 0.44, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          if (sp && sp.naturalHeight > 0) {
            const drawH = b.h;
            const drawW = Math.round((sp.naturalWidth / sp.naturalHeight) * drawH);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(sp, bx - Math.round(drawW / 2), by - drawH, drawW, drawH);
          }
        }
        // Crisp Spellborne hanging sign above building
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        const sw = ctx.measureText(b.signLabel).width + 12;
        ctx.fillStyle = '#09090b';
        ctx.fillRect(bx - sw / 2, by - b.h - 14, sw, 14);
        ctx.strokeStyle = b.signColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx - sw / 2, by - b.h - 14, sw, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(b.signLabel, bx, by - b.h - 4);
      },
    });
  }

  // Center Town Square Crystal Fountain (north of spawn plaza so spawn is 100% open!)
  drawables.push({
    y: 16.2 * TILE_SIZE,
    draw: () => drawTownFountain(ctx, 33.5 * TILE_SIZE, 16.0 * TILE_SIZE, now),
  });

  // Resource nodes
  for (const node of nodes) {
    drawables.push({
      y: node.ty * TILE_SIZE + 24,
      draw: () => drawResourceNode(ctx, node, now),
    });
  }

  // NPCs
  for (const npc of NPC_LOCATIONS) {
    const nx = npc.tx * TILE_SIZE + 16;
    const ny = npc.ty * TILE_SIZE + 16;
    const spriteKey: SpriteKey =
      npc.id === 'mayor'
        ? 'npc_mayor'
        : npc.id === 'quartermaster'
          ? 'npc_quartermaster'
          : npc.id === 'supermarket'
            ? 'ember_smith'
            : npc.id === 'market'
              ? 'azure_ranger'
              : 'golden_baron';

    let questAlert: string | undefined;
    if (npc.id === 'mayor' && self.questStage === 'talk_mayor') questAlert = '!';
    if (npc.id === 'quartermaster' && self.questStage === 'talk_quartermaster') questAlert = '!';

    drawables.push({
      y: ny,
      draw: () =>
        drawCharacter(ctx, {
          x: nx,
          y: ny,
          name: npc.name,
          spriteKey,
          dir: 'down',
          questAlert,
          now,
        }),
    });
  }

  // Remote players
  for (const rp of remotePlayers) {
    drawables.push({
      y: rp.y,
      draw: () =>
        drawCharacter(ctx, {
          x: rp.x,
          y: rp.y,
          name: rp.name,
          spriteKey: rp.skin as SpriteKey,
          dir: rp.dir,
          hasHoldLock: rp.hasHoldLock,
          equippedTool: rp.equippedTool,
          swinging: Boolean(rp.activeAction && now - rp.activeAction.startedAt < 220),
          glowingTool: rp.battlePassUnlocked,
          now,
        }),
    });
  }

  // Self player
  drawables.push({
    y: self.y,
    draw: () =>
      drawCharacter(ctx, {
        x: self.x,
        y: self.y,
        name: self.name,
        spriteKey: self.skin as SpriteKey,
        dir: self.dir,
        isSelf: true,
        hasHoldLock: self.activeHolds.some((h) => h.status === 'locked'),
        equippedTool: self.tools[self.equippedTool] ? self.equippedTool : undefined,
        swinging: Boolean(self.activeAction && now - self.activeAction.startedAt < 220),
        glowingTool: Boolean(self.tools[self.equippedTool]?.glowing),
        isMoving: state.isMoving,
        now,
      }),
  });

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // 5. Zone directional wooden signposts at City Gates
  const drawGatePost = (tx: number, ty: number, label: string) => {
    const sx = tx * TILE_SIZE;
    const sy = ty * TILE_SIZE;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 10;
    ctx.fillStyle = '#451a03';
    ctx.fillRect(sx - w / 2 - 1, sy - 11, w + 2, 14);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(sx - w / 2, sy - 10, w, 12);
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(label, sx, sy - 1);
  };
  drawGatePost(46.5, 18.6, 'MINE →');
  drawGatePost(21.5, 18.6, '← LAKE');
  drawGatePost(33.5, 30.8, '↓ FARM');

  // 6. Warm golden streetlamp light pools
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      if (tiles[ty][tx] === 'lantern') {
        const lx = tx * TILE_SIZE + 16;
        const ly = ty * TILE_SIZE + 10;
        const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 58);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.30)');
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, 58, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 7. Particles
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // 8. Floating damage / Fiber payout numbers
  for (const ft of floatingTexts) {
    const age = now - ft.createdAt;
    const progress = Math.min(1, age / 1400);
    ctx.globalAlpha = 1 - progress;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#09090b';
    ctx.fillText(ft.text, ft.x + 1, ft.y - progress * 26 + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y - progress * 26);
  }
  ctx.globalAlpha = 1;

  // 9. Floating Interaction Bubble above nearest interactable!
  if (nearestPrompt) {
    drawPromptBubble(ctx, nearestPrompt, now);
  }

  ctx.restore();
}
