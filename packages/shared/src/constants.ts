import type { ItemId, ShopCatalogItem, SkinCatalogItem } from './types.js';

export const TILE_SIZE = 32;
export const MAP_WIDTH = 68;
export const MAP_HEIGHT = 52;

// Zone bounds (inclusive tile indices)
export const ZONE_BOUNDS = {
  lake: { x1: 0, y1: 0, x2: 19, y2: 51 },
  city: { x1: 20, y1: 0, x2: 47, y2: 31 },
  mine: { x1: 48, y1: 0, x2: 67, y2: 51 },
  farm: { x1: 20, y1: 32, x2: 47, y2: 51 },
} as const;

export const CITY_SPAWN_TILE = { tx: 33, ty: 20 };

// Sponsored cave slots inside the Crystal Mine (East)
export const SPONSOR_CAVE_SLOTS = [
  { slotIndex: 0, entranceTx: 54, entranceTy: 11, bannerTx: 54, bannerTy: 9, crystalTiles: [{ tx: 53, ty: 12 }, { tx: 55, ty: 12 }, { tx: 54, ty: 13 }] },
  { slotIndex: 1, entranceTx: 61, entranceTy: 11, bannerTx: 61, bannerTy: 9, crystalTiles: [{ tx: 60, ty: 12 }, { tx: 62, ty: 12 }, { tx: 61, ty: 13 }] },
  { slotIndex: 2, entranceTx: 61, entranceTy: 28, bannerTx: 61, bannerTy: 26, crystalTiles: [{ tx: 60, ty: 29 }, { tx: 62, ty: 29 }, { tx: 61, ty: 30 }] },
] as const;

export const NPC_LOCATIONS = [
  { id: 'mayor', name: 'Mayor Kai', role: 'Quest NPC', tx: 31, ty: 18, color: '#f59e0b' },
  { id: 'quartermaster', name: 'Quartermaster Briggs', role: 'Starter Gear', tx: 36, ty: 18, color: '#38bdf8' },
  { id: 'supermarket', name: 'City Supermarket', role: 'Tools & Repairs', tx: 25, ty: 15, color: '#10b981' },
  { id: 'market', name: 'Market Stall', role: 'Sell Resources', tx: 41, ty: 15, color: '#fb923c' },
  { id: 'battlepass', name: 'Battle Pass Booth', role: 'CKB/RUSD Skins', tx: 33, ty: 13, color: '#c084fc' },
] as const;

export const RESOURCE_SELL_PRICES: Record<ItemId, { name: string; sellGold: number; icon: string }> = {
  copper_ore: { name: 'Copper Ore', sellGold: 12, icon: '⛏️' },
  quartz_crystal: { name: 'Quartz Crystal', sellGold: 22, icon: '💎' },
  river_perch: { name: 'River Perch', sellGold: 15, icon: '🐟' },
  silver_carp: { name: 'Silver Carp', sellGold: 28, icon: '🐠' },
  sunwheat: { name: 'Sunwheat', sellGold: 14, icon: '🌾' },
  glowberry: { name: 'Glowberry', sellGold: 26, icon: '🫐' },
  seeds: { name: 'Crop Seeds', sellGold: 2, icon: '🌱' },
  stamina_berry: { name: 'Stamina Berry', sellGold: 4, icon: '🍓' },
};

export const SUPERMARKET_CATALOG: ShopCatalogItem[] = [
  {
    id: 'repair_kit',
    name: 'All-Tool Repair Kit',
    description: 'Restores equipped tools back to full durability via instant GOLD Fiber payment.',
    category: 'repair',
    costGold: 20,
  },
  {
    id: 'iron_pickaxe',
    name: 'Iron Pickaxe',
    description: 'Sturdy pickaxe (30 durability) — mines rocks & Void Geodes faster.',
    category: 'tool',
    costGold: 45,
    toolType: 'pickaxe',
    durability: 30,
    tier: 2,
  },
  {
    id: 'pro_rod',
    name: 'Carbon Fishing Rod',
    description: 'Precision fishing rod (30 durability) with wider catch timing.',
    category: 'tool',
    costGold: 40,
    toolType: 'rod',
    durability: 30,
    tier: 2,
  },
  {
    id: 'steel_rake',
    name: 'Steel Farming Rake',
    description: 'Durable rake (30 durability) for rapid crop planting & harvest.',
    category: 'tool',
    costGold: 35,
    toolType: 'rake',
    durability: 30,
    tier: 2,
  },
  {
    id: 'seed_pack',
    name: 'Seed Pack (x5)',
    description: '5 fertile crop seeds for the South Farm Patch.',
    category: 'seed',
    costGold: 10,
  },
  {
    id: 'stamina_berry_pack',
    name: 'Stamina Berries (x3)',
    description: 'Restores +40 stamina each on the go.',
    category: 'consumable',
    costGold: 15,
  },
];

export const BATTLE_PASS_COST_RUSD = 1.5;

export const SKIN_CATALOG: SkinCatalogItem[] = [
  {
    id: 'default',
    name: 'Town Rookie',
    description: 'Classic Yorokobi-inspired traveler tunic.',
    costRusd: 0,
    primaryColor: '#3b82f6',
    accentColor: '#fbbf24',
  },
  {
    id: 'azure_ranger',
    name: 'Azure Lake Ranger',
    description: 'Crisp aqua cloak with silver trim.',
    costRusd: 0.4,
    primaryColor: '#06b6d4',
    accentColor: '#e0f2fe',
  },
  {
    id: 'ember_smith',
    name: 'Ember Mine Smith',
    description: 'Forged crimson vest with molten gold gauntlets.',
    costRusd: 0.6,
    primaryColor: '#ef4444',
    accentColor: '#fde047',
  },
  {
    id: 'void_hunter',
    name: 'Void Crystal Hunter',
    description: 'Battle Pass exclusive — glowing amethyst armor & tool aura.',
    costRusd: 0.8,
    requiresBattlePass: true,
    primaryColor: '#a855f7',
    accentColor: '#38bdf8',
  },
  {
    id: 'golden_baron',
    name: 'Fiber Baron',
    description: 'Battle Pass exclusive — gilded royal cape with shimmering trail.',
    costRusd: 1.2,
    requiresBattlePass: true,
    primaryColor: '#eab308',
    accentColor: '#fef08a',
  },
];

export const HOLD_INVOICE_TTL_MS = 120_000; // 2 minutes to return to City before timeout cancel
export const VOID_GEODE_REWARD_RUSD = 0.25;
export const STARTER_GOLD_REWARD = 50;
export const STARTER_TOOL_DURABILITY = 15;
