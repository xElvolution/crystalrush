"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CityEngine, type Actor, type Dir, type HudState, type Interact } from "./engine";
import { FOLK, STARTERS, portrait, portraitHeadUrl, type Look, type Outfit } from "./charsheet";
import { ITEMS, LINES, MAX_DUR, PREMIUM_CURRENCY, PREMIUM_USES, SOFT_CURRENCY, SPEAKERS, TASKS, TOOL_ICON, TOOL_NAMES, UPGRADE, repairCost, type ItemId, type ToolId, type ToolState } from "./content";
import LoadingScreen from "./LoadingScreen";
import Onboarding, { type Profile } from "./Onboarding";
import Dialogue, { type Choice, type DialogueData } from "./Dialogue";
import { sfx } from "./sfx";
import "./city.css";
import { COMMUNITIES, HOUSE_DEEDS, DEED_STATUS } from "./community";
import { setZoneMusic, musicZoneFor } from "./music";
import "./v7/v7.css";
import { V7Icon, Banners, TopLeft, TopRight, IconStack, ChatBar, BagModal, MapModal, Panel, DESTS, type Banner, type ChatMsg, type BagEntry, type StackId, type Dest } from "./v7/ui";
import MiningGame, { type Gem } from "./v7/MiningGame";
import FishingGame from "./v7/FishingGame";
import { FarmLayer, FarmHotbar, SEED_INFO, CROP_ICON, tileProgress, farmTileCenter, type FarmTool, type Tile } from "./v7/FarmLayer";
import { CharPreview } from "./Onboarding";
import { Joystick, ActionButton, MoveToggle, MOVE_MODE_KEY, type MoveMode } from "./TouchControls";

const SCENES = ["city", "home"];
const LAZY_SCENES = ["townhall", "market", "toolshop", "farm", "dock", "minegate", "mine", "arena", "exchange", "guild", "barn", "farmhouse", "th_mayor", "th_council", "th_records", "cottage", "villa", "manor"];
const HOUSE_INTERIORS = ["home", "cottage", "villa", "manor"];
type HouseInteract = Interact & { house?: string; back?: boolean };
const PLAZA: [number, number] = [3200, 585];
const FARM_TILE_COUNT = 57;
const PROFILE_KEY = "crystalrush.profile.v1", SAVE_KEY = "crystalrush.save.v1";

type Bag = Partial<Record<ItemId, number>>;
interface Plot { state: "grass" | "tilled" | "growing" | "ripe"; crop?: "wheat" | "carrot"; at?: number }
interface TaskState { accepted: boolean; progress: number; done: boolean }
interface Save {
  gold: number; rush: number; bag: Bag; storage: Bag; tools: Record<ToolId, ToolState>; active: ToolId; tasks: Record<string, TaskState>;
  plots: Plot[]; flags: { mayor: boolean; board: boolean; travelled: boolean; sold: boolean }; earned: number; restAt: number;
  xp: { mining: number; fishing: number; farming: number }; tiles: Tile[]; skates: boolean; v7?: boolean; day0: number;
}
const freshSave = (starter: number): Save => ({
  gold: 40, rush: 0, bag: { seed_sunberry: 4, seed_wheat: 4, seed_moonroot: 2, bait: 5 }, storage: {},
  tools: { pickaxe: { id: "pickaxe", tier: 0, dur: MAX_DUR[0] }, rod: { id: "rod", tier: 0, dur: MAX_DUR[0] }, hoe: { id: "hoe", tier: 0, dur: MAX_DUR[0] } },
  active: starter === 1 ? "pickaxe" : starter === 2 ? "rod" : "hoe", tasks: {}, plots: Array.from({ length: 18 }, () => ({ state: "grass" as const })),
  flags: { mayor: false, board: false, travelled: false, sold: false }, earned: 0, restAt: 0,
  xp: { mining: 0, fishing: 0, farming: 0 }, tiles: Array.from({ length: FARM_TILE_COUNT }, () => ({})), skates: false, v7: true, day0: Date.now(),
});
const TITLES: Record<string, string> = { home: "Your Cottage", cottage: "Cottage", villa: "Villa", manor: "Manor", dock: "Crystal Lake", mine: "Crystal Mine", farm: "Sunfield Farm", city: "Crystal Hollow",
  minegate: "Mine Gate Road", townhall: "Town Hall", th_mayor: "Mayor's Office", th_council: "Council Chamber", th_records: "Records Room",
  market: "Supermarket", toolshop: "Tool Shop", arena: "Arena Concourse", exchange: "Crystal Exchange", guild: "Miners Guild Hall", barn: "Sunfield Barn", farmhouse: "Sunfield Farmhouse" };
const OUTDOOR_TRAVEL = ["dock", "mine", "farm", "minegate"];
const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
function gameClock(day0: number, now: number) {
  const gm = Math.max(0, (now - day0) / 1000) * 2 + 6 * 60;   // 1 real second = 2 game minutes, day starts 06:00
  const day = Math.floor(gm / 1440) + 1, m = Math.floor(gm % 1440), h = Math.floor(m / 60), mm = m % 60;
  const ap = h < 12 ? "AM" : "PM", h12 = h % 12 === 0 ? 12 : h % 12;
  return "Day " + day + " · " + String(h12).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + " " + ap + " · " + SEASONS[Math.floor((day - 1) / 28) % 4];
}
const lvl = (xp: number) => Math.floor(xp / 100) + 1;
const bagCount = (b: Bag) => Object.values(b).reduce((n, v) => n + (v ?? 0), 0);

function Icon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={name.startsWith("v7/") ? "/city/v7/icons/" + name.slice(3) + ".png" : "/city/v3/icons/" + name + ".png"} width={size} height={size} alt="" className={"pixelated inline-block " + className} draggable={false} />;
}

