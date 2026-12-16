/* Paper-doll compositor for the approved hero64 layers. Layers are 5-level greyscale for skin and hair,
   recoloured here so any skin tone and hair colour can walk in the city. */

export type Action = "walk" | "mine" | "fish" | "farm";
export type BodyType = "m" | "f";
export type HairStyle = "messy" | "shaggy" | "braid";
export type Outfit = "miner" | "fisher" | "farmer" | "mayor" | "councillor" | "cashier" | "smith" | "clerk" | "usher";
export type Hat = "hardhat" | "beanie" | "straw" | "tophat" | null;

export interface Look { bt: BodyType; skin: number; hair: HairStyle; hairColor: string; outfit: Outfit; hat: Hat }

const LEVELS = [240, 190, 140, 90, 40];
const ramp = (s: string) => s.split(" ").map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);

export const SKINS: Record<number, { name: string; ramp: string }> = {
  1: { name: "Fair", ramp: "ffeadb f9d2b8 e6ad8f c58468 6e3a2e" },
  2: { name: "Light", ramp: "fde0c0 f2c09a d99c74 b4744f 5e3222" },
  3: { name: "Tan", ramp: "f0c49a dfa575 c2825a 9a5e3e 50291a" },
  4: { name: "Brown", ramp: "d6a070 b97d50 99603a 74432a 3c1e12" },
  5: { name: "Deep", ramp: "a8704a 8a5534 6c3e24 4e2a18 26120a" },
  6: { name: "Ebony", ramp: "7e5034 643c22 4c2b17 341b0e 180a05" },
};
export const HAIRS: Record<string, { name: string; ramp: string }> = {
  black: { name: "Black", ramp: "5e5a7c 3c3a56 2a283f 1c1a2c 0c0a16" },
  brown: { name: "Brown", ramp: "b47e52 8a5634 683e24 4a2a18 24120a" },
  auburn: { name: "Auburn", ramp: "ee8c5c ca5c33 9e3f22 712a16 361206" },
  blonde: { name: "Blonde", ramp: "fff0a8 f0cc68 cc9e40 98702a 4a3210" },
  teal: { name: "Teal", ramp: "9cf2e2 4ec8bc 2c9a98 1c6a70 0a3236" },
  rose: { name: "Rose", ramp: "ffc8e8 e892c8 c064a4 8a4078 421a3a" },
  silver: { name: "Silver", ramp: "ffffff e0e3ec b5b9cc 8b8fa6 42465c" },
};
export const HAIR_STYLES: { id: HairStyle; name: string }[] = [
  { id: "messy", name: "Tousled" }, { id: "shaggy", name: "Shaggy" }, { id: "braid", name: "Braid" },
];

export interface Starter { id: 1 | 2 | 3; name: string; role: string; tool: string; toolIcon: string; perk: string; perkDetail: string; look: Look; action: Action }
export const STARTERS: Starter[] = [
  { id: 1, name: "Miner", role: "Miner guy", tool: "Iron Pickaxe", toolIcon: "pickaxe", perk: "Deep Vein", perkDetail: "Ore nodes break 25% faster and crystal shards drop more often.", action: "mine",
    look: { bt: "m", skin: 3, hair: "messy", hairColor: "brown", outfit: "miner", hat: "hardhat" } },
  { id: 2, name: "Fisher", role: "Fisher guy", tool: "Willow Rod", toolIcon: "rod", perk: "Calm Waters", perkDetail: "The catch zone on the reel is wider and rare fish bite sooner.", action: "fish",
    look: { bt: "m", skin: 2, hair: "shaggy", hairColor: "black", outfit: "fisher", hat: "beanie" } },
  { id: 3, name: "Farmer", role: "Farmer girl", tool: "Garden Hoe", toolIcon: "rake", perk: "Green Thumb", perkDetail: "Crops ripen 30% faster and every harvest yields one extra bundle.", action: "farm",
    look: { bt: "f", skin: 2, hair: "braid", hairColor: "auburn", outfit: "farmer", hat: "straw" } },
];

const imgCache = new Map<string, Promise<HTMLImageElement>>();
function img(name: string) {
  let p = imgCache.get(name);
  if (!p) {
    p = new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(name)); im.src = "/city/chars/layers/" + name + ".png"; });
    imgCache.set(name, p);
  }
  return p;
}

