/* Game content: items, tools, tasks and every line of dialogue in Crystal Hollow. */

export type ItemId =
  | "trout" | "carp" | "sunfish" | "koi"
  | "copper" | "iron" | "quartz" | "shard"
  | "wheat" | "carrot" | "seed_wheat" | "seed_carrot" | "bait";

export interface ItemDef { id: ItemId; name: string; icon: string; sell: number; buy?: number; kind: "fish" | "ore" | "gem" | "crop" | "seed" | "bait"; note: string }
export const ITEMS: Record<ItemId, ItemDef> = {
  trout: { id: "trout", name: "River Trout", icon: "fish_trout", sell: 8, kind: "fish", note: "Bites all day near the pier." },
  carp: { id: "carp", name: "Golden Carp", icon: "fish_carp", sell: 14, kind: "fish", note: "Heavy and stubborn on the line." },
  sunfish: { id: "sunfish", name: "Sunfish", icon: "fish_sun", sell: 18, kind: "fish", note: "Fast. Keep it inside the bar." },
  koi: { id: "koi", name: "Crystal Koi", icon: "fish_koi", sell: 60, kind: "fish", note: "A rare koi with crystal scales." },
  copper: { id: "copper", name: "Copper Ore", icon: "ore_copper", sell: 6, kind: "ore", note: "Common. The forge always needs it." },
  iron: { id: "iron", name: "Iron Ore", icon: "ore_iron", sell: 11, kind: "ore", note: "Hard rock. Swing twice as long." },
  quartz: { id: "quartz", name: "Rose Quartz", icon: "ore_quartz", sell: 16, kind: "ore", note: "Pretty and in demand." },
  shard: { id: "shard", name: "Crystal Shard", icon: "shard", sell: 45, kind: "gem", note: "Sell at the Crystal Exchange." },
  wheat: { id: "wheat", name: "Sunwheat", icon: "crop_wheat", sell: 5, kind: "crop", note: "Golden bundles for the bakery." },
  carrot: { id: "carrot", name: "Carrot", icon: "crop_carrot", sell: 8, kind: "crop", note: "Crunchy and sweet." },
  seed_wheat: { id: "seed_wheat", name: "Sunwheat Seeds", icon: "seed_wheat", sell: 1, buy: 2, kind: "seed", note: "Ripens fast. One plot per seed." },
  seed_carrot: { id: "seed_carrot", name: "Carrot Seeds", icon: "seed_carrot", sell: 2, buy: 4, kind: "seed", note: "Slower, sells for more." },
  bait: { id: "bait", name: "Glow Bait", icon: "bait", sell: 1, buy: 3, kind: "bait", note: "Fish bite sooner. Rare fish more likely." },
};

export type ToolId = "pickaxe" | "rod" | "hoe";
export interface ToolState { id: ToolId; tier: number; dur: number }
export const TOOL_NAMES: Record<ToolId, string[]> = {
  pickaxe: ["Iron Pickaxe", "Steel Pickaxe", "Crystal Pickaxe"],
  rod: ["Willow Rod", "Carbon Rod", "Crystal Rod"],
  hoe: ["Garden Hoe", "Steel Hoe", "Crystal Hoe"],
};
export const TOOL_ICON: Record<ToolId, string> = { pickaxe: "pickaxe", rod: "rod", hoe: "rake" };
export const MAX_DUR = [60, 90, 140];
export const UPGRADE = [{ gold: 80, shards: 0 }, { gold: 200, shards: 2 }];
export const repairCost = (t: ToolState) => Math.ceil((MAX_DUR[t.tier] - t.dur) * 0.3);

export interface TaskDef { id: string; title: string; detail: string; reward: number; goal: number; counts: ItemId[]; place: string }
export const TASKS: TaskDef[] = [
  { id: "catch", title: "Fresh catch", detail: "Catch 3 fish at the Fishing Dock.", reward: 25, goal: 3, counts: ["trout", "carp", "sunfish", "koi"], place: "Fishing Dock" },
  { id: "copper", title: "Copper for the forge", detail: "Mine 6 copper ore in the Crystal Mine.", reward: 30, goal: 6, counts: ["copper"], place: "Crystal Mine" },
  { id: "wheat", title: "Sunwheat harvest", detail: "Harvest 6 sunwheat on Sunfield Farm.", reward: 22, goal: 6, counts: ["wheat"], place: "Sunfield Farm" },
  { id: "shard", title: "Heartstone shard", detail: "Find a crystal shard deep in the mine.", reward: 50, goal: 1, counts: ["shard"], place: "Crystal Mine" },
];