export default function CityGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<CityEngine | null>(null);
  const [phase, setPhase] = useState<"loading" | "onboarding" | "playing">("loading");
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [progress, setProgress] = useState(0.04);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [playerHead, setPlayerHead] = useState<string | null>(null);
  const [save, setSave] = useState<Save>(() => freshSave(1));
  const saveRef = useRef(save); saveRef.current = save;
  const profileRef = useRef(profile); profileRef.current = profile;
  const [hud, setHud] = useState<HudState>({ scene: "city", zone: "Town Hall Plaza", tileX: 100, tileY: 18, prompt: null });
  const [dlg, setDlg] = useState<{ id: string; build: (s: Save) => DialogueData } | null>(null);
  const [fade, setFade] = useState(false);
  const [title, setTitle] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pr, setPr] = useState<{ x: number; y: number } | null>(null);
  const [fishing, setFishing] = useState<{ stage: "wait" | "bite" | "reel"; fish: ItemId } | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [objOpen, setObjOpen] = useState(true);
  const [muted, setMuted] = useState(false);
  const houseReturn = useRef<{ scene: string; x: number; y: number } | null>(null);
  const [board, setBoard] = useState<1 | 2 | 3 | null>(null);
  const [welcome, setWelcome] = useState(false);
  const [outfit, setOutfit] = useState<Outfit | undefined>(undefined);
  const outfitRef = useRef<Outfit | undefined>(undefined);
  const entryRef = useRef(false);
  useEffect(() => { outfitRef.current = outfit; }, [outfit]);
  useEffect(() => { setOutfit(profile?.look.outfit); }, [profile]);
  const [portraitTouch, setPortraitTouch] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [busy, setBusy] = useState(false);
  const nodes = useRef<Record<string, { hp: number; max: number; ore: string; respawn: number }>>({});
  const portraits = useRef<Record<string, string>>({});
  const biteTimer = useRef<number>(0);
  const [mining, setMining] = useState<{ node: string; ore: Gem } | null>(null);
  const [fishing2, setFishing2] = useState(false);
  const [mapOpen, setMapOpen] = useState<null | "map" | "cart">(null);
  const [panel, setPanel] = useState<null | "events" | "profile" | "tasks" | "settings">(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [farmTool, setFarmTool] = useState<FarmTool>("seed_sunberry");
  const [now, setNow] = useState(() => Date.now());
  const [musicOff, setMusicOff] = useState(false);
  const nodeCd = useRef<Record<string, number>>({});
  const bannerId = useRef(0);
  const pushBanner = useCallback((icon: string, text: ReactNode, gold?: boolean) => {
    const id = ++bannerId.current;
    setBanners((b) => [...b.slice(-3), { id, icon, text, gold }]);
    window.setTimeout(() => setBanners((b) => b.filter((x) => x.id !== id)), 2600);
  }, []);
  const [moveMode, setMoveMode] = useState<MoveMode>("tap");
  const chooseMove = useCallback((m: MoveMode) => {
    setMoveMode(m); engineRef.current?.setStick(0, 0);
    try { localStorage.setItem(MOVE_MODE_KEY, m); } catch { /* storage blocked */ }
  }, []);
  // saved choice wins; otherwise touch / phone screens start on the joystick, desktop on tap-to-move
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(MOVE_MODE_KEY); } catch { /* ignore */ }
    if (saved === "joystick" || saved === "tap") { setMoveMode(saved); return; }
    const touch = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0 || window.innerWidth <= 960;
    setMoveMode(touch ? "joystick" : "tap");
  }, []);
  const joy = moveMode === "joystick";

  // ------------------------------------------------------------------ persistence
  useEffect(() => {
    try {
      const p = localStorage.getItem(PROFILE_KEY); if (p) setProfile(JSON.parse(p));
      const s = localStorage.getItem(SAVE_KEY);
      if (s) {
        const parsed = JSON.parse(s) as Partial<Save>; const fresh = freshSave(1); const merged: Save = { ...fresh, ...parsed } as Save;
        if (!parsed.v7) { merged.bag = { ...fresh.bag, ...(parsed.bag ?? {}) }; merged.v7 = true; merged.tiles = fresh.tiles; merged.xp = fresh.xp; merged.day0 = fresh.day0; merged.skates = false; }
        if ((merged.tiles?.length ?? 0) < FARM_TILE_COUNT) { merged.tiles = [...(merged.tiles ?? []), ...Array.from({ length: FARM_TILE_COUNT - (merged.tiles?.length ?? 0) }, () => ({}))]; }
        setSave(merged);
      }
      setMuted(localStorage.getItem("crystalrush.muted") === "1");
      setMusicOff(localStorage.getItem("crystalrush.music") === "0");
    } catch { /* first visit */ }
  }, []);
  useEffect(() => { if (phase === "playing") try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage full or blocked */ } }, [save, phase]);
  useEffect(() => { sfx.setMuted(muted); try { localStorage.setItem("crystalrush.muted", muted ? "1" : "0"); } catch { /* ignore */ } }, [muted]);
  useEffect(() => { sfx.setMusicMuted(musicOff); try { localStorage.setItem("crystalrush.music", musicOff ? "0" : "1"); } catch { /* ignore */ } }, [musicOff]);

  const say = useCallback((m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? null : t)), 2400); }, []);
  const upd = useCallback((f: (s: Save) => Save) => setSave((s) => f(s)), []);
  const addItem = useCallback((id: ItemId, n: number) => {
    upd((s) => {
      const bag = { ...s.bag, [id]: (s.bag[id] ?? 0) + n };
      const tasks = { ...s.tasks };
      for (const t of TASKS) { const ts = tasks[t.id]; if (ts?.accepted && !ts.done && t.counts.includes(id)) tasks[t.id] = { ...ts, progress: Math.min(t.goal, ts.progress + n) }; }
      return { ...s, bag, tasks };
    });
  }, [upd]);
  const wear = useCallback((tool: ToolId, n: number) => upd((s) => ({ ...s, active: tool, tools: { ...s.tools, [tool]: { ...s.tools[tool], dur: Math.max(0, s.tools[tool].dur - n) } } })), [upd]);

  // ------------------------------------------------------------------ portraits
  useEffect(() => {
    if (!profile?.look) return;
    let alive = true;
    portraitHeadUrl(profile.look).then((u) => { if (alive && u) { portraits.current["player"] = u; setPlayerHead(u); } });
    return () => { alive = false; };
  }, [profile]);

  const portraitOf = useCallback((sheetKey: string) => {
    if (sheetKey === "player" && playerHead) return playerHead;
    if (portraits.current[sheetKey]) return portraits.current[sheetKey];
    const e = engineRef.current; const sh = sheetKey === "player" ? (e?.player.sheet as HTMLCanvasElement) : e?.folkSheets[sheetKey];
    if (!sh) return null;
    const url = portrait(sh, 4).toDataURL(); portraits.current[sheetKey] = url; return url;
  }, [playerHead]);

  // ------------------------------------------------------------------ dialogue
  const fill = useCallback((t: string) => {
    const p = profileRef.current; const st = STARTERS.find((s) => s.id === p?.starter);
    return t.replace(/\{name\}/g, p?.name ?? "friend").replace(/\{role\}/g, (st?.name ?? "settler").toLowerCase());
  }, []);
  const closeDlg = useCallback(() => { setDlg(null); engineRef.current?.unfocus(); }, []);
  const talkTo = useCallback((id: string, build: (s: Save) => Omit<DialogueData, "key" | "name" | "title" | "portrait">, focusNpc = true) => {
    const e = engineRef.current; if (!e) return;
    const sp = SPEAKERS[id] ?? (id === "deed" ? { name: "House Deed", title: "Crystal Hollow Housing", sheet: "usher" } : { name: "Notice", title: "Crystal Hollow", sheet: "usher" });
    const npc = e.npcs.find((n) => n.id === id);
    if (npc && focusNpc) e.focusOn((npc.x + e.player.x) / 2, (npc.y + e.player.y) / 2 - 30);
    else e.focusOn(e.player.x, e.player.y - 40);
    const por = id === "pitch" || id === "deed" ? null : portraitOf(sp.sheet);
    setDlg({ id, build: (s) => ({ key: id, name: sp.name, title: sp.title, portrait: por, ...build(s), pages: build(s).pages.map(fill) }) });
    sfx.tick();
  }, [portraitOf, fill]);

  const sellAll = useCallback(() => {
    const s = saveRef.current; let total = 0; const bag: Bag = { ...s.bag };
    for (const [k, v] of Object.entries(s.bag) as [ItemId, number][]) { const it = ITEMS[k]; if (v && ["fish", "ore", "crop"].includes(it.kind)) { total += it.sell * v; delete bag[k]; } }
    if (!total) { sfx.error(); return; }
    upd((q) => ({ ...q, bag, gold: q.gold + total, earned: q.earned + total, flags: { ...q.flags, sold: true } }));
    sfx.coin(); say("+" + total + " Gems");
  }, [upd, say]);
  const buy = useCallback((id: ItemId, n: number) => {
    const price = (ITEMS[id].buy ?? 0) * n;
    if (saveRef.current.gold < price) { sfx.error(); say("Not enough Gems"); return; }
    upd((q) => ({ ...q, gold: q.gold - price, bag: { ...q.bag, [id]: (q.bag[id] ?? 0) + n } })); sfx.coin();
  }, [upd, say]);

  const openTalk = useCallback((id: string) => {
    if (id === "mayor") { upd((s) => ({ ...s, flags: { ...s.flags, mayor: true } })); talkTo(id, () => ({ pages: LINES.mayor })); return; }
    if (id === "zara") {
      upd((s) => ({ ...s, flags: { ...s.flags, board: true } }));
      talkTo(id, (s) => ({
        pages: LINES.zara,
        choices: [
          ...TASKS.map((t): Choice => {
            const ts = s.tasks[t.id];
            const rushReward = Math.max(2, Math.round(t.reward / 10));
            if (ts?.done) return { label: t.title, sub: "Completed", disabled: true, onPick: () => undefined, keep: true };
            if (ts?.accepted && ts.progress >= t.goal) return { label: "Turn in: " + t.title, sub: "+" + t.reward + " Gems & +" + rushReward + " Rush Coins", primary: true, keep: true,
              onPick: () => { upd((q) => ({ ...q, gold: q.gold + t.reward, rush: (q.rush ?? 0) + rushReward, earned: q.earned + t.reward, tasks: { ...q.tasks, [t.id]: { ...q.tasks[t.id], done: true } } })); sfx.fanfare(); say("Task complete: +" + t.reward + " Gems & +" + rushReward + " Rush Coins"); } };
            if (ts?.accepted) return { label: t.title, sub: ts.progress + " / " + t.goal + " at the " + t.place, disabled: true, onPick: () => undefined, keep: true };
            return { label: "Take: " + t.title, sub: t.detail + " Pays " + t.reward + " Gems & " + rushReward + " Rush Coins", keep: true, onPick: () => { upd((q) => ({ ...q, tasks: { ...q.tasks, [t.id]: { accepted: true, progress: 0, done: false } } })); say("Task taken: " + t.title); } };
          }),
        ],
      }));
      return;
    }
    if (id === "mira") {
      talkTo(id, (s) => {
        let total = 0; for (const [k, v] of Object.entries(s.bag) as [ItemId, number][]) if (v && ["fish", "ore", "crop"].includes(ITEMS[k].kind)) total += ITEMS[k].sell * v;
        return { pages: LINES.mira, choices: [
          { label: total ? "Sell fish, ore and crops" : "Nothing to sell yet", sub: total ? "+" + total + " Gems" : "Catch, mine or grow something first", primary: !!total, disabled: !total, keep: true, onPick: sellAll },
          { label: "Buy 5 Sunberry Seeds", sub: "15 Gems", keep: true, disabled: s.gold < 15, onPick: () => buy("seed_sunberry", 5) },
          { label: "Buy 5 Wheat Seeds", sub: "10 Gems", keep: true, disabled: s.gold < 10, onPick: () => buy("seed_wheat", 5) },
          { label: "Buy 3 Moonroot Seeds", sub: "15 Gems", keep: true, disabled: s.gold < 15, onPick: () => buy("seed_moonroot", 3) },
          { label: "Buy 5 Worm Bait", sub: "15 Gems", keep: true, disabled: s.gold < 15, onPick: () => buy("bait", 5) },
        ] };
      });
      return;
    }
    if (id === "garo") {
      talkTo(id, (s) => {
        const tools = Object.values(s.tools);
        const rep = tools.reduce((n, t) => n + repairCost(t), 0);
        const ch: Choice[] = [{ label: rep ? "Repair all tools" : "Tools are in top shape", sub: rep ? rep + " Gems" : "Come back after some work", primary: rep > 0, disabled: !rep || s.gold < rep, keep: true,
          onPick: () => { upd((q) => ({ ...q, gold: q.gold - rep, tools: Object.fromEntries(Object.entries(q.tools).map(([k, t]) => [k, { ...t, dur: MAX_DUR[t.tier] }])) as Save["tools"] })); sfx.hit(); say("Tools repaired"); } }];
        for (const t of tools) {
          if (t.tier >= 2) { ch.push({ label: TOOL_NAMES[t.id][2], sub: "Fully upgraded", disabled: true, keep: true, onPick: () => undefined }); continue; }
          const u = UPGRADE[t.tier]; const shards = s.bag.shard ?? 0;
          ch.push({ label: "Upgrade to " + TOOL_NAMES[t.id][t.tier + 1], sub: u.gold + " Gems" + (u.shards ? " + " + u.shards + " Crystal Shards" : ""), keep: true, disabled: s.gold < u.gold || shards < u.shards,
            onPick: () => { upd((q) => ({ ...q, gold: q.gold - u.gold, bag: { ...q.bag, shard: (q.bag.shard ?? 0) - u.shards }, tools: { ...q.tools, [t.id]: { id: t.id, tier: t.tier + 1, dur: MAX_DUR[t.tier + 1] } } })); sfx.fanfare(); say(TOOL_NAMES[t.id][t.tier + 1] + " forged"); } });
        }
        return { pages: LINES.garo, choices: ch };
      });
      return;
    }
    if (id === "ines") {
      talkTo(id, (s) => {
        const gems: ItemId[] = ["crystal_blue", "crystal_violet", "crystal_amber", "shard"];
        const price = (k: ItemId) => (k === "shard" ? 45 : ITEMS[k].sell + 4);
        const total = gems.reduce((n, k) => n + (s.bag[k] ?? 0) * price(k), 0);
        return { pages: total ? LINES.ines : [...LINES.ines, ...LINES.exchange_none], choices: total ? [{ label: "Sell all crystals", sub: "+" + total + " Gems (Exchange pays +4 each)", primary: true, keep: true,
          onPick: () => { upd((q) => { const bag = { ...q.bag }; gems.forEach((k) => delete bag[k]); return { ...q, bag, gold: q.gold + total, earned: q.earned + total }; }); sfx.coin(); say("+" + total + " Gems"); } }] : undefined };
      });
      return;
    }
    if (["brann", "rook", "dax", "juno"].includes(id)) {
      const host: Record<string, 1 | 2 | 3> = { brann: 1, dax: 1, rook: 2, juno: 3 };
      const cid = host[id], c = COMMUNITIES[cid], mine = (profileRef.current?.starter ?? 1) === cid;
      talkTo(id, () => ({ pages: mine ? c.welcome.map(fill) : [...(LINES[id] ?? ["..."]), "You are welcome to visit the [[" + c.name + "]], though its jobs and perks belong to the " + c.trade.toLowerCase() + "."],
        choices: [{ label: "Open the " + c.short + " Community Board", sub: "Members, jobs and perks", primary: true, onPick: () => openBoard(cid) }] }));
      return;
    }
    if (id === "tam") { talkTo(id, (s) => ({ pages: [...LINES.tam, "This week: [[" + s.earned + " Gems]] earned. Settlers above 500 make the champions wall."] })); return; }
    talkTo(id, () => ({ pages: LINES[id] ?? ["..."] }), id !== "pitch");
  }, [talkTo, upd, sellAll, buy, say]);


  // ------------------------------------------------------------------ houses and communities
  const myCommunity = () => COMMUNITIES[profileRef.current?.starter ?? 1];
  const openBoard = useCallback((c?: 1 | 2 | 3) => { sfx.tick(); setBoard(c ?? profileRef.current?.starter ?? 1); }, []);
  const openBoardRef = useRef(openBoard); openBoardRef.current = openBoard;

  const openDeed = useCallback((id: string, p: HouseInteract) => {
    const d = HOUSE_DEEDS[id] ?? { id, name: p.title ?? "Town House", district: "Crystal Hollow", kind: "House", rooms: "Furnished rooms", note: "" };
    const to = (p.to && ["cottage", "villa", "manor"].includes(p.to) ? p.to : "cottage");
    talkTo("deed", () => ({
      pages: ["[[Residence: " + d.name + "]]", d.district + "  |  " + d.kind, d.note + " Rooms: " + d.rooms + ".", "[[Status:]] " + DEED_STATUS + ". Step inside anytime to explore the furnished rooms."],
      choices: [
        { label: "Tour Interior", sub: "Walk through the furnished " + d.kind.toLowerCase(), primary: true, onPick: () => { window.setTimeout(() => onInteractRef.current({ ...p, kind: "door", to, at: undefined, face: "up" }), 50); } },
        { label: "Close", onPick: () => undefined },
      ],
    }), false);
    sfx.door();
  }, [talkTo]);
  const openDeedRef = useRef(openDeed); openDeedRef.current = openDeed;

  // ------------------------------------------------------------------ travel
  const travel = useCallback(async (to: string, at?: [number, number] | null, face?: Dir) => {
    const e = engineRef.current; if (!e || busy) return;
    setBusy(true); e.paused = true; setFade(true); sfx.door();
    await new Promise((r) => window.setTimeout(r, 320));
    await e.loadScene(to, at ?? null, face ?? (to === "city" ? "down" : "up"));
    if (OUTDOOR_TRAVEL.includes(to)) { upd((s) => ({ ...s, flags: { ...s.flags, travelled: true } })); setTitle(TITLES[to] ?? e.scene.city); sfx.travel(); window.setTimeout(() => setTitle(null), 1700); }
    setFade(false); e.paused = false; setBusy(false);
  }, [busy, upd]);

  // ------------------------------------------------------------------ v7 clock
  useEffect(() => { if (phase !== "playing") return; const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, [phase]);

  // ------------------------------------------------------------------ interactions
  const onInteract = useCallback((it: Interact) => {
    const e = engineRef.current; if (!e || busy) return;
    const s = saveRef.current; const st = STARTERS.find((q) => q.id === profileRef.current?.starter);
    if (it.kind === "deed") {
      const hp = it as HouseInteract;
      const id = hp.house ?? String(it.id).replace("deed_", "");
      if (id === "starter") { onInteractRef.current({ ...it, kind: "door", to: "home", at: [655, 640], face: "up" }); return; }
      openDeedRef.current(id, hp);
      return;
    }
    if (it.npc === "community") { openBoardRef.current(); return; }
    if (it.kind === "cart") { sfx.tick(); setMapOpen("cart"); return; }
    if (it.kind === "door" && (it as HouseInteract).back && HOUSE_INTERIORS.includes(e.scene.id) && houseReturn.current) {
      const r = houseReturn.current; houseReturn.current = null;
      void travel(r.scene, [r.x, r.y], "down");
      return;
    }
    if (it.kind === "door" || it.kind === "travel") {
      if (it.to && HOUSE_INTERIORS.includes(it.to) && !HOUSE_INTERIORS.includes(e.scene.id)) houseReturn.current = { scene: e.scene.id, x: e.player.x, y: e.player.y };
      void travel(it.to ?? "city", it.at ?? null, it.face); return;
    }
    if (it.kind === "talk") { openTalk(it.npc ?? "zara"); return; }
    if (it.kind === "bed") {
      const now = Date.now();
      if (now - s.restAt < 120000) { talkTo("pitch", () => ({ pages: ["You are not tired yet. Go and gather something first."] }), false); return; }
      upd((q) => ({ ...q, restAt: now, tools: Object.fromEntries(Object.entries(q.tools).map(([k, t]) => [k, { ...t, dur: Math.min(MAX_DUR[t.tier], t.dur + 10) }])) as Save["tools"] }));
      setFade(true); window.setTimeout(() => setFade(false), 700); say("Rested. Tools tidied up: +10 durability"); return;
    }
    if (it.kind === "chest") {
      talkTo("pitch", (q) => ({ pages: ["Your storage chest holds [[" + bagCount(q.storage) + "]] items. Your bag holds [[" + bagCount(q.bag) + "]]."], choices: [
        { label: "Store everything", sub: "Keep seeds and bait in the bag", keep: true, disabled: !bagCount(q.bag), onPick: () => upd((z) => { const storage = { ...z.storage }; const bag: Bag = {}; for (const [k, v] of Object.entries(z.bag) as [ItemId, number][]) { if (ITEMS[k].kind === "seed" || ITEMS[k].kind === "bait") bag[k] = v; else storage[k] = (storage[k] ?? 0) + v; } return { ...z, bag, storage }; }) },
        { label: "Take everything", keep: true, disabled: !bagCount(q.storage), onPick: () => upd((z) => { const bag = { ...z.bag }; for (const [k, v] of Object.entries(z.storage) as [ItemId, number][]) bag[k] = (bag[k] ?? 0) + v; return { ...z, bag, storage: {} }; }) },
      ] }), false);
      return;
    }
    if (it.kind === "node") {
      const cd = nodeCd.current[it.id] ?? 0;
      if (cd > Date.now()) { e.float(it.x + it.w / 2, it.y - 30, "Regrowing: " + Math.ceil((cd - Date.now()) / 1000) + "s", "#d4fcff"); return; }
      if (s.tools.pickaxe.dur <= 0) { sfx.error(); say("Your pickaxe is broken. Smith Garo can repair it."); return; }
      e.player.dir = "up"; sfx.tick();
      setMining({ node: it.id, ore: ((it as Interact & { ore?: Gem }).ore ?? "blue") });
      return;
    }
    if (it.kind === "fish") {
      if (fishing2) return;
      if (s.tools.rod.dur <= 0) { sfx.error(); say("Your rod is broken. Smith Garo can repair it."); return; }
      e.player.dir = "up"; sfx.tick(); setFishing2(true);
      return;
    }
  }, [busy, travel, openTalk, talkTo, upd, say, fishing2]);
  const onInteractRef = useRef(onInteract); onInteractRef.current = onInteract;

  const hook = useCallback(() => {
    const e = engineRef.current; if (!e || fishing?.stage !== "bite") return;
    window.clearTimeout(biteTimer.current); setFishing({ ...fishing, stage: "reel" });
  }, [fishing]);

  // ------------------------------------------------------------------ v7: skates, mining, fishing, farming, travel, chat
  const toggleSkates = useCallback(() => {
    const on = !saveRef.current.skates; upd((q) => ({ ...q, skates: on }));
    if (on) sfx.skateOn(); else sfx.skateOff();
    const indoor = !!engineRef.current?.scene?.indoor;
    say(on ? (indoor ? "Roller Skates on. They kick in outdoors" : "Roller Skates on: 2x speed!") : "Roller Skates off");
  }, [upd, say]);
  useEffect(() => {
    const e = engineRef.current; if (!e?.scene) return;
    const out = !e.scene.indoor; e.speedMul = save.skates && out ? 2 : 1; e.skating = save.skates && out;
  }, [save.skates, hud.scene]);
  useEffect(() => { if (phase === "playing") setZoneMusic(musicZoneFor(hud.scene, engineRef.current?.scene?.indoor)); }, [hud.scene, phase]);

  const mineSwing = useCallback(() => {
    const e = engineRef.current; if (!e) return; const node = e.scene.interact.find((q) => q.id === mining?.node);
    sfx.swing();
    e.playAction("mine", () => { sfx.hit(); if (node) e.burst(node.x + node.w / 2, node.y - 24, "crystal", 12); e.shake(3, 0.14); });
  }, [mining]);
  const mineGem = useCallback((g: Gem, xp: number) => {
    const id = ("crystal_" + g) as ItemId;
    addItem(id, 1); wear("pickaxe", 1); upd((q) => ({ ...q, xp: { ...q.xp, mining: q.xp.mining + xp } })); sfx.gem();
    pushBanner("pickaxe", <>+{xp} <b>Mining XP</b></>); pushBanner("crystal_" + g, <>+1 <b>{ITEMS[id].name}</b></>, true);
  }, [addItem, wear, upd, pushBanner]);
  const mineEnd = useCallback((cleared: boolean) => {
    const e = engineRef.current;
    if (mining) nodeCd.current[mining.node] = Date.now() + (cleared ? 30000 : 6000);
    if (cleared) { sfx.crack(); const node = e?.scene.interact.find((q) => q.id === mining?.node); if (node && e) { e.burst(node.x + node.w / 2, node.y - 20, "crystal", 24); e.shake(6, 0.25); } } else sfx.lose();
    setMining(null);
  }, [mining]);

  const fishCast = useCallback((withBait: boolean) => {
    const e = engineRef.current; if (!e) return;
    const spot = (e.scene.interact.find((q) => q.kind === "fish") as (Interact & { spot?: [number, number] }) | undefined)?.spot ?? [e.player.x, e.player.y - 80];
    if (withBait) upd((q) => ({ ...q, bag: { ...q.bag, bait: Math.max(0, (q.bag.bait ?? 1) - 1) } }));
    sfx.cast();
    e.playAction("fish", () => { e.bobber = { x: spot[0], y: spot[1], t: 0, bite: false }; e.burst(spot[0], spot[1], "splash", 8); sfx.splash(); });
  }, [upd]);
  const fishBite = useCallback(() => {
    const e = engineRef.current; if (!e?.bobber) return;
    e.bobber.bite = true; sfx.bite(); e.burst(e.bobber.x, e.bobber.y, "splash", 6); e.float(e.bobber.x, e.bobber.y - 24, "!", "#ffe48a");
  }, []);
  const fishResult = useCallback((caught: boolean) => {
    const e = engineRef.current; const b = e?.bobber; if (e) e.bobber = null;
    setFishing2(false); wear("rod", 2);
    if (caught) {
      addItem("fish_bass", 1); upd((q) => ({ ...q, xp: { ...q.xp, fishing: q.xp.fishing + 35 } })); sfx.catch();
      if (b && e) { e.burst(b.x, b.y, "splash", 14); e.float(e.player.x, e.player.y - 90, "+1 Silver Lake Bass", "#ffe48a"); }
      pushBanner("fishing_rod", <>+35 <b>Fishing XP</b></>); pushBanner("fish_bass", <>Caught: <b>Silver Lake Bass!</b></>, true);
    } else { sfx.lose(); say("The bass got away. Cast again!"); }
  }, [wear, addItem, upd, pushBanner, say]);

  const farmTap = useCallback((i: number) => {
    const e = engineRef.current; const grids = e?.scene.farmGrids ?? (e?.scene.farmGrid ? [e.scene.farmGrid] : []); if (!e || !grids.length) return;
    const pos = farmTileCenter(grids, i); if (!pos) return;
    const [cx, cy] = pos;
    const s = saveRef.current; const t: Tile = s.tiles[i] ?? {}; const nowT = Date.now();
    e.player.dir = Math.abs(cx - e.player.x) > Math.abs(cy - e.player.y) ? (cx < e.player.x ? "left" : "right") : (cy < e.player.y ? "up" : "down");
    const farmer = profileRef.current?.starter === 3;
    const pr = tileProgress(t, nowT);
    if (t.crop && pr >= 1) {
      const crop = t.crop as ItemId; const n = 2 + (farmer ? 1 : 0);
      addItem(crop, n); upd((q) => { const tiles = [...q.tiles]; tiles[i] = {}; return { ...q, tiles, xp: { ...q.xp, farming: q.xp.farming + 20 } }; });
      sfx.harvest(); e.playAction("farm"); e.burst(cx, cy - 10, "leaf", 14); e.burst(cx, cy - 10, "gold", 6); e.float(cx, cy - 34, "+" + n + " " + ITEMS[crop].name, "#ffe48a");
      pushBanner(CROP_ICON[crop] ?? "harvest_basket", <>+{n} <b>{ITEMS[crop].name}</b></>, true); pushBanner("harvest_basket", <>+20 <b>Farming XP</b></>);
      return;
    }
    if (t.crop) {
      if (farmTool === "watering_can" && !t.wet) {
        const el = nowT - (t.at ?? nowT), remain = (t.dur ?? 0) * 1000 - el;
        upd((q) => { const tiles = [...q.tiles]; tiles[i] = { ...t, dur: (el + remain / 2) / 1000, wet: true }; return { ...q, tiles, xp: { ...q.xp, farming: q.xp.farming + 4 } }; });
        sfx.water(); e.burst(cx, cy - 6, "splash", 10); e.float(cx, cy - 34, "Watered! Growing 2x faster", "#9fdcff");
        return;
      }
      const left = Math.max(1, Math.ceil(((t.dur ?? 0) * 1000 - (nowT - (t.at ?? 0))) / 1000));
      e.float(cx, cy - 34, t.wet ? "Ripe in " + left + "s" : "Ripe in " + left + "s · water it!", "#c8f0a0");
      return;
    }
    if (!farmTool.startsWith("seed_")) { sfx.error(); say("Pick a seed packet on the hotbar to plant"); return; }
    const have = s.bag[farmTool as ItemId] ?? 0; const info = SEED_INFO[farmTool];
    if (!have) { sfx.error(); say("Out of " + info.name + " Seeds. Mira sells more at the Supermarket."); return; }
    upd((q) => { const tiles = [...q.tiles]; tiles[i] = { crop: info.crop, seed: farmTool, at: Date.now(), dur: info.grow * (farmer ? 0.8 : 1) }; return { ...q, tiles, bag: { ...q.bag, [farmTool]: (q.bag[farmTool as ItemId] ?? 1) - 1 }, xp: { ...q.xp, farming: q.xp.farming + 5 } }; });
    sfx.plant(); e.playAction("farm"); e.burst(cx, cy - 6, "leaf", 8); e.float(cx, cy - 34, "Planted " + info.name, "#c8f0a0");
  }, [farmTool, addItem, upd, say, pushBanner]);

  const goDest = useCallback((d: Dest) => { setMapOpen(null); houseReturn.current = null; void travel(d.scene, d.at, "down"); }, [travel]);
  const plantFromBag = useCallback((seed: FarmTool) => {
    setFarmTool(seed); setBagOpen(false);
    if (engineRef.current?.scene.id !== "farm") { const d = DESTS.find((q) => q.id === "farm"); if (d) goDest(d); say("Tap a glowing tilled tile to plant"); }
    else say("Tap a glowing tilled tile to plant");
  }, [goDest, say]);
  const sellOne = useCallback((k: ItemId) => {
    const it = ITEMS[k]; if (!(saveRef.current.bag[k] ?? 0)) return;
    upd((q) => ({ ...q, gold: q.gold + it.sell, earned: q.earned + it.sell, bag: { ...q.bag, [k]: (q.bag[k] ?? 1) - 1 }, flags: { ...q.flags, sold: true } }));
    sfx.coin(); pushBanner("coin", <>+{it.sell} <b>{SOFT_CURRENCY}</b></>, true);
  }, [upd, pushBanner]);
  const chatId = useRef(0);
  const sendChat = useCallback((t: string) => { setChat((c) => [...c.slice(-20), { id: ++chatId.current, who: profileRef.current?.name ?? "You", text: t }]); sfx.click(); }, []);
  const stackPress = useCallback((id: StackId) => {
    sfx.click();
    if (id === "skates") { toggleSkates(); return; }
    if (id === "map") { setPanel(null); setBagOpen(false); setMapOpen((m) => (m ? null : "map")); return; }
    if (id === "bag") { setPanel(null); setMapOpen(null); setBagOpen((b) => !b); return; }
    setBagOpen(false); setMapOpen(null); setPanel((p) => (p === id ? null : id));
  }, [toggleSkates]);

  // ------------------------------------------------------------------ engine boot
  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return;
    const eng = new CityEngine(cv, {
      onProgress: (d, t) => setProgress(0.06 + 0.94 * (d / Math.max(1, t))),
      onHud: (h) => setHud(h),
      onInteract: (i) => onInteractRef.current(i),
    });
    engineRef.current = eng;
    (window as unknown as { __city: CityEngine }).__city = eng;
    const fit = () => {
      eng.resize(window.innerWidth, window.innerHeight, Math.min(3, window.devicePixelRatio || 1));
      const c = window.matchMedia("(pointer: coarse)").matches; setCoarse(c);
      setPortraitTouch(false);
    };
    fit(); window.addEventListener("resize", fit); window.addEventListener("orientationchange", fit);
    let alive = true; const t0 = performance.now();
    eng.preload(SCENES).then(() => {
      if (!alive) return;
      eng.start();
      window.setTimeout(() => { if (alive) void eng.prefetch(LAZY_SCENES); }, 1500);
      const wait = Math.max(0, 1200 - (performance.now() - t0));
      window.setTimeout(() => { if (alive) { setProgress(1); setReady(true); } }, wait);
    });
    return () => { alive = false; eng.stop(); window.removeEventListener("resize", fit); window.removeEventListener("orientationchange", fit); };
  }, []);

  useEffect(() => { const e = engineRef.current; if (e) { e.paused = !!dlg || phase !== "playing" || bagOpen || board !== null || storeOpen || menuOpen || portraitTouch || !!fishing || busy || !!mining || fishing2 || !!mapOpen; if (e.paused) { e.keys.clear(); e.setStick(0, 0); } } }, [dlg, phase, bagOpen, storeOpen, menuOpen, portraitTouch, fishing, busy, board, mining, fishing2, mapOpen]);
  useEffect(() => { if (dlg && !engineRef.current?.focus) { /* focus set by talkTo */ } }, [dlg]);

  // prompt pill position (React draws it so it can be tapped on touch screens)
  useEffect(() => {
    let raf = 0, last = "";
    const tick = () => {
      const e = engineRef.current; const r = e && phase === "playing" && !dlg && !fishing && !mining && !fishing2 ? e.promptRect() : null;
      const k = r ? Math.round(r.x) + "," + Math.round(r.y) + e?.prompt?.id : "";
      if (k !== last) { last = k; setPr(r); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, dlg, fishing, mining, fishing2]);

  // keyboard
  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      const e = engineRef.current; if (!e || phase !== "playing") return;
      if ((ev.target as HTMLElement)?.tagName === "INPUT") return;
      if (mining || fishing2) return;
      if ((ev.code === "ShiftLeft" || ev.code === "ShiftRight") && !dlg) { if (!ev.repeat) toggleSkates(); return; }
      if (fishing?.stage === "bite" && (ev.code === "Space" || ev.code === "KeyE" || ev.code === "Enter")) { ev.preventDefault(); hook(); return; }
      if (dlg || fishing) return;
      if (ev.code === "Escape") { setBoard(null); setBagOpen(false); setStoreOpen(false); setMenuOpen(false); setMapOpen(null); setPanel(null); return; }
      if (ev.code === "KeyM") { setBagOpen(false); setMapOpen((m) => (m ? null : "map")); return; }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(ev.code)) ev.preventDefault();
      if (ev.code === "KeyI" || ev.code === "Tab") { ev.preventDefault(); setBagOpen((b) => !b); return; }
      if (bagOpen || menuOpen || mapOpen) return;
      if (e.scene?.id === "farm" && /^Digit[1-5]$/.test(ev.code)) { const tools: FarmTool[] = ["seed_sunberry", "seed_wheat", "seed_moonroot", "watering_can", "harvest_basket"]; setFarmTool(tools[Number(ev.code.slice(5)) - 1]); sfx.click(); return; }
      if (ev.code === "KeyE" || ev.code === "Enter" || ev.code === "Space") { e.interact(); return; }
      if (ev.code === "KeyZ") { e.toggleZoom(); return; }
      if (ev.code === "Digit1") upd((s) => ({ ...s, active: "pickaxe" }));
      if (ev.code === "Digit2") upd((s) => ({ ...s, active: "rod" }));
      if (ev.code === "Digit3") upd((s) => ({ ...s, active: "hoe" }));
      e.key(ev.code, true);
    };
    const up = (ev: KeyboardEvent) => engineRef.current?.key(ev.code, false);
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [phase, dlg, fishing, bagOpen, menuOpen, hook, upd, mining, fishing2, toggleSkates, mapOpen]);

  // ------------------------------------------------------------------ start flows
  const tryLandscape = useCallback(async () => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: "hide" }); } catch { /* not allowed here */ }
    try { const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }; if (o?.lock) await o.lock("landscape"); } catch { /* iOS ignores the lock; the rotate screen covers it */ }
  }, []);
  const enterCity = useCallback(async (p: Profile, intro: boolean) => {
    const e = engineRef.current; if (!e) return;
    await e.setPlayer({ ...p.look, outfit: outfitRef.current ?? p.look.outfit }, p.name);
    portraits.current = {};
    const qs = new URLSearchParams(window.location.search);
    const cine = intro || qs.get("entry") === "1" || (entryRef.current && qs.get("autostart") !== "1");
    entryRef.current = false;
    await e.loadScene("city", cine ? [PLAZA[0], PLAZA[1] + 220] : PLAZA, "up");
    setLeaving(true); setPhase("playing");
    window.setTimeout(() => setLeaving(false), 700);
    setZoneMusic("town");
    if (cine) {
      e.walkPath([[PLAZA[0], PLAZA[1] + 90], [PLAZA[0], PLAZA[1]]], 0.9);
      setWelcome(true);
      window.setTimeout(() => setWelcome(false), 3600);
    }
    if (intro) {
      const wait = cine ? 3400 : 900;
      const mayor: Actor = { name: "Mayor Hollis", sheet: e.folkSheets.mayor, x: PLAZA[0] + 40, y: PLAZA[1] - 52, dir: "down", moving: false, anim: 0, path: [], routeIdx: 0, idle: 99, idleFor: 99, id: "mayor_intro" };
      e.npcs.push(mayor); e.player.dir = "up";
      window.setTimeout(() => {
        e.focusOn(PLAZA[0] + 20, PLAZA[1] - 48);
        const por = portraitOf("mayor");
        setDlg({ id: "intro", build: () => ({ key: "intro", name: "Mayor Hollis", title: "Mayor of Crystal Hollow", portrait: por, pages: LINES.intro.map(fill),
          onDone: () => { mayor.path = e.findPath(mayor.x, mayor.y, PLAZA[0], 1344); window.setTimeout(() => { e.npcs = e.npcs.filter((n) => n !== mayor); }, 2600); } }) });
      }, wait);
    } else say("Welcome back, " + p.name);
  }, [portraitOf, fill, say]);

  const onPlay = useCallback(() => { void tryLandscape(); sfx.tick(); setPhase("onboarding"); }, [tryLandscape]);
  const onContinue = useCallback(() => { void tryLandscape(); sfx.tick(); if (profile) void enterCity(profile, false); }, [tryLandscape, profile, enterCity]);
  const onboardDone = useCallback((p: Profile) => {
    setProfile(p); const s = freshSave(p.starter); setSave(s);
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* storage blocked */ }
    void enterCity(p, true);
  }, [enterCity]);
  const newCharacter = useCallback(() => { setMenuOpen(false); setDlg(null); setPhase("onboarding"); }, []);

  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get("autostart") === "1") {
      const p: Profile = profile ?? { name: q.get("name") ?? "Ada", starter: (Number(q.get("starter")) || 1) as 1 | 2 | 3, look: STARTERS[(Number(q.get("starter")) || 1) - 1].look };
      setProfile(p);
      void (async () => {
        await enterCity(p, false);
        const at = q.get("at")?.split(",").map(Number); const scene = q.get("scene");
        if (scene || at) await engineRef.current?.loadScene(scene ?? "city", at && at.length === 2 ? [at[0], at[1]] : null, (q.get("face") as Dir) ?? "down");
        setToast(null);
      })();
    }
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // ------------------------------------------------------------------ render
  const dlgData = useMemo(() => (dlg ? dlg.build(save) : null), [dlg, save]);
  const st = STARTERS.find((s) => s.id === profile?.starter);
  const objectives = [
    !save.flags.mayor && "Meet Mayor Hollis in the Town Hall",
    !save.flags.board && "Talk to Zara at the Task Board",
    !save.flags.travelled && "Travel to the Dock, Mine or Farm",
    !save.flags.sold && "Sell your haul to Mira at the Supermarket",
  ].filter(Boolean) as string[];
  const active = TASKS.filter((t) => save.tasks[t.id]?.accepted && !save.tasks[t.id]?.done);
  const promptLabel = hud.prompt?.prompt ?? "";
  const eng = engineRef.current;
  const farmGrids = hud.scene === "farm" ? (eng?.scene.farmGrids ?? (eng?.scene.farmGrid ? [eng.scene.farmGrid] : [])) : [];
  const portraitUrl = phase === "playing" ? portraitOf("player") : null;
  const sceneTitle = TITLES[hud.scene] ?? eng?.scene?.city ?? "Crystal Hollow";
  const objList: { text: string; ok?: boolean; count?: string }[] = [
    ...active.map((t) => ({ text: t.title, ok: save.tasks[t.id].progress >= t.goal, count: save.tasks[t.id].progress + "/" + t.goal })),
    { text: "Meet Mayor Hollis in the Town Hall", ok: save.flags.mayor },
    { text: "Mine a crystal in the Crystal Mine", ok: save.xp.mining > 0 },
    { text: "Catch a bass at Crystal Lake", ok: save.xp.fishing > 0 },
    { text: "Plant a seed on Sunfield Farm", ok: save.xp.farming > 0 },
    { text: "Sell your haul at the Supermarket", ok: save.flags.sold },
  ].sort((a, b) => Number(!!a.ok) - Number(!!b.ok));
  const outfits = profile ? [STARTERS.find((q) => q.id === profile.starter)!.look.outfit].flatMap((o) => [o, o + "_b", o + "_c"]) as Outfit[] : [];
  const bagEntries: BagEntry[] = (() => {
    const out: BagEntry[] = [];
    const kindCls: Record<string, string> = { seed: "seed", gem: "gem", ore: "gem", crop: "crop", fish: "fish", bait: "seed" };
    for (const k of Object.keys(ITEMS) as ItemId[]) {
      const n = save.bag[k] ?? 0; if (n <= 0) continue; const it = ITEMS[k]; const v7 = it.icon.startsWith("v7/");
      const isSeed = it.kind === "seed" && k in SEED_INFO;
      out.push({ key: k, name: it.name, icon: v7 ? it.icon.slice(3) : undefined, render: v7 ? undefined : () => <Icon name={it.icon} size={40} />, qty: n, cls: kindCls[it.kind] ?? "", kind: it.kind === "seed" ? "seed" : "item",
        stats: [["Type", it.kind.toUpperCase()], ["Sell", it.sell + " " + SOFT_CURRENCY], ...(isSeed ? [["Grows", SEED_INFO[k].grow + "s"] as [string, string]] : [])], desc: it.note,
        pill: isSeed ? "PLANTABLE" : it.kind === "gem" ? "EXCHANGE +4" : undefined,
        actions: [...(isSeed ? [{ label: "PLANT", tone: "e" as const, onClick: () => plantFromBag(k as FarmTool) }] : []), { label: "SELL 1", tone: "g" as const, onClick: () => sellOne(k) }] });
    }
    const t = save.tools; const durOf = (id: ToolId) => t[id].dur / MAX_DUR[t[id].tier];
    out.push({ key: "t_pickaxe", name: TOOL_NAMES.pickaxe[t.pickaxe.tier], icon: "pickaxe", cls: "tool", kind: "tool", lv: "T" + (t.pickaxe.tier + 1), dur: durOf("pickaxe"), stats: [["Durability", t.pickaxe.dur + "/" + MAX_DUR[t.pickaxe.tier]], ["Mining Lv", String(lvl(save.xp.mining))]], desc: "Swing at glowing crystal clusters in the Crystal Mine.", pill: save.active === "pickaxe" ? "EQUIPPED" : undefined,
      actions: [{ label: save.active === "pickaxe" ? "EQUIPPED" : "EQUIP", tone: "e", disabled: save.active === "pickaxe", onClick: () => { upd((q) => ({ ...q, active: "pickaxe" })); sfx.click(); } }] });
    out.push({ key: "t_rod", name: "Bamboo " + TOOL_NAMES.rod[t.rod.tier].replace(" Rod", "") + " Rod", icon: "fishing_rod", cls: "tool", kind: "tool", lv: "T" + (t.rod.tier + 1), dur: durOf("rod"), stats: [["Durability", t.rod.dur + "/" + MAX_DUR[t.rod.tier]], ["Fishing Lv", String(lvl(save.xp.fishing))]], desc: "Cast from the end of the Crystal Lake dock.", pill: save.active === "rod" ? "EQUIPPED" : undefined,
      actions: [{ label: save.active === "rod" ? "EQUIPPED" : "EQUIP", tone: "e", disabled: save.active === "rod", onClick: () => { upd((q) => ({ ...q, active: "rod" })); sfx.click(); } }] });
    out.push({ key: "t_can", name: "Watering Can", icon: "watering_can", cls: "tool", kind: "tool", stats: [["Effect", "2x growth"], ["Farming Lv", String(lvl(save.xp.farming))]], desc: "Water a growing tile on Sunfield Farm to halve its time left.",
      actions: [{ label: "EQUIP", tone: "e", onClick: () => plantFromBag("watering_can") }] });
    out.push({ key: "t_basket", name: "Harvest Basket", icon: "harvest_basket", cls: "tool", kind: "tool", stats: [["Effect", "Harvest"], ["Bonus", profile?.starter === 3 ? "+1 crop" : "None"]], desc: "Tap a READY tile to gather its crop into your bag.",
      actions: [{ label: "EQUIP", tone: "e", onClick: () => plantFromBag("harvest_basket") }] });
    out.push({ key: "t_skates", name: "Roller Skates", icon: "roller_skates", cls: "tool", kind: "tool", lv: "2X", stats: [["Speed", "2x outdoors"], ["Shortcut", "Shift"]], desc: "Zip across Crystal City twice as fast. Toggle any time from the HUD.", pill: save.skates ? "EQUIPPED" : undefined,
      actions: [{ label: save.skates ? "UNEQUIP" : "EQUIP", tone: save.skates ? "r" : "e", onClick: toggleSkates }] });
    for (const o of outfits) {
      const look = profile ? { ...profile.look, outfit: o } : null; const on = (outfit ?? profile?.look.outfit) === o;
      out.push({ key: "s_" + o, name: o.replace("_b", " II").replace("_c", " III").replace(/^./, (c) => c.toUpperCase()) + " Outfit", render: () => (look ? <div className="v7-skin"><CharPreview look={look} mode="idle" scale={1} /></div> : null), cls: "tool", kind: "skin",
        stats: [["Community", profile ? COMMUNITIES[profile.starter].short : "-"], ["Slot", "Outfit"]], desc: "Same outfit, fresh colour palette for exploring Crystal Hollow.", pill: on ? "WEARING" : undefined,
        actions: [{ label: on ? "WEARING" : "EQUIP", tone: "e", disabled: on, onClick: () => { setOutfit(o); outfitRef.current = o; const en = engineRef.current; if (en && profile) void en.setPlayer({ ...profile.look, outfit: o }, profile.name).then(() => { portraits.current = {}; }); sfx.click(); } }] });
    }
    return out;
  })();

  return (
    <div className="cr-root fixed inset-0 overflow-hidden bg-[#1c1830] text-white" data-move={moveMode}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none select-none"
        onPointerDown={(ev) => { if (fishing?.stage === "bite") { hook(); return; } if (phase !== "playing" || dlg || fishing) return; if (joy && ev.pointerType !== "mouse") return; const r = (ev.target as HTMLCanvasElement).getBoundingClientRect(); engineRef.current?.click(ev.clientX - r.left, ev.clientY - r.top); }} />

      {phase === "playing" && (
        <>
          <TopLeft portrait={portraitUrl} title={sceneTitle} zone={hud.zone} clock={gameClock(save.day0 ?? now, now)} objectives={objList} open={objOpen} onToggle={() => setObjOpen((o) => !o)} />
          <TopRight gold={save.gold} rush={save.rush ?? 0} onRushInfo={() => setStoreOpen(true)} softName={SOFT_CURRENCY} premiumName={PREMIUM_CURRENCY} />
          <IconStack skates={save.skates} bagCount={bagCount(save.bag)} active={bagOpen ? "bag" : mapOpen ? "map" : panel} onPress={stackPress} events={3} />
          {farmGrids.length > 0 && eng && <FarmLayer engine={eng} grids={farmGrids} tiles={save.tiles} tool={farmTool} now={now} onTap={farmTap} canPlant={(save.bag[farmTool as ItemId] ?? 0) > 0} />}
          {farmGrids.length > 0 && !dlg && !bagOpen && <FarmHotbar tool={farmTool} setTool={(t) => { setFarmTool(t); sfx.click(); }} counts={save.bag as Record<string, number>} />}
          {!mining && !fishing2 && !(farmGrids.length > 0 && joy) && <div className={farmGrids.length > 0 ? "v7-chat-up" : ""}><ChatBar msgs={chat} onSend={sendChat} joy={joy} name={profile?.name ?? "settler"} /></div>}
          {joy && !dlg && !fishing && !bagOpen && !menuOpen && !storeOpen && board === null && !mining && !fishing2 && !mapOpen && (
            <>
              <Joystick engine={engineRef} />
              <ActionButton ready={!!hud.prompt} label="Use" onPress={() => engineRef.current?.interact()} />
            </>
          )}
          {(coarse || joy) && (
            <div className="cr-move-wrap absolute left-1/2 top-2 z-20 -translate-x-1/2 sm:top-3">
              <MoveToggle mode={moveMode} onChange={chooseMove} />
            </div>
          )}
          {!coarse && <div className="cr-keys pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 md:block">WASD or click to move · E interact · Shift skates · M map · I bag</div>}
        </>
      )}

      {/* prompt pill near the player, tappable */}
      {pr && promptLabel && phase === "playing" && !dlg && !fishing && !mining && !fishing2 && (
        <button className="cr-prompt absolute z-20" style={{ left: Math.round(pr.x), top: Math.round(pr.y) + 4 }} aria-label={promptLabel}
          onPointerDown={(ev) => ev.stopPropagation()} onClick={() => engineRef.current?.interact()}>
          {!coarse && <kbd>E</kbd>}<span>{promptLabel}</span>
        </button>
      )}

      {mining && phase === "playing" && <MiningGame key={mining.node} ore={mining.ore} tier={save.tools.pickaxe.tier} onSwing={mineSwing} onGem={mineGem} onEnd={mineEnd} />}
      {fishing2 && phase === "playing" && <FishingGame bait={save.bag.bait ?? 0} rodTier={save.tools.rod.tier} onCast={fishCast} onBite={fishBite} onReelTick={() => sfx.reel()} onResult={fishResult}
        onClose={() => { const e = engineRef.current; if (e) e.bobber = null; setFishing2(false); }} />}
      {phase === "playing" && <Banners items={banners} />}

      {dlgData && <Dialogue d={dlgData} onClose={closeDlg} />}

      {storeOpen && phase === "playing" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(10,8,24,0.45)] p-3" onClick={() => setStoreOpen(false)}>
          <div className="cr-panel cr-store" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={PREMIUM_CURRENCY}>
            <div className="cr-ob-head"><span className="w-[56px]" /><h2 className="cr-h2">{PREMIUM_CURRENCY}</h2><button className="cr-x static" aria-label="Close" onClick={() => setStoreOpen(false)}>X</button></div>
            <div className="cr-store-sub">Rare in-game rewards for {PREMIUM_USES.join(", ").toLowerCase()}. You have <b>{save.rush ?? 0} {PREMIUM_CURRENCY}</b>.</div>
            <div className="cr-store-grid">
              {TASKS.map((t) => {
                const rushReward = Math.max(2, Math.round(t.reward / 10));
                const done = !!save.tasks[t.id]?.done;
                return (
                  <div key={t.id} className="cr-pack">
                    <span className="cr-pack-tag">{done ? "Completed" : t.place}</span>
                    <V7Icon name="wallet" size={40} />
                    <div className="cr-pack-n">+{rushReward}</div>
                    <div className="cr-pack-b">{t.title}</div>
                    <div className="cr-hint text-center text-[12px]">+{t.reward} {SOFT_CURRENCY}</div>
                  </div>
                );
              })}
            </div>
            <div className="cr-hint mt-2 text-center">Earn {PREMIUM_CURRENCY} by completing Task Board jobs for Zara on Town Hall Plaza.</div>
          </div>
        </div>
      )}

      {bagOpen && phase === "playing" && <BagModal entries={bagEntries} capacity={60} onClose={() => setBagOpen(false)} />}

      {mapOpen && phase === "playing" && <MapModal here={hud.scene} zone={hud.zone} viaCart={mapOpen === "cart"} onGo={goDest} onClose={() => setMapOpen(null)} />}

      {panel && phase === "playing" && (
        <Panel title={panel === "events" ? "EVENTS" : panel === "profile" ? "PROFILE" : panel === "tasks" ? "TASKS" : "SETTINGS"} icon={"hud_" + panel} onClose={() => setPanel(null)}>
          {panel === "settings" && (<>
            <div className="v7-row"><span>MUSIC</span><button className={"v7-tog " + (!musicOff ? "on" : "")} onClick={() => setMusicOff((m) => !m)}>{musicOff ? "OFF" : "ON"}</button></div>
            <div className="v7-row"><span>SOUND FX</span><button className={"v7-tog " + (!muted ? "on" : "")} onClick={() => setMuted((m) => !m)}>{muted ? "OFF" : "ON"}</button></div>
            <div className="v7-row"><span>MOVEMENT</span><span className="flex gap-1"><button className={"v7-tog " + (joy ? "on" : "")} onClick={() => chooseMove("joystick")}>STICK</button><button className={"v7-tog " + (!joy ? "on" : "")} onClick={() => chooseMove("tap")}>TAP</button></span></div>
            <div className="v7-row"><span>ROLLER SKATES</span><button className={"v7-tog " + (save.skates ? "on" : "")} onClick={toggleSkates}>{save.skates ? "ON" : "OFF"}</button></div>
            <div className="v7-row"><span className="v7-dimt">SHIFT skates · M map · I bag · E use</span></div>
            <div className="v7-row"><button className="v7-btn r" style={{ width: "100%" }} onClick={() => { setPanel(null); newCharacter(); }}>NEW CHARACTER</button></div>
          </>)}
          {panel === "profile" && profile && (<>
            <div className="v7-row"><span>{profile.name}</span><span className="v7-gold">{st?.name}</span></div>
            <div className="v7-row"><span>COMMUNITY</span><button className="v7-tog on" onClick={() => { setPanel(null); openBoard(profile.starter); }}>{COMMUNITIES[profile.starter].short}</button></div>
            {(["mining", "fishing", "farming"] as const).map((k) => (
              <div key={k} className="v7-row"><V7Icon name={k === "mining" ? "pickaxe" : k === "fishing" ? "fishing_rod" : "watering_can"} size={18} /><span style={{ width: 70 }}>{k.toUpperCase()} LV {lvl(save.xp[k])}</span><span className="v7-xp"><i style={{ width: (save.xp[k] % 100) + "%" }} /></span></div>
            ))}
            <div className="v7-row"><span>EARNED THIS WEEK</span><span className="v7-gold">{save.earned} {SOFT_CURRENCY}</span></div>
          </>)}
          {panel === "tasks" && (<>
            {objList.slice(0, 6).map((o) => <div key={o.text} className="v7-row"><span className={o.ok ? "v7-em" : ""}>{o.ok ? "DONE · " : ""}{o.text}</span>{o.count && <span className="v7-gold">{o.count}</span>}</div>)}
            <div className="v7-row"><button className="v7-btn g" style={{ width: "100%" }} onClick={() => { setPanel(null); const d = DESTS.find((q) => q.id === "plaza"); if (d) goDest(d); }}>GO TO ZARA&apos;S TASK BOARD</button></div>
          </>)}
          {panel === "events" && (<>
            {[{ t: "Weekly Mining League", p: "Crystal Arena", d: "arena", i: "pickaxe" }, { t: "Silver Bass Derby", p: "Crystal Lake", d: "lake", i: "fish_bass" }, { t: "Sunfield Harvest Fair", p: "Sunfield Farm", d: "farm", i: "harvest_basket" }].map((ev) => (
              <div key={ev.t} className="v7-row"><V7Icon name={ev.i} size={22} /><span style={{ flex: 1 }}>{ev.t}<br /><span className="v7-dimt">{ev.p}</span></span><button className="v7-tog on" onClick={() => { setPanel(null); const d = DESTS.find((q) => q.id === ev.d); if (d) goDest(d); }}>GO</button></div>
            ))}
          </>)}
        </Panel>
      )}

      {board !== null && phase === "playing" && (() => { const c = COMMUNITIES[board]; const member = (profile?.starter ?? 1) === board; return (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[rgba(8,6,20,0.55)] p-2" onClick={() => setBoard(null)}>
          <div className="cr-panel cr-board" style={{ ["--cc" as string]: c.colour }} onClick={(e) => e.stopPropagation()}>
            <div className="cr-ob-head"><span className="cr-comm-ico"><V7Icon name={board === 1 ? "pickaxe" : board === 2 ? "fishing_rod" : "watering_can"} size={22} /></span><div className="min-w-0 flex-1"><h2 className="cr-h2">{c.name}</h2><div className="cr-hint">{c.trade} community of Crystal Hollow</div></div><button className="cr-x static" aria-label="Close" onClick={() => setBoard(null)}>X</button></div>
            <div className="cr-board-status">{member ? "You are a member. Welcome, " + (profile?.name ?? profileRef.current?.name ?? "settler") + "!" : "Visiting. This community belongs to the " + c.trade.toLowerCase() + "."} <span>Hub: {c.hub}</span></div>
            <div className="cr-board-grid">
              <div><div className="cr-kicker">Members</div><ul className="cr-board-list">{c.members.map((m) => <li key={m.name}><b>{m.name}</b><span>{m.rank}</span></li>)}{member && <li className="me"><b>{profile?.name}</b><span>New member</span></li>}</ul></div>
              <div><div className="cr-kicker">Community tasks</div><ul className="cr-board-list tasks">{c.tasks.map((t) => <li key={t.title}><b>{t.title}</b><span>{t.detail}</span></li>)}</ul>
                <div className="cr-kicker mt-2">Member perks</div><ul className="cr-board-list perks">{c.perks.map((t) => <li key={t}><i />{t}</li>)}</ul></div>
            </div>
            <div className="cr-board-tabs">{([1, 2, 3] as const).map((k) => <button key={k} className={"cr-cta " + (k === board ? "cr-cta-primary" : "")} onClick={() => setBoard(k)}>{COMMUNITIES[k].short}</button>)}</div>
          </div>
        </div>
      ); })()}

      {welcome && phase === "playing" && <div className="cr-welcome pointer-events-none absolute left-1/2 top-[18%] z-30 -translate-x-1/2"><span>Welcome to Crystal Hollow</span><em>{profile ? COMMUNITIES[profile.starter].name + " member" : ""}</em></div>}

      {toast && phase === "playing" && <div className="cr-toast pointer-events-none absolute left-1/2 top-[14%] z-30 -translate-x-1/2">{toast}</div>}
      {title && <div className="cr-title pointer-events-none absolute left-1/2 top-[26%] z-30 -translate-x-1/2"><span>{title}</span></div>}
      <div className={"cr-fade pointer-events-none absolute inset-0 z-[35] " + (fade ? "on" : "")} />

      {phase !== "playing" && (
        <LoadingScreen progress={progress} ready={ready} leaving={leaving} onPlay={onPlay} onContinue={profile ? onContinue : undefined} onNew={profile ? onPlay : undefined} name={profile?.name} />
      )}
      {phase === "onboarding" && <Onboarding onDone={onboardDone} initial={null} />}
    </div>
  );
}

export type { Look };
