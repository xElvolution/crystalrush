/* Occupation communities and city house deeds. Names live here so they are easy to rename. */

export interface Community {
  id: string; name: string; short: string; trade: string; colour: string; icon: string; hub: string;
  welcome: string[]; members: { name: string; rank: string }[]; tasks: { title: string; detail: string }[]; perks: string[];
}

export const COMMUNITIES: Record<1 | 2 | 3, Community> = {
  1: {
    id: "deepvein", name: "Deepvein Union", short: "Deepvein", trade: "Miners", colour: "#ff9a3c", icon: "pickaxe", hub: "the Miners Guild, north west of the plaza",
    welcome: ["Welcome to the [[Deepvein Union]], {name}! Every miner in Crystal Hollow signs the union roll.", "Read the [[Community Board]] beside the guild hall to see your fellow miners, union jobs and member perks."],
    members: [{ name: "Brann", rank: "Guild Master" }, { name: "Foreman Dax", rank: "Shift Foreman" }, { name: "Tobi", rank: "Senior Miner" }, { name: "Sol", rank: "Prospector" }, { name: "Kofi", rank: "Apprentice" }],
    tasks: [{ title: "Union quota", detail: "Break 6 ore veins in the Crystal Mine" }, { title: "Shard run", detail: "Bring 3 Crystal Shards to the Exchange" }, { title: "Tool care", detail: "Keep your pickaxe above half durability" }],
    perks: ["Deep Vein: ore nodes break 25% faster", "Crystal shards drop more often", "Union welcome kit: 5 bonus Gems on joining"],
  },
  2: {
    id: "tidecasters", name: "Tidecasters Guild", short: "Tidecasters", trade: "Fishers", colour: "#72e6f4", icon: "rod", hub: "the Fishing Dock, west across the river bridge",
    welcome: ["Welcome to the [[Tidecasters Guild]], {name}! Every fisher on the river is one of us.", "Read the [[Community Board]] on the dock to see your fellow casters, guild jobs and member perks."],
    members: [{ name: "Captain Rook", rank: "Harbour Master" }, { name: "Lumi", rank: "Senior Angler" }, { name: "Femi", rank: "Net Maker" }, { name: "Oma", rank: "River Guide" }, { name: "Pip", rank: "Apprentice" }],
    tasks: [{ title: "Morning catch", detail: "Land 5 fish at the Fishing Dock" }, { title: "Koi hunt", detail: "Catch a rare Crystal Koi" }, { title: "Market run", detail: "Sell your catch to Mira" }],
    perks: ["Calm Waters: wider catch zone and faster bites", "Glow Bait works even better for members", "Guild welcome kit: 5 bonus Gems on joining"],
  },
  3: {
    id: "greenfield", name: "Greenfield Co-op", short: "Greenfield", trade: "Farmers", colour: "#8ef07a", icon: "rake", hub: "Sunfield Farm, east of town",
    welcome: ["Welcome to the [[Greenfield Co-op]], {name}! Every farmer in the valley shares seeds, tools and tips here.", "Read the [[Community Board]] by the barn to see your fellow growers, co-op jobs and member perks."],
    members: [{ name: "Grower Juno", rank: "Co-op Chair" }, { name: "Ada", rank: "Seed Keeper" }, { name: "Rue", rank: "Orchard Hand" }, { name: "Nia", rank: "Beekeeper" }, { name: "Lumi", rank: "Apprentice" }],
    tasks: [{ title: "First harvest", detail: "Harvest 6 ripe plots on Sunfield Farm" }, { title: "Seed stock", detail: "Buy seeds from Mira at the Supermarket" }, { title: "Market day", detail: "Sell crops to Mira" }],
    perks: ["Green Thumb: crops ripen 30% faster", "Every harvest yields one extra bundle", "Co-op welcome kit: 5 bonus Gems on joining"],
  },
};

export interface HouseDeed { id: string; name: string; district: string; kind: string; rooms: string; note: string }

export const HOUSE_DEEDS: Record<string, HouseDeed> = {
  starter: { id: "starter", name: "Your Cottage", district: "Lantern Lane", kind: "Starter Cottage", rooms: "1 bedroom, storage chest, fireplace", note: "Your starter home. Rest in bed and store your haul in the chest." },
  lantern2: { id: "lantern2", name: "Lantern Cottage", district: "Lantern Lane", kind: "Cottage", rooms: "Kitchen, dining nook, bedroom", note: "A sunny cottage two doors down from yours." },
  lantern3: { id: "lantern3", name: "Lantern Lodge", district: "Lantern Lane", kind: "Lodge", rooms: "Bedroom, library, lounge, fireplace", note: "A roomy lodge with a reading corner." },
  lantern4: { id: "lantern4", name: "Brickwell House", district: "Lantern Lane", kind: "Cottage", rooms: "Kitchen, dining nook, bedroom", note: "Warm brick walls and flower boxes." },
  lantern5: { id: "lantern5", name: "Willow Townhouse", district: "Lantern Lane", kind: "Villa", rooms: "Lounge, study, trophy room, fireplace", note: "A tall townhouse with striped awnings." },
  lantern6: { id: "lantern6", name: "Lantern End Cottage", district: "Lantern Lane", kind: "Cottage", rooms: "Kitchen, dining nook, bedroom", note: "The last cottage on Lantern Lane." },
  orchard1: { id: "orchard1", name: "Orchard Villa", district: "Orchard Road", kind: "Villa", rooms: "Lounge, study, trophy room, fireplace", note: "Looks out over the orchards." },
  orchard2: { id: "orchard2", name: "Orchard Cottage", district: "Orchard Road", kind: "Cottage", rooms: "Kitchen, dining nook, bedroom", note: "A quiet cottage by the orchard wall." },
  north1: { id: "north1", name: "Ridge Manor", district: "North Ridge", kind: "Manor", rooms: "Bedroom, library, lounge, study, fireplace", note: "The grand manor on the north road." },
  north2: { id: "north2", name: "Hilltop Cottage", district: "North Ridge", kind: "Cottage", rooms: "Kitchen, dining nook, bedroom", note: "A small cottage near the Cart Station." },
  guild1: { id: "guild1", name: "Guildside House", district: "Guild Quarter", kind: "Villa", rooms: "Lounge, study, trophy room, fireplace", note: "Next door to the Miners Guild." },
  exchange1: { id: "exchange1", name: "Exchange House", district: "Exchange Quarter", kind: "Manor", rooms: "Bedroom, library, lounge, study, fireplace", note: "A fine house beside the Crystal Exchange." },
  park1: { id: "park1", name: "Parkside Cottage", district: "Hollow Park", kind: "Cottage", rooms: "Kitchen, dining nook, bedroom", note: "Faces the park pond." },
  park2: { id: "park2", name: "Meadow Villa", district: "Hollow Park", kind: "Villa", rooms: "Lounge, study, trophy room, fireplace", note: "A villa on the park lawns." },
  park3: { id: "park3", name: "Sunstone Manor", district: "Hollow Park", kind: "Manor", rooms: "Bedroom, library, lounge, study, fireplace", note: "Near the Sunstone Playground." },
};

export const DEED_NFT_STATUS = "House Deed NFT opens at wallet launch";
