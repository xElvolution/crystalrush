import { MAP_HEIGHT, MAP_WIDTH, SPONSOR_CAVE_SLOTS, ZONE_BOUNDS } from './constants.js';
import type { FarmPlot, ResourceNode, ZoneId } from './types.js';

export type TileKind =
  | 'grass'
  | 'grass_flower'
  | 'cobble'
  | 'cobble_plaza'
  | 'dirt_path'
  | 'water'
  | 'water_deep'
  | 'pier'
  | 'mine_floor'
  | 'mine_wall'
  | 'mine_deep'
  | 'farm_soil'
  | 'fence'
  | 'tree'
  | 'wall_city'
  | 'gate_city'
  | 'building_roof_blue'
  | 'building_roof_red'
  | 'building_roof_green'
  | 'building_roof_purple'
  | 'building_wall'
  | 'lantern';

export const SOLID_TILES = new Set<TileKind>([
  'water',
  'water_deep',
  'mine_wall',
  'fence',
  'tree',
  'wall_city',
  'building_roof_blue',
  'building_roof_red',
  'building_roof_green',
  'building_roof_purple',
  'building_wall',
]);

export function getZoneAt(tx: number, ty: number): ZoneId {
  if (tx <= ZONE_BOUNDS.lake.x2) return 'lake';
  if (tx >= ZONE_BOUNDS.mine.x1) return 'mine';
  if (ty >= ZONE_BOUNDS.farm.y1) return 'farm';
  return 'city';
}

