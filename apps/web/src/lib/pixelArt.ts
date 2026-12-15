import { TILE_SIZE, type TileKind } from '@crystalrush/shared';

// Pre-rendered 32x32 Spellborne / GBA pixel-art tile cache.
// Every tile is crafted with warm, rich pixel textures, outlines, and shading
// (zero flat solid rectangles).

const tileCache = new Map<string, HTMLCanvasElement>();

function makeTile(draw: (ctx: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TILE_SIZE;
  c.height = TILE_SIZE;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    draw(ctx, TILE_SIZE);
  }
  return c;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function getPixelTile(kind: TileKind, variant = 0): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${kind}_${variant}`;
  const cached = tileCache.get(key);
  if (cached) return cached;

  let tile: HTMLCanvasElement;

  switch (kind) {
    case 'grass':
    case 'grass_flower': {
      tile = makeTile((ctx, s) => {
        // Warm autumn-emerald Spellborne sunlit meadow
        px(ctx, 0, 0, s, s, variant % 2 === 0 ? '#699e49' : '#639744');
        // Subtle organic grass texture clusters
        px(ctx, 3, 5, 4, 2, '#5a8b3d');
        px(ctx, 5, 3, 2, 2, '#78af55');
        px(ctx, 18, 12, 4, 2, '#5a8b3d');
        px(ctx, 20, 10, 2, 2, '#78af55');
        px(ctx, 8, 24, 4, 2, '#5a8b3d');
        px(ctx, 25, 26, 3, 2, '#558439');
        px(ctx, 13, 19, 2, 2, '#78af55');

        if (kind === 'grass_flower') {
          const petal = variant === 0 ? '#facc15' : variant === 1 ? '#fb7185' : '#fef08a';
          // Small 16-bit wildflower cluster
          px(ctx, 10, 12, 2, 4, '#3f6b29');
          px(ctx, 8, 10, 6, 4, petal);
          px(ctx, 10, 11, 2, 2, '#fffbeb');
          px(ctx, 21, 20, 2, 4, '#3f6b29');
          px(ctx, 19, 18, 6, 4, variant === 1 ? '#facc15' : '#f472b6');
          px(ctx, 21, 19, 2, 2, '#ffffff');
        }
      });
      break;
    }

    case 'cobble': {
      // Spellborne Yorokobi Town warm terracotta-tan stone road
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#b88c62');
        // Soft paved stone blocks with warm mortar
        px(ctx, 1, 1, 14, 14, '#c4986d');
        px(ctx, 17, 1, 14, 14, '#bf9267');
        px(ctx, 1, 17, 14, 14, '#bf9267');
        px(ctx, 17, 17, 14, 14, '#c79b70');
        // Top highlight edge & bottom shadow edge
        px(ctx, 2, 2, 12, 1, '#d3aa80');
        px(ctx, 18, 2, 12, 1, '#d0a57b');
        px(ctx, 2, 18, 12, 1, '#d0a57b');
        px(ctx, 18, 18, 12, 1, '#d5ad84');
        // Subtle grain dots
        px(ctx, 6, 8, 2, 2, '#ab7f56');
        px(ctx, 24, 22, 2, 2, '#ab7f56');
      });
      break;
    }

    case 'cobble_plaza': {
      // Town Square inlaid sandstone sidewalk / plaza tile
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#a69681');
        px(ctx, 1, 1, 30, 30, '#d7cab6');
        px(ctx, 3, 3, 26, 26, '#cfc0aa');
        // Inner bevel & diamond corner accents
        px(ctx, 2, 2, 28, 1, '#e6dccb');
        px(ctx, 2, 2, 1, 28, '#e6dccb');
        px(ctx, 2, 29, 28, 1, '#b8a892');
        px(ctx, 29, 2, 1, 28, '#b8a892');
        px(ctx, 14, 14, 4, 4, '#bfa88d');
      });
      break;
    }

    case 'dirt_path': {
      // Warm golden-ochre rustic trail with pebble details
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#c89e68');
        px(ctx, 2, 3, 6, 4, '#bd915b');
        px(ctx, 18, 11, 7, 5, '#bd915b');
        px(ctx, 8, 22, 8, 4, '#d4ab74');
        px(ctx, 23, 24, 4, 3, '#a87d4a');
        px(ctx, 12, 8, 3, 2, '#dfb984');
      });
      break;
    }

    case 'pier': {
      // Weathered wooden fishing dock planks with iron nails & water gap underneath
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#2563a8');
        px(ctx, 0, 2, s, s - 4, '#8f5932');
        for (let x = 0; x < s; x += 8) {
          px(ctx, x, 2, 7, s - 4, x % 16 === 0 ? '#a4693d' : '#985f36');
          px(ctx, x + 1, 3, 5, 2, '#ba7e4f');
          // Plank nails
          px(ctx, x + 2, 5, 2, 2, '#4a2e19');
          px(ctx, x + 2, s - 7, 2, 2, '#4a2e19');
        }
        // Bottom edge shadow over water
        px(ctx, 0, s - 3, s, 2, '#1d497a');
      });
      break;
    }

    case 'mine_floor':
    case 'mine_deep': {
      const deep = kind === 'mine_deep';
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, deep ? '#201c31' : '#353147');
        // Rocky flagstones & floor cracks
        px(ctx, 2, 3, 12, 10, deep ? '#28233d' : '#3e3a52');
        px(ctx, 17, 15, 13, 12, deep ? '#26213a' : '#3b374e');
        px(ctx, 4, 21, 9, 7, deep ? '#1a1628' : '#2d2a3d');
        px(ctx, 19, 4, 7, 6, deep ? '#2e2747' : '#46415c');
        // Tiny sparkling crystal flecks on deep mine floor
        if (deep && variant % 2 === 0) {
          px(ctx, 10, 12, 2, 2, '#a855f7');
          px(ctx, 25, 24, 2, 2, '#38bdf8');
        }
      });
      break;
    }

    case 'mine_wall': {
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#14111f');
        // Faceted dark cavern cliff wall with top highlight
        px(ctx, 1, 1, 30, 22, '#2b263d');
        px(ctx, 2, 2, 28, 7, '#3f3857');
        px(ctx, 4, 3, 10, 3, '#524970');
        px(ctx, 18, 4, 8, 3, '#4c4469');
        // Cliff crag shadows
        px(ctx, 1, 23, 30, 8, '#1b1729');
        px(ctx, 9, 10, 2, 12, '#1c182b');
        px(ctx, 22, 12, 2, 10, '#1c182b');
      });
      break;
    }

    case 'farm_soil': {
      // Rich Stardew/Spellborne tilled soil patch with neat furrows & dark border
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#639744');
        px(ctx, 2, 2, s - 4, s - 4, '#543218');
        px(ctx, 3, 3, s - 6, s - 6, '#744825');
        for (let y = 5; y <= 23; y += 6) {
          px(ctx, 5, y, s - 10, 2, '#8a5931');
          px(ctx, 5, y + 2, s - 10, 2, '#5a361a');
        }
      });
      break;
    }

    case 'fence': {
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#639744');
        // Ground shadow
        px(ctx, 2, 24, s - 4, 4, 'rgba(0,0,0,0.22)');
        // Wooden rails
        px(ctx, 0, 12, s, 4, '#7c4a21');
        px(ctx, 0, 12, s, 1, '#a96b38');
        px(ctx, 0, 19, s, 4, '#7c4a21');
        // Posts with dark pixel outline
        px(ctx, 3, 6, 8, 20, '#3d220d');
        px(ctx, 4, 7, 6, 18, '#9a5f2f');
        px(ctx, 5, 7, 4, 3, '#be7e47');
        px(ctx, 21, 6, 8, 20, '#3d220d');
        px(ctx, 22, 7, 6, 18, '#9a5f2f');
        px(ctx, 23, 7, 4, 3, '#be7e47');
      });
      break;
    }

    case 'wall_city': {
      // Cozy Yorokobi low stone-and-hedge town border wall
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#5a8b3d');
        px(ctx, 0, 4, s, 24, '#3b3733');
        px(ctx, 1, 5, 30, 16, '#8c8378');
        px(ctx, 2, 6, 13, 6, '#a89f93');
        px(ctx, 17, 6, 13, 6, '#a0978b');
        px(ctx, 1, 14, 10, 6, '#9c9387');
        px(ctx, 13, 14, 17, 6, '#a49b8f');
        px(ctx, 1, 21, 30, 6, '#696259');
      });
      break;
    }

    case 'lantern': {
      // Elegant Spellborne wrought-iron streetlamp
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#b88c62');
        px(ctx, 1, 1, 30, 30, '#c4986d');
        // Shadow
        px(ctx, 10, 26, 12, 4, 'rgba(0,0,0,0.28)');
        // Iron base & post
        px(ctx, 11, 24, 10, 4, '#1e293b');
        px(ctx, 14, 12, 4, 14, '#334155');
        px(ctx, 15, 12, 1, 14, '#64748b');
        // Warm glowing lantern housing
        px(ctx, 10, 4, 12, 10, '#1e293b');
        px(ctx, 11, 5, 10, 8, '#fbbf24');
        px(ctx, 13, 6, 6, 6, '#fef9c3');
        px(ctx, 9, 3, 14, 2, '#0f172a');
      });
      break;
    }

    default: {
      tile = makeTile((ctx, s) => {
        px(ctx, 0, 0, s, s, '#699e49');
      });
      break;
    }
  }

  tileCache.set(key, tile);
  return tile;
}