function recolor(im: HTMLImageElement, r: string) {
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d")!; x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), px = d.data, rp = ramp(r);
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    let k = 0, best = 999;
    for (let j = 0; j < 5; j++) { const dd = Math.abs(px[i] - LEVELS[j]); if (dd < best) { best = dd; k = j; } }
    px[i] = rp[k][0]; px[i + 1] = rp[k][1]; px[i + 2] = rp[k][2];
  }
  x.putImageData(d, 0, 0);
  return c;
}

const sheetCache = new Map<string, Promise<HTMLCanvasElement>>();
export function lookKey(l: Look, a: Action) { return [l.bt, l.skin, l.hair, l.hairColor, l.outfit, l.hat ?? "-", a].join("."); }

/** Compose a 256x256 sheet: columns are down, left, up, right; rows are 4 frames. */
export function composeSheet(l: Look, action: Action = "walk"): Promise<HTMLCanvasElement> {
  const key = lookKey(l, action);
  let p = sheetCache.get(key);
  if (p) return p;
  p = (async () => {
    const tool = action !== "walk";
    const names = [
      tool ? "toolback_" + l.bt + "_" + action : null,
      "body_" + l.bt + "_" + action,
      "outfit_" + l.outfit + "_" + l.bt + "_" + action,
      "face_" + l.bt + "_" + action,
      "hair_" + l.hair + "_" + action,
      l.hat ? "hat_" + l.hat + "_" + action : null,
      tool ? "toolfront_" + l.bt + "_" + action : null,
    ];
    const ims = await Promise.all(names.map((n) => (n ? img(n) : Promise.resolve(null))));
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const x = c.getContext("2d")!; x.imageSmoothingEnabled = false;
    ims.forEach((im, i) => {
      if (!im) return;
      if (i === 1) x.drawImage(recolor(im, SKINS[l.skin]?.ramp ?? SKINS[3].ramp), 0, 0);
      else if (i === 4) x.drawImage(recolor(im, HAIRS[l.hairColor]?.ramp ?? HAIRS.brown.ramp), 0, 0);
      else x.drawImage(im, 0, 0);
    });
    return c;
  })();
  sheetCache.set(key, p);
  return p;
}

/** A head-and-shoulders portrait cut from the front idle frame, scaled up with crisp pixels. */
export function portrait(sheet: HTMLCanvasElement | HTMLImageElement, scale = 4): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 40 * scale; c.height = 40 * scale;
  const x = c.getContext("2d")!; x.imageSmoothingEnabled = false;
  x.drawImage(sheet, 12, 64 + 2, 40, 40, 0, 0, 40 * scale, 40 * scale);
  return c;
}

/** Characters that live in town. Every one of them is composed from the same approved layers. */
export const FOLK: Record<string, Look> = {
  npc_1: { bt: "f", skin: 2, hair: "braid", hairColor: "auburn", outfit: "farmer", hat: "straw" },
  npc_2: { bt: "m", skin: 2, hair: "shaggy", hairColor: "black", outfit: "fisher", hat: "beanie" },
  npc_3: { bt: "f", skin: 5, hair: "braid", hairColor: "black", outfit: "fisher", hat: null },
  npc_4: { bt: "m", skin: 4, hair: "messy", hairColor: "silver", outfit: "farmer", hat: null },
  npc_5: { bt: "f", skin: 1, hair: "braid", hairColor: "teal", outfit: "miner", hat: null },
  npc_6: { bt: "m", skin: 6, hair: "messy", hairColor: "black", outfit: "miner", hat: "hardhat" },
  mayor: { bt: "m", skin: 4, hair: "messy", hairColor: "silver", outfit: "mayor", hat: "tophat" },
  councillor: { bt: "m", skin: 2, hair: "shaggy", hairColor: "black", outfit: "councillor", hat: null },
  cashier: { bt: "f", skin: 3, hair: "braid", hairColor: "rose", outfit: "cashier", hat: null },
  smith: { bt: "m", skin: 5, hair: "shaggy", hairColor: "auburn", outfit: "smith", hat: null },
  clerk: { bt: "f", skin: 6, hair: "messy", hairColor: "blonde", outfit: "clerk", hat: null },
  angler: { bt: "m", skin: 3, hair: "shaggy", hairColor: "brown", outfit: "fisher", hat: "beanie" },
  foreman: { bt: "f", skin: 4, hair: "messy", hairColor: "brown", outfit: "miner", hat: "hardhat" },
  grower: { bt: "f", skin: 5, hair: "braid", hairColor: "blonde", outfit: "farmer", hat: "straw" },
  usher: { bt: "m", skin: 1, hair: "messy", hairColor: "teal", outfit: "usher", hat: null },
};