export function generateWorldTiles(): TileKind[][] {
  const grid: TileKind[][] = Array.from({ length: MAP_HEIGHT }, () =>
    Array.from({ length: MAP_WIDTH }, () => 'grass' as TileKind)
  );

  // 1. Fill base terrain per zone
  for (let ty = 0; ty < MAP_HEIGHT; ty++) {
    for (let tx = 0; tx < MAP_WIDTH; tx++) {
      const zone = getZoneAt(tx, ty);
      if (zone === 'lake') {
        grid[ty][tx] = (tx + ty) % 11 === 0 ? 'grass_flower' : 'grass';
      } else if (zone === 'city') {
        grid[ty][tx] = (tx + ty) % 13 === 0 ? 'grass_flower' : 'grass';
      } else if (zone === 'mine') {
        grid[ty][tx] = tx > 57 ? 'mine_deep' : 'mine_floor';
      } else if (zone === 'farm') {
        grid[ty][tx] = (tx * 3 + ty) % 9 === 0 ? 'grass_flower' : 'grass';
      }
    }
  }

  // 2. Outer map borders
  for (let tx = 0; tx < MAP_WIDTH; tx++) {
    grid[0][tx] = tx >= 48 ? 'mine_wall' : 'tree';
    grid[1][tx] = tx >= 48 ? 'mine_wall' : 'tree';
    grid[MAP_HEIGHT - 1][tx] = tx >= 48 ? 'mine_wall' : 'tree';
    grid[MAP_HEIGHT - 2][tx] = tx >= 48 ? 'mine_wall' : 'tree';
  }
  for (let ty = 0; ty < MAP_HEIGHT; ty++) {
    grid[ty][0] = 'water_deep';
    grid[ty][1] = 'water_deep';
    grid[ty][MAP_WIDTH - 1] = 'mine_wall';
    grid[ty][MAP_WIDTH - 2] = 'mine_wall';
  }

  // 3. THE CITY (Central Hub: x 20..47, y 8..31)
  // Cobblestone plaza
  for (let ty = 12; ty <= 27; ty++) {
    for (let tx = 22; tx <= 45; tx++) {
      grid[ty][tx] = 'cobble';
    }
  }
  // Inner Town Square
  for (let ty = 17; ty <= 23; ty++) {
    for (let tx = 29; tx <= 38; tx++) {
      grid[ty][tx] = 'cobble_plaza';
    }
  }

  // City walls on perimeter with 3 open gates (West, East, South)
  for (let tx = 21; tx <= 46; tx++) {
    grid[9][tx] = 'wall_city';
    if (tx < 32 || tx > 35) {
      grid[30][tx] = 'wall_city';
    } else {
      grid[30][tx] = 'gate_city';
    }
  }
  for (let ty = 9; ty <= 30; ty++) {
    if (ty < 19 || ty > 22) {
      grid[ty][21] = 'wall_city';
      grid[ty][46] = 'wall_city';
    } else {
      grid[ty][21] = 'gate_city';
      grid[ty][46] = 'gate_city';
    }
  }

  // City Buildings (roof + wall)
  const placeBuilding = (x: number, y: number, w: number, h: number, roof: TileKind) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        grid[y + dy][x + dx] = dy === h - 1 ? 'building_wall' : roof;
      }
    }
  };
  // Supermarket (West-North of City)
  placeBuilding(23, 11, 5, 3, 'building_roof_green');
  // Battle Pass Booth (North Center)
  placeBuilding(31, 10, 5, 2, 'building_roof_purple');
  // Market Stall (East-North of City)
  placeBuilding(39, 11, 5, 3, 'building_roof_red');
  // Cozy Town Cottages (South corners)
  placeBuilding(23, 25, 4, 3, 'building_roof_blue');
  placeBuilding(40, 25, 4, 3, 'building_roof_blue');

  // City Lanterns
  const lanterns = [
    [28, 17], [39, 17], [28, 23], [39, 23],
    [22, 18], [22, 23], [45, 18], [45, 23],
    [31, 29], [36, 29],
  ];
  for (const [lx, ly] of lanterns) {
    grid[ly][lx] = 'lantern';
  }

  // 4. THE RIVER LAKE (West: x 0..19)
  for (let ty = 6; ty <= 44; ty++) {
    for (let tx = 2; tx <= 13; tx++) {
      const dist = Math.hypot((tx - 7) * 1.1, (ty - 21) * 0.65);
      if (dist < 7.5) {
        grid[ty][tx] = dist < 4.5 ? 'water_deep' : 'water';
      }
    }
  }
  // Dirt path from City West Gate to Lake Pier
  for (let tx = 13; tx <= 21; tx++) {
    grid[20][tx] = 'dirt_path';
    grid[21][tx] = 'dirt_path';
  }
  // Wooden Fishing Piers extending into the water
  for (let tx = 10; tx <= 14; tx++) {
    grid[20][tx] = 'pier';
    grid[21][tx] = 'pier';
  }
  for (let tx = 11; tx <= 14; tx++) {
    grid[15][tx] = 'pier';
    grid[26][tx] = 'pier';
  }
  // Shoreline trees
  const lakeTrees = [
    [16, 10], [17, 11], [15, 13], [17, 29], [16, 32], [14, 35], [18, 36],
  ];
  for (const [tx, ty] of lakeTrees) {
    grid[ty][tx] = 'tree';
  }

  // 5. THE CRYSTAL MINE (East: x 48..67)
  // Mine outer rocky walls
  for (let ty = 2; ty < MAP_HEIGHT - 2; ty++) {
    if (ty < 18 || ty > 23) {
      grid[ty][48] = 'mine_wall';
    }
  }
  for (let tx = 48; tx < MAP_WIDTH - 2; tx++) {
    grid[7][tx] = 'mine_wall';
    grid[36][tx] = 'mine_wall';
  }
  // Dirt/stone mine road from City East Gate into the cavern
  for (let tx = 46; tx <= 56; tx++) {
    grid[20][tx] = 'cobble';
    grid[21][tx] = 'cobble';
  }
  // Mine cavern pillars
  const mineWalls = [
    [52, 16], [53, 16], [52, 25], [53, 25],
    [58, 17], [58, 24],
  ];
  for (const [mx, my] of mineWalls) {
    grid[my][mx] = 'mine_wall';
  }
  // Sponsored Cave Alcoves (walls framing the 3 sponsor slots)
  for (const slot of SPONSOR_CAVE_SLOTS) {
    grid[slot.bannerTy][slot.bannerTx - 2] = 'mine_wall';
    grid[slot.bannerTy][slot.bannerTx + 2] = 'mine_wall';
    grid[slot.bannerTy + 1][slot.bannerTx - 2] = 'mine_wall';
    grid[slot.bannerTy + 1][slot.bannerTx + 2] = 'mine_wall';
    grid[slot.bannerTy + 1][slot.bannerTx] = 'lantern';
  }

  // 6. THE FARM PATCH (South: x 20..47, y 32..51)
  // Path from City South Gate into Farm
  for (let ty = 30; ty <= 44; ty++) {
    grid[ty][33] = 'dirt_path';
    grid[ty][34] = 'dirt_path';
  }
  // Wooden fence around farmstead
  for (let tx = 23; tx <= 44; tx++) {
    if (tx < 32 || tx > 35) {
      grid[34][tx] = 'fence';
    }
    grid[46][tx] = 'fence';
  }
  for (let ty = 34; ty <= 46; ty++) {
    grid[ty][23] = 'fence';
    grid[ty][44] = 'fence';
  }
  // Tillable soil patches (West & East of central path)
  for (let ty = 36; ty <= 43; ty += 2) {
    for (let tx = 25; tx <= 31; tx += 2) {
      grid[ty][tx] = 'farm_soil';
    }
    for (let tx = 36; tx <= 42; tx += 2) {
      grid[ty][tx] = 'farm_soil';
    }
  }

  return grid;
}