export interface Speaker { name: string; title: string; sheet: string }
export const SPEAKERS: Record<string, Speaker> = {
  mayor: { name: "Mayor Hollis", title: "Mayor of Crystal Hollow", sheet: "mayor" },
  zara: { name: "Zara", title: "Task Board Keeper", sheet: "npc_5" },
  wren: { name: "Clerk Wren", title: "Town Hall Reception", sheet: "clerk" },
  bea: { name: "Councillor Bea", title: "Town Council Speaker", sheet: "councillor" },
  mira: { name: "Mira", title: "Supermarket Cashier", sheet: "cashier" },
  garo: { name: "Smith Garo", title: "Tool Shop Blacksmith", sheet: "smith" },
  ines: { name: "Ines", title: "Crystal Exchange Broker", sheet: "npc_3" },
  brann: { name: "Brann", title: "Miners Guild Master", sheet: "npc_6" },
  otto: { name: "Otto", title: "Cart Station Master", sheet: "npc_4" },
  rook: { name: "Captain Rook", title: "Dock Master", sheet: "angler" },
  dax: { name: "Foreman Dax", title: "Mine Foreman", sheet: "foreman" },
  juno: { name: "Grower Juno", title: "Sunfield Farmer", sheet: "grower" },
  tam: { name: "Usher Tam", title: "Crystal Arena", sheet: "usher" },
};

/** Lines use [[double brackets]] for highlighted keywords. */
export const LINES: Record<string, string[]> = {
  intro: [
    "Welcome to [[Crystal Hollow]], {name}! I am Hollis, mayor of this little town on top of the richest crystal seam in the valley.",
    "Our people mine the [[Crystal Mine]] to the north, fish the river at the [[Fishing Dock]] to the west and grow sunwheat on [[Sunfield Farm]] to the east.",
    "Sell what you gather at the [[Supermarket]] for [[Gems]], keep your tools sharp at the [[Tool Shop]], and take paid work from Zara at the [[Task Board]].",
    "Your house is on [[Lantern Lane]]. Go on, the town is yours to explore.",
  ],
  mayor: [
    "Good to see you, {name}. The plaza fills up every evening once the carts come back from the mine.",
    "The [[Crystal Arena]] hosts the weekly mining league. Earn [[Gems]] and your name goes up on the champions wall.",
  ],
  zara: ["Fresh work on the board, {name}. Pick a job, bring back the goods and I pay in [[Gems]] on the spot."],
  wren: ["Every settler is on the town register. You are listed as a {role} living on [[Lantern Lane]].", "Lost? The [[Cart Station]] is north of the plaza and the [[Supermarket]] is on [[Market Street]]."],
  bea: ["Welcome to the [[Council Chamber]]. Settlers meet here every week to vote on what the town builds next.", "Take a seat on any bench. The next vote is on a new [[rail line]] to the Crystal Mine, so bring your ideas."],
  mira: ["Welcome to the Supermarket! I buy [[fish]], [[ore]] and [[crops]] at fair prices, and I stock [[seeds]] and [[Glow Bait]]."],
  garo: ["Tools wear down with every swing and cast. Bring them here and I will [[repair]] them, or [[upgrade]] them to steel and crystal."],
  ines: ["Crystal shards trade at [[45 Gems]] each here at the [[Crystal Exchange]]. Nobody in the valley pays more."],
  brann: ["The Miners Guild trains every pick in town. Tip of the day: [[iron]] veins take more swings but pay almost double.", "Upgrade to a [[Steel Pickaxe]] at the Tool Shop and you will crack veins in half the swings."],
  otto: ["Carts run up to the [[Crystal Mine]] all day. Walk up the [[Mine Road]] past the station to reach the entrance."],
  rook: ["The river is generous this morning. Walk to the end of the [[pier]] and cast your line.", "When the bobber dips, [[reel]] fast and keep the fish inside the green bar."],
  dax: ["Hard hat on, {name}. Swing at the veins until they crack. [[Crystal]] veins glow, and they hold the shards the Exchange wants.", "Veins grow back after a while, so come back when the rubble clears."],
  juno: ["Hoe a plot, plant a seed, wait for it to grow and harvest. Sunwheat is quick, carrots sell for more.", "You can buy more [[seeds]] from Mira at the Supermarket."],
  tam: ["Welcome to the [[Crystal Arena]]! The weekly mining league crowns the settler who earns the most [[Gems]].", "Your earnings so far this week put you on the leaderboard. Keep gathering and climb the wall."],
  pitch: ["Through the gates you can see the pitch and the stands, freshly painted teal and cream for the league final this weekend."],
  bed: ["You rest for a while. Your tools are where you left them and the day is still young."],
  exchange_none: ["Come back with a [[Crystal Shard]] from the mine and I will make you an offer."],
};

export const TOOL_ICONS = ["pickaxe", "rod", "rake"];

/** Currencies. Gems are the everyday soft currency earned by mining, fishing and farming.
 *  The premium currency is topped up with money and becomes the on-chain token at the wallet launch.
 *  Rename it here only. */
export const SOFT_CURRENCY = "Gems";
export const PREMIUM_CURRENCY = "Rush Coins";
export const PREMIUM_PAYMENTS_LIVE = false;
export const PREMIUM_PACKS: { id: string; coins: number; bonus: number; tag?: string }[] = [
  { id: "p80", coins: 80, bonus: 0 },
  { id: "p400", coins: 400, bonus: 40, tag: "Popular" },
  { id: "p1000", coins: 1000, bonus: 150 },
  { id: "p2400", coins: 2400, bonus: 400, tag: "Best value" },
];
export const PREMIUM_USES = ["Outfits and hats", "Tool skins", "House decor", "Name plates"];
