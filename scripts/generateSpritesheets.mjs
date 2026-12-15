import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const OUT_DIR = '/Users/mac/.gemini/antigravity/scratch/crystalrush/apps/web/public/sprites/sheets';
fs.mkdirSync(OUT_DIR, { recursive: true });

// 4 rows (down=0, left=1, right=2, up=3) x 4 cols (idle, stepL, idle, stepR)
// Each cell is 24x24 pixel art scaled 2x -> 48x48 per cell (192x192 total 4x4 PNG spritesheet)

function hexToRgba(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

const CHARACTERS = {
  default: {
    outline: '#1a1423',
    skin: '#f6c79c',
    skinShade: '#df9f71',
    hair: '#3b2820',
    hairHi: '#5a3e32',
    tunic: '#1d6fd6',
    tunicShade: '#134ea0',
    accent: '#f5b82e', // golden scarf
    pants: '#2c303e',
    boots: '#6e3f20',
    hat: null,
  },
  azure_ranger: {
    outline: '#131d29',
    skin: '#f7cca5',
    skinShade: '#dfa378',
    hair: '#e8c468',
    hairHi: '#fae39c',
    tunic: '#0891b2',
    tunicShade: '#0e667e',
    accent: '#e0f2fe', // silver trim
    pants: '#164e63',
    boots: '#1e3a4c',
    hat: 'headband',
  },
  ember_smith: {
    outline: '#211214',
    skin: '#e8b084',
    skinShade: '#c9885b',
    hair: '#2b1b17',
    hairHi: '#4a312b',
    tunic: '#dc2626',
    tunicShade: '#991b1b',
    accent: '#facc15', // gold gauntlets / goggles
    pants: '#3f332c',
    boots: '#4a2c18',
    hat: 'goggles',
  },
  void_hunter: {
    outline: '#170d26',
    skin: '#ecc5a8',
    skinShade: '#cca083',
    hair: '#4c1d95',
    hairHi: '#7c3aed',
    tunic: '#7e22ce',
    tunicShade: '#581c87',
    accent: '#38bdf8', // glowing cyan pauldrons
    pants: '#2e1065',
    boots: '#1e1b4b',
    hat: 'hood',
  },
  golden_baron: {
    outline: '#1f170c',
    skin: '#f5c79e',
    skinShade: '#db9e70',
    hair: '#5c3a1e',
    hairHi: '#85562e',
    tunic: '#1e3a8a',
    tunicShade: '#172554',
    accent: '#facc15', // gilded cape & crown
    pants: '#1e293b',
    boots: '#78350f',
    hat: 'crown',
  },
  npc_mayor: {
    outline: '#1c1610',
    skin: '#f2c299',
    skinShade: '#d6996b',
    hair: '#94a3b8',
    hairHi: '#cbd5e1',
    tunic: '#d97706',
    tunicShade: '#92400e',
    accent: '#fef3c7', // shirt & glasses
    pants: '#3f3f46',
    boots: '#52341c',
    hat: 'straw',
  },
  npc_quartermaster: {
    outline: '#141a24',
    skin: '#d99b6c',
    skinShade: '#b87a4c',
    hair: '#27201c',
    hairHi: '#443933',
    tunic: '#0284c7',
    tunicShade: '#0369a1',
    accent: '#92400e', // leather belt & pack
    pants: '#334155',
    boots: '#451a03',
    hat: 'cap',
  },
};

function drawFrame(grid, ox, oy, dir, frame, pal) {
  const set = (x, y, hex) => {
    const gx = ox + x;
    const gy = oy + y;
    if (gx < ox || gy < oy || gx >= ox + 24 || gy >= oy + 24) return;
    grid[gy * 96 + gx] = hex;
  };
  const rect = (x, y, w, h, hex) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) set(x + dx, y + dy, hex);
    }
  };

  // Walking bob & stride offsets for frames 0, 1, 2, 3
  const step = frame === 1 ? -1 : frame === 3 ? 1 : 0;
  const bob = frame === 1 || frame === 3 ? -1 : 0;

  if (dir === 'down' || dir === 'up') {
    const isUp = dir === 'up';

    // Legs & Boots (row y=18..22)
    const leftLegY = 18 + (step === -1 ? -1 : 0);
    const rightLegY = 18 + (step === 1 ? -1 : 0);
    // Outlines
    rect(7, leftLegY - 1, 5, 6, pal.outline);
    rect(12, rightLegY - 1, 5, 6, pal.outline);
    // Pants
    rect(8, leftLegY, 3, 2, pal.pants);
    rect(13, rightLegY, 3, 2, pal.pants);
    // Boots
    rect(8, leftLegY + 2, 3, 2, pal.boots);
    rect(13, rightLegY + 2, 3, 2, pal.boots);

    // Torso / Tunic (y=12..18 + bob)
    const ty = 12 + bob;
    rect(6, ty - 1, 12, 8, pal.outline);
    rect(7, ty, 10, 6, pal.tunic);
    rect(7, ty + 4, 10, 2, pal.tunicShade);
    // Belt / Scarf / Accent
    rect(7, ty, 10, 2, pal.accent);
    if (!isUp) {
      rect(11, ty + 2, 2, 2, pal.accent); // scarf tail or crest
    } else if (pal.hat === 'crown' || pal.hat === 'hood') {
      // Cape on back
      rect(8, ty + 1, 8, 5, pal.accent);
    }

    // Swinging Arms
    const lArmY = ty + 1 + (step === 1 ? -1 : step === -1 ? 1 : 0);
    const rArmY = ty + 1 + (step === -1 ? -1 : step === 1 ? 1 : 0);
    rect(4, lArmY - 1, 3, 6, pal.outline);
    rect(5, lArmY, 2, 3, pal.tunicShade);
    rect(5, lArmY + 3, 2, 1, pal.skin);

    rect(17, rArmY - 1, 3, 6, pal.outline);
    rect(17, rArmY, 2, 3, pal.tunicShade);
    rect(17, rArmY + 3, 2, 1, pal.skin);

    // Head (y=3..12 + bob)
    const hy = 3 + bob;
    rect(6, hy, 12, 10, pal.outline);
    if (isUp) {
      // Back of head — full hair/hood
      rect(7, hy + 1, 10, 8, pal.hair);
      rect(8, hy + 2, 8, 3, pal.hairHi);
      rect(7, hy + 8, 10, 1, pal.skinShade); // neck nape
    } else {
      // Front face
      rect(7, hy + 3, 10, 6, pal.skin);
      rect(7, hy + 8, 10, 1, pal.skinShade);
      // Hair bangs
      rect(7, hy + 1, 10, 3, pal.hair);
      rect(8, hy + 1, 6, 2, pal.hairHi);
      set(7, hy + 4, pal.hair);
      set(16, hy + 4, pal.hair);
      // Expressive GBA eyes
      rect(9, hy + 5, 2, 2, '#111827');
      rect(13, hy + 5, 2, 2, '#111827');
      set(9, hy + 5, '#ffffff');
      set(13, hy + 5, '#ffffff');
    }

    // Special headwear
    if (pal.hat === 'crown') {
      rect(8, hy - 2, 8, 3, pal.outline);
      rect(9, hy - 1, 6, 2, '#facc15');
      set(9, hy - 2, '#facc15');
      set(12, hy - 2, '#facc15');
      set(14, hy - 2, '#facc15');
    } else if (pal.hat === 'straw') {
      rect(5, hy + 1, 14, 2, pal.outline);
      rect(6, hy + 1, 12, 1, '#fde047');
      rect(8, hy - 1, 8, 2, '#f59e0b');
    } else if (pal.hat === 'goggles' && !isUp) {
      rect(8, hy + 2, 3, 2, '#38bdf8');
      rect(13, hy + 2, 3, 2, '#38bdf8');
    } else if (pal.hat === 'headband') {
      rect(7, hy + 3, 10, 1, '#e0f2fe');
    } else if (pal.hat === 'cap') {
      rect(7, hy, 10, 3, '#0284c7');
      if (!isUp) rect(7, hy + 2, 11, 1, '#0369a1');
    }
  } else {
    // True Side Profile (left or right)
    const flip = dir === 'left';
    const sx = (x, w = 1) => (flip ? 24 - x - w : x);
    const srect = (x, y, w, h, hex) => rect(sx(x, w), y, w, h, hex);

    // Striding legs (front & back scissor apart on step != 0!)
    const fLegX = 10 + step * 2;
    const bLegX = 10 - step * 2;
    srect(bLegX - 1, 17, 5, 6, pal.outline);
    srect(bLegX, 18, 3, 2, pal.pants);
    srect(bLegX, 20, 3, 2, pal.boots);

    srect(fLegX - 1, 17, 5, 6, pal.outline);
    srect(fLegX, 18, 3, 2, pal.pants);
    srect(fLegX, 20, 3, 2, pal.boots);

    // Side Torso
    const ty = 12 + bob;
    srect(7, ty - 1, 10, 8, pal.outline);
    srect(8, ty, 8, 6, pal.tunic);
    srect(8, ty + 4, 8, 2, pal.tunicShade);
    srect(8, ty, 8, 2, pal.accent);
    // Flowing cape / scarf tail behind character
    srect(6 - Math.abs(step), ty + 1, 2, 3, pal.accent);

    // Side Swinging Arm
    const armX = 10 - step * 2;
    srect(armX - 1, ty + 1, 4, 5, pal.outline);
    srect(armX, ty + 2, 2, 2, pal.tunicShade);
    srect(armX, ty + 4, 2, 1, pal.skin);

    // Side Profile Head
    const hy = 3 + bob;
    srect(7, hy, 11, 10, pal.outline);
    srect(8, hy + 1, 9, 8, pal.hair);
    srect(9, hy + 1, 6, 2, pal.hairHi);
    // Face on front side
    srect(12, hy + 3, 5, 6, pal.skin);
    srect(12, hy + 8, 5, 1, pal.skinShade);
    // Side Eye
    srect(14, hy + 5, 2, 2, '#111827');
    srect(15, hy + 5, 1, 1, '#ffffff');

    if (pal.hat === 'crown') {
      srect(9, hy - 2, 7, 3, pal.outline);
      srect(10, hy - 1, 5, 2, '#facc15');
    } else if (pal.hat === 'straw') {
      srect(6, hy + 1, 13, 2, pal.outline);
      srect(7, hy + 1, 11, 1, '#fde047');
    } else if (pal.hat === 'cap') {
      srect(8, hy, 9, 3, '#0284c7');
      srect(14, hy + 2, 5, 1, '#0369a1');
    } else if (pal.hat === 'headband') {
      srect(8, hy + 3, 9, 1, '#e0f2fe');
    } else if (pal.hat === 'goggles') {
      srect(13, hy + 2, 4, 2, '#38bdf8');
    }
  }
}

const DIRS = ['down', 'left', 'right', 'up'];

async function main() {
  for (const [name, pal] of Object.entries(CHARACTERS)) {
    const grid = new Array(96 * 96).fill(null);

    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        drawFrame(grid, col * 24, row * 24, DIRS[row], col, pal);
      }
    }

    const raw = Buffer.alloc(96 * 96 * 4, 0);
    for (let i = 0; i < grid.length; i++) {
      if (!grid[i]) continue;
      const [r, g, b, a] = hexToRgba(grid[i]);
      raw[i * 4] = r;
      raw[i * 4 + 1] = g;
      raw[i * 4 + 2] = b;
      raw[i * 4 + 3] = a;
    }

    const outPath = path.join(OUT_DIR, `${name}_sheet.png`);
    await sharp(raw, { raw: { width: 96, height: 96, channels: 4 } })
      .resize(192, 192, { kernel: sharp.kernel.nearest })
      .png()
      .toFile(outPath);
    console.log('Generated 4x4 spritesheet:', path.basename(outPath));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