export function createInitialResourceNodes(): ResourceNode[] {
  const nodes: ResourceNode[] = [];
  let idx = 1;

  // Copper rocks (shallow mine)
  const copperCoords = [
    [50, 15], [51, 18], [50, 23], [51, 26], [54, 19], [54, 22], [53, 29], [50, 31],
  ];
  for (const [tx, ty] of copperCoords) {
    nodes.push({
      id: `copper_${idx++}`,
      kind: 'copper_rock',
      tx,
      ty,
      hp: 3,
      maxHp: 3,
      depletedUntil: 0,
    });
  }

  // Quartz crystals (mid mine)
  const quartzCoords = [
    [56, 15], [56, 26], [59, 19], [59, 22], [57, 31], [56, 11],
  ];
  for (const [tx, ty] of quartzCoords) {
    nodes.push({
      id: `quartz_${idx++}`,
      kind: 'quartz_rock',
      tx,
      ty,
      hp: 4,
      maxHp: 4,
      depletedUntil: 0,
    });
  }

  // Volatile Void Geodes (deep east mine — trigger Fiber Hold Invoices!)
  const geodeCoords = [
    [62, 16], [64, 19], [64, 22], [62, 24], [64, 32],
  ];
  for (const [tx, ty] of geodeCoords) {
    nodes.push({
      id: `geode_${idx++}`,
      kind: 'void_geode',
      tx,
      ty,
      hp: 5,
      maxHp: 5,
      depletedUntil: 0,
    });
  }

  // Fishing spots (adjacent to the wooden piers)
  const fishCoords = [
    [9, 20], [9, 21], [10, 15], [10, 26],
  ];
  for (const [tx, ty] of fishCoords) {
    nodes.push({
      id: `fish_${idx++}`,
      kind: 'fishing_spot',
      tx,
      ty,
      hp: 1,
      maxHp: 1,
      depletedUntil: 0,
    });
  }

  return nodes;
}

export function createInitialFarmPlots(): FarmPlot[] {
  const plots: FarmPlot[] = [];
  let idx = 1;
  for (let ty = 36; ty <= 43; ty += 2) {
    for (let tx = 25; tx <= 31; tx += 2) {
      plots.push({
        id: `plot_${idx++}`,
        tx,
        ty,
        stage: idx % 3 === 0 ? 'ready' : 'empty',
        crop: idx % 2 === 0 ? 'sunwheat' : 'glowberry',
        readyAt: 0,
      });
    }
    for (let tx = 36; tx <= 42; tx += 2) {
      plots.push({
        id: `plot_${idx++}`,
        tx,
        ty,
        stage: idx % 4 === 0 ? 'ready' : 'empty',
        crop: idx % 2 === 0 ? 'glowberry' : 'sunwheat',
        readyAt: 0,
      });
    }
  }
  return plots;
}
