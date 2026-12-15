// Loads pre-keyed transparent PNG sprites & 4x4 directional walk-cycle spritesheets.

export type SpriteKey =
  | 'default'
  | 'azure_ranger'
  | 'ember_smith'
  | 'void_hunter'
  | 'golden_baron'
  | 'npc_mayor'
  | 'npc_quartermaster'
  | 'building_supermarket'
  | 'building_market'
  | 'building_cottage'
  | 'prop_tree'
  | 'prop_geode';

export type CharacterSheetKey =
  | 'default'
  | 'azure_ranger'
  | 'ember_smith'
  | 'void_hunter'
  | 'golden_baron'
  | 'npc_mayor'
  | 'npc_quartermaster';

const SPRITE_URLS: Record<SpriteKey, string> = {
  default: '/sprites/default.png',
  azure_ranger: '/sprites/azure_ranger.png',
  ember_smith: '/sprites/ember_smith.png',
  void_hunter: '/sprites/void_hunter.png',
  golden_baron: '/sprites/golden_baron.png',
  npc_mayor: '/sprites/npc_mayor.png',
  npc_quartermaster: '/sprites/npc_quartermaster.png',
  building_supermarket: '/sprites/building_supermarket.png',
  building_market: '/sprites/building_market.png',
  building_cottage: '/sprites/building_cottage.png',
  prop_tree: '/sprites/prop_tree.png',
  prop_geode: '/sprites/prop_geode.png',
};

const SHEET_URLS: Record<CharacterSheetKey, string> = {
  default: '/sprites/sheets/default_sheet.png',
  azure_ranger: '/sprites/sheets/azure_ranger_sheet.png',
  ember_smith: '/sprites/sheets/ember_smith_sheet.png',
  void_hunter: '/sprites/sheets/void_hunter_sheet.png',
  golden_baron: '/sprites/sheets/golden_baron_sheet.png',
  npc_mayor: '/sprites/sheets/npc_mayor_sheet.png',
  npc_quartermaster: '/sprites/sheets/npc_quartermaster_sheet.png',
};

const spriteCache = new Map<SpriteKey, HTMLImageElement>();
const sheetCache = new Map<CharacterSheetKey, HTMLImageElement>();
let loadingStarted = false;

export function preloadSprites(): void {
  if (loadingStarted || typeof window === 'undefined') return;
  loadingStarted = true;

  (Object.keys(SPRITE_URLS) as SpriteKey[]).forEach((key) => {
    const img = new Image();
    img.onload = () => spriteCache.set(key, img);
    img.src = SPRITE_URLS[key];
  });

  (Object.keys(SHEET_URLS) as CharacterSheetKey[]).forEach((key) => {
    const img = new Image();
    img.onload = () => sheetCache.set(key, img);
    img.src = SHEET_URLS[key];
  });
}

export function getSprite(key: SpriteKey): HTMLImageElement | undefined {
  return spriteCache.get(key);
}

export function getCharacterSheet(key: string): HTMLImageElement | undefined {
  return sheetCache.get(key as CharacterSheetKey);
}
