"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CityEngine, type Actor, type Dir, type HudState, type Interact } from "./engine";
import { FOLK, STARTERS, portrait, type Look, type Outfit } from "./charsheet";
import { ITEMS, LINES, MAX_DUR, PREMIUM_CURRENCY, PREMIUM_PACKS, PREMIUM_PAYMENTS_LIVE, PREMIUM_USES, SOFT_CURRENCY, SPEAKERS, TASKS, TOOL_ICON, TOOL_NAMES, UPGRADE, repairCost, type ItemId, type ToolId, type ToolState } from "./content";
import LoadingScreen from "./LoadingScreen";
import Onboarding, { type Profile } from "./Onboarding";
import Dialogue, { type Choice, type DialogueData } from "./Dialogue";
import Fishing from "./Fishing";
import { sfx } from "./sfx";
import "./city.css";
import { COMMUNITIES, HOUSE_DEEDS, DEED_NFT_STATUS } from "./community";
import { startMusic } from "./sfx";
import { Joystick, ActionButton, MoveToggle, MOVE_MODE_KEY, type MoveMode } from "./TouchControls";

const SCENES = ["city", "townhall", "market", "toolshop", "home", "arena", "dock", "mine", "farm", "cottage", "villa", "manor"];
const HOUSE_INTERIORS = ["home", "cottage", "villa", "manor"];
type HouseInteract = Interact & { house?: string; back?: boolean };
const PLAZA: [number, number] = [1536, 1010];
const PROFILE_KEY = "crystalrush.profile.v1", SAVE_KEY = "crystalrush.save.v1";

type Bag = Partial<Record<ItemId, number>>;
interface Plot { state: "grass" | "tilled" | "growing" | "ripe"; crop?: "wheat" | "carrot"; at?: number }
interface TaskState { accepted: boolean; progress: number; done: boolean }
interface Save {
  gold: number; rush: number; bag: Bag; storage: Bag; tools: Record<ToolId, ToolState>; active: ToolId; tasks: Record<string, TaskState>;
  plots: Plot[]; flags: { mayor: boolean; board: boolean; travelled: boolean; sold: boolean }; earned: number; restAt: number;
}
const freshSave = (starter: number): Save => ({
  gold: 40, rush: 0, bag: { seed_wheat: 5, bait: 2 }, storage: {},
  tools: { pickaxe: { id: "pickaxe", tier: 0, dur: MAX_DUR[0] }, rod: { id: "rod", tier: 0, dur: MAX_DUR[0] }, hoe: { id: "hoe", tier: 0, dur: MAX_DUR[0] } },
  active: starter === 1 ? "pickaxe" : starter === 2 ? "rod" : "hoe", tasks: {}, plots: Array.from({ length: 18 }, () => ({ state: "grass" as const })),
  flags: { mayor: false, board: false, travelled: false, sold: false }, earned: 0, restAt: 0,
});
const TITLES: Record<string, string> = { home: "Your Cottage", cottage: "Cottage", villa: "Villa", manor: "Manor", dock: "Fishing Dock", mine: "Crystal Mine", farm: "Sunfield Farm", city: "Crystal Hollow" };
const ORE_HP: Record<string, number> = { copper: 3, iron: 5, quartz: 4, crystal: 6, violet: 6 };
const GROW = { wheat: 40, carrot: 70 };
const bagCount = (b: Bag) => Object.values(b).reduce((n, v) => n + (v ?? 0), 0);

function Icon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={"/city/v3/icons/" + name + ".png"} width={size} height={size} alt="" className={"pixelated inline-block " + className} draggable={false} />;
}

export default function CityGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<CityEngine | null>(null);
  const [phase, setPhase] = useState<"loading" | "onboarding" | "playing">("loading");
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [progress, setProgress] = useState(0.04);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [save, setSave] = useState<Save>(() => freshSave(1));
  const saveRef = useRef(save); saveRef.current = save;
  const profileRef = useRef(profile); profileRef.current = profile;
  const [hud, setHud] = useState<HudState>({ scene: "city", zone: "Town Hall Plaza", tileX: 48, tileY: 31, prompt: null });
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
      const s = localStorage.getItem(SAVE_KEY); if (s) setSave({ ...freshSave(1), ...JSON.parse(s) });
      setMuted(localStorage.getItem("crystalrush.muted") === "1");
    } catch { /* first visit */ }
  }, []);
  useEffect(() => { if (phase === "playing") try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage full or blocked */ } }, [save, phase]);
  useEffect(() => { sfx.setMuted(muted); try { localStorage.setItem("crystalrush.muted", muted ? "1" : "0"); } catch { /* ignore */ } }, [muted]);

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
  const portraitOf = useCallback((sheetKey: string) => {
    if (portraits.current[sheetKey]) return portraits.current[sheetKey];
    const e = engineRef.current; const sh = sheetKey === "player" ? (e?.player.sheet as HTMLCanvasElement) : e?.folkSheets[sheetKey];
    if (!sh) return null;
    const url = portrait(sh, 4).toDataURL(); portraits.current[sheetKey] = url; return url;
  }, []);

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
            if (ts?.done) return { label: t.title, sub: "Completed", disabled: true, onPick: () => undefined, keep: true };
            if (ts?.accepted && ts.progress >= t.goal) return { label: "Turn in: " + t.title, sub: "+" + t.reward + " Gems", primary: true, keep: true,
              onPick: () => { upd((q) => ({ ...q, gold: q.gold + t.reward, earned: q.earned + t.reward, tasks: { ...q.tasks, [t.id]: { ...q.tasks[t.id], done: true } } })); sfx.fanfare(); say("Task complete: +" + t.reward + " Gems"); } };
            if (ts?.accepted) return { label: t.title, sub: ts.progress + " / " + t.goal + " at the " + t.place, disabled: true, onPick: () => undefined, keep: true };
            return { label: "Take: " + t.title, sub: t.detail + " Pays " + t.reward, keep: true, onPick: () => { upd((q) => ({ ...q, tasks: { ...q.tasks, [t.id]: { accepted: true, progress: 0, done: false } } })); say("Task taken: " + t.title); } };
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
          { label: "Buy 5 Sunwheat Seeds", sub: "10 Gems", keep: true, disabled: s.gold < 10, onPick: () => buy("seed_wheat", 5) },
          { label: "Buy 3 Carrot Seeds", sub: "12 Gems", keep: true, disabled: s.gold < 12, onPick: () => buy("seed_carrot", 3) },
          { label: "Buy 3 Glow Bait", sub: "9 Gems", keep: true, disabled: s.gold < 9, onPick: () => buy("bait", 3) },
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
        const n = s.bag.shard ?? 0;
        return { pages: n ? LINES.ines : [...LINES.ines, ...LINES.exchange_none], choices: n ? [{ label: "Sell " + n + " Crystal Shard" + (n > 1 ? "s" : ""), sub: "+" + n * 45 + " Gems", primary: true, keep: true,
          onPick: () => { upd((q) => ({ ...q, gold: q.gold + (q.bag.shard ?? 0) * 45, earned: q.earned + (q.bag.shard ?? 0) * 45, bag: { ...q.bag, shard: 0 } })); sfx.coin(); say("Shards sold"); } }] : undefined };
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
      pages: ["[[Deed: " + d.name + "]]", d.district + "  |  " + d.kind + "  |  For sale", d.note + " Rooms: " + d.rooms + ".", "[[Status:]] " + DEED_NFT_STATUS + ". No payment is taken in game yet. You can tour the rooms today."],
      choices: [
        { label: "Tour Interior", sub: "Walk through the furnished " + d.kind.toLowerCase(), primary: true, onPick: () => { window.setTimeout(() => onInteractRef.current({ ...p, kind: "door", to, at: undefined, face: "up" }), 50); } },
        { label: "House Deed NFT", sub: DEED_NFT_STATUS, disabled: true, keep: true, onPick: () => undefined },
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
    if (to === "mine") {
      const now = Date.now();
      for (const it of e.scene.interact) if (it.kind === "node") {
        const ore = (it as Interact & { ore: string }).ore; const n = nodes.current[it.id];
        if (!n || n.ore !== ore) nodes.current[it.id] = { hp: ORE_HP[ore], max: ORE_HP[ore], ore, respawn: 0 };
        const st = nodes.current[it.id]; if (st.hp <= 0 && st.respawn > now) e.setSprite(it.id, "ore_rubble"); else { st.hp = st.max; e.setSprite(it.id, "ore_" + ore); }
      }
    }
    if (["dock", "mine", "farm"].includes(to)) { upd((s) => ({ ...s, flags: { ...s.flags, travelled: true } })); setTitle(TITLES[to]); sfx.travel(); window.setTimeout(() => setTitle(null), 1700); }
    setFade(false); e.paused = false; setBusy(false);
  }, [busy, upd]);

  // ------------------------------------------------------------------ farm
  const plotSprite = useCallback((p: Plot) => {
    if (p.state === "grass") return "plot_grass"; if (p.state === "tilled") return "plot_tilled"; if (p.state === "ripe") return "plot_ripe_" + p.crop;
    const st = STARTERS.find((s) => s.id === profileRef.current?.starter); const dur = GROW[p.crop ?? "wheat"] * (st?.id === 3 ? 0.7 : 1) * 1000;
    const f = (Date.now() - (p.at ?? 0)) / dur; return f < 0.33 ? "plot_seeded" : f < 0.66 ? "plot_sprout" : "plot_grow_" + p.crop;
  }, []);
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      const e = engineRef.current; if (!e?.scene) return;
      const now = Date.now();
      if (e.scene.id === "farm") {
        const st = STARTERS.find((s) => s.id === profileRef.current?.starter);
        let changed = false; const plots = saveRef.current.plots.map((p) => {
          if (p.state === "growing" && now - (p.at ?? 0) >= GROW[p.crop ?? "wheat"] * (st?.id === 3 ? 0.7 : 1) * 1000) { changed = true; return { ...p, state: "ripe" as const }; }
          return p;
        });
        if (changed) upd((s) => ({ ...s, plots }));
        plots.forEach((p, i) => e.setSprite("plot_" + i, plotSprite(p)));
      }
      if (e.scene.id === "mine") for (const [nid, n] of Object.entries(nodes.current)) if (n.hp <= 0 && n.respawn <= now) { n.hp = n.max; e.setSprite(nid, "ore_" + n.ore); const o = e.objById(nid); if (o) e.burst(o.x, o.y - 14, "dust", 10); }
    }, 500);
    return () => window.clearInterval(id);
  }, [phase, upd, plotSprite]);

  // ------------------------------------------------------------------ interactions
  const onInteract = useCallback((it: Interact) => {
    const e = engineRef.current; if (!e || busy) return;
    const s = saveRef.current; const st = STARTERS.find((q) => q.id === profileRef.current?.starter);
    if (it.kind === "deed") {
      const hp = it as HouseInteract;
      const id = hp.house ?? String(it.id).replace("deed_", "");
      if (id === "starter") { onInteractRef.current({ ...it, kind: "door", to: "home", at: [224, 300], face: "up" }); return; }
      openDeedRef.current(id, hp);
      return;
    }
    if (it.npc === "community") { openBoardRef.current(); return; }
    if (it.kind === "door" && (it as HouseInteract).back && HOUSE_INTERIORS.includes(e.scene.id) && houseReturn.current) {
      const r = houseReturn.current; houseReturn.current = null;
      void travel(r.scene, [r.x, r.y], "down");
      return;
    }
    if (it.kind === "door" || it.kind === "travel") {
      if (it.to && HOUSE_INTERIORS.includes(it.to) && e.scene.id === "city") houseReturn.current = { scene: "city", x: e.player.x, y: e.player.y };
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
      const n = nodes.current[it.id]; const o = e.objById(it.id); if (!n || !o) return;
      if (n.hp <= 0) { e.float(o.x, o.y - 40, "Grows back soon", "#d4fcff"); return; }
      const tool = s.tools.pickaxe;
      if (tool.dur <= 0) { sfx.error(); say("Your pickaxe is broken. Smith Garo can repair it."); return; }
      e.player.dir = o.y - 8 < e.player.y - 4 ? (Math.abs(o.x - e.player.x) > 20 ? (o.x < e.player.x ? "left" : "right") : "up") : "down";
      sfx.swing();
      e.playAction("mine", () => {
        const dmg = (tool.tier + 1) * (st?.id === 1 ? 1.25 : 1);
        n.hp -= dmg; wear("pickaxe", 1);
        e.shake(n.hp <= 0 ? 5 : 3, 0.16); e.burst(o.x, o.y - 16, n.ore === "crystal" || n.ore === "violet" ? "crystal" : "spark", 10); sfx.hit();
        e.hpBar(it.id, o.x, o.y - 48, Math.max(0, n.hp / n.max));
        if (n.hp <= 0) {
          n.respawn = Date.now() + 30000; e.setSprite(it.id, "ore_rubble"); sfx.crack(); e.burst(o.x, o.y - 18, "crystal", 22); e.shake(6, 0.25);
          const drops: [ItemId, number][] = n.ore === "copper" ? [["copper", 2 + (Math.random() < 0.5 ? 1 : 0)]] : n.ore === "iron" ? [["iron", 2]] : n.ore === "quartz" ? [["quartz", 1 + (Math.random() < 0.4 ? 1 : 0)]]
            : [["shard", 1 + (Math.random() < (st?.id === 1 ? 0.5 : 0.25) ? 1 : 0)], ["quartz", 1]];
          drops.forEach(([k, v], i) => { addItem(k, v); window.setTimeout(() => e.float(o.x, o.y - 50 - i * 14, "+" + v + " " + ITEMS[k].name, k === "shard" ? "#72e6f4" : "#ffe48a"), i * 160); });
        }
      });
      return;
    }
    if (it.kind === "plot") {
      const idx = Number(it.id.split("_")[1]); const p = s.plots[idx]; const o = e.objById(it.id); if (!o) return;
      const tool = s.tools.hoe;
      e.player.dir = o.x < e.player.x - 12 ? "left" : o.x > e.player.x + 12 ? "right" : o.y - 16 < e.player.y ? "up" : "down";
      if (p.state === "grass") {
        if (tool.dur <= 0) { sfx.error(); say("Your hoe is broken. Smith Garo can repair it."); return; }
        e.playAction("farm", () => { wear("hoe", 1); sfx.dig(); e.burst(o.x, o.y - 12, "dust", 12); e.shake(2, 0.1); upd((q) => { const plots = [...q.plots]; plots[idx] = { state: "tilled" }; return { ...q, plots }; }); e.setSprite(it.id, "plot_tilled"); });
        return;
      }
      if (p.state === "tilled") {
        const crop = (s.bag.seed_wheat ?? 0) > 0 ? "wheat" : (s.bag.seed_carrot ?? 0) > 0 ? "carrot" : null;
        if (!crop) { sfx.error(); e.float(o.x, o.y - 40, "No seeds", "#ffb7c8"); say("Out of seeds. Mira sells them at the Supermarket."); return; }
        const key = crop === "wheat" ? "seed_wheat" : "seed_carrot";
        upd((q) => { const plots = [...q.plots]; plots[idx] = { state: "growing", crop, at: Date.now() }; return { ...q, plots, bag: { ...q.bag, [key]: (q.bag[key] ?? 0) - 1 } }; });
        e.setSprite(it.id, "plot_seeded"); e.burst(o.x, o.y - 10, "leaf", 6); sfx.tick(); e.float(o.x, o.y - 40, "Planted " + (crop === "wheat" ? "sunwheat" : "carrots"), "#c8f0a0");
        return;
      }
      if (p.state === "growing") {
        const dur = GROW[p.crop ?? "wheat"] * (st?.id === 3 ? 0.7 : 1); const left = Math.max(1, Math.ceil(dur - (Date.now() - (p.at ?? 0)) / 1000));
        e.float(o.x, o.y - 40, "Ripe in " + left + "s", "#c8f0a0"); return;
      }
      if (p.state === "ripe") {
        e.playAction("farm", () => {
          const crop = p.crop ?? "wheat"; const n = (crop === "wheat" ? 3 : 2) + (st?.id === 3 ? 1 : 0) + s.tools.hoe.tier;
          wear("hoe", 1); addItem(crop, n); sfx.harvest(); e.burst(o.x, o.y - 18, "leaf", 16); e.burst(o.x, o.y - 18, "gold", 6);
          upd((q) => { const plots = [...q.plots]; plots[idx] = { state: "tilled" }; return { ...q, plots }; }); e.setSprite(it.id, "plot_tilled");
          e.float(o.x, o.y - 46, "+" + n + " " + ITEMS[crop].name, "#ffe48a");
        });
      }
      return;
    }
    if (it.kind === "fish") {
      if (fishing) return;
      const tool = s.tools.rod;
      if (tool.dur <= 0) { sfx.error(); say("Your rod is broken. Smith Garo can repair it."); return; }
      const spot = (it as Interact & { spot: [number, number] }).spot;
      e.player.dir = spot[1] > e.player.y + 10 ? "down" : spot[0] > e.player.x ? "right" : "left";
      const useBait = (s.bag.bait ?? 0) > 0;
      const roll = Math.random() + (useBait ? 0.12 : 0) + (st?.id === 2 ? 0.08 : 0) + tool.tier * 0.05;
      const fish: ItemId = roll > 1.02 ? "koi" : roll > 0.8 ? "sunfish" : roll > 0.5 ? "carp" : "trout";
      sfx.cast(); e.paused = true;
      e.playAction("fish", () => {
        wear("rod", 2); if (useBait) upd((q) => ({ ...q, bag: { ...q.bag, bait: (q.bag.bait ?? 1) - 1 } }));
        e.bobber = { x: spot[0], y: spot[1], t: 0, bite: false }; e.burst(spot[0], spot[1], "splash", 8); sfx.splash();
        setFishing({ stage: "wait", fish });
        const wait = (useBait ? 1200 : 2200) + Math.random() * (st?.id === 2 ? 1500 : 2500);
        biteTimer.current = window.setTimeout(() => {
          if (!e.bobber) return; e.bobber.bite = true; sfx.bite(); e.burst(spot[0], spot[1], "splash", 6); e.float(spot[0], spot[1] - 24, "!", "#ffe48a");
          setFishing({ stage: "bite", fish });
          biteTimer.current = window.setTimeout(() => {
            e.bobber = null; e.paused = false; setFishing(null); sfx.lose(); say("It slipped away. Try again!");
          }, 1300);
        }, wait);
      });
      return;
    }
  }, [busy, travel, openTalk, talkTo, upd, say, wear, addItem, fishing]);
  const onInteractRef = useRef(onInteract); onInteractRef.current = onInteract;

  const hook = useCallback(() => {
    const e = engineRef.current; if (!e || fishing?.stage !== "bite") return;
    window.clearTimeout(biteTimer.current); setFishing({ ...fishing, stage: "reel" });
  }, [fishing]);
  const reelDone = useCallback((ok: boolean) => {
    const e = engineRef.current; if (!e) return;
    const f = fishing?.fish ?? "trout"; const b = e.bobber;
    e.bobber = null; e.paused = false; setFishing(null);
    if (ok) { addItem(f, 1); if (b) { e.burst(b.x, b.y, "splash", 14); e.float(e.player.x, e.player.y - 70, "+1 " + ITEMS[f].name, f === "koi" ? "#72e6f4" : "#ffe48a"); } e.shake(2, 0.12); }
    else say("The line went slack. It got away.");
  }, [fishing, addItem, say]);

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
      setPortraitTouch(c && window.innerHeight > window.innerWidth);
    };
    fit(); window.addEventListener("resize", fit); window.addEventListener("orientationchange", fit);
    let alive = true; const t0 = performance.now();
    eng.preload(SCENES).then(() => {
      if (!alive) return;
      eng.start();
      const wait = Math.max(0, 1200 - (performance.now() - t0));
      window.setTimeout(() => { if (alive) { setProgress(1); setReady(true); } }, wait);
    });
    return () => { alive = false; eng.stop(); window.removeEventListener("resize", fit); window.removeEventListener("orientationchange", fit); };
  }, []);

  useEffect(() => { const e = engineRef.current; if (e) { e.paused = !!dlg || phase !== "playing" || bagOpen || board !== null || storeOpen || menuOpen || portraitTouch || !!fishing || busy; if (e.paused) { e.keys.clear(); e.setStick(0, 0); } } }, [dlg, phase, bagOpen, storeOpen, menuOpen, portraitTouch, fishing, busy, board]);
  useEffect(() => { if (dlg && !engineRef.current?.focus) { /* focus set by talkTo */ } }, [dlg]);

  // prompt pill position (React draws it so it can be tapped on touch screens)
  useEffect(() => {
    let raf = 0, last = "";
    const tick = () => {
      const e = engineRef.current; const r = e && phase === "playing" && !dlg && !fishing ? e.promptRect() : null;
      const k = r ? Math.round(r.x) + "," + Math.round(r.y) + e?.prompt?.id : "";
      if (k !== last) { last = k; setPr(r); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, dlg, fishing]);

  // keyboard
  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      const e = engineRef.current; if (!e || phase !== "playing") return;
      if ((ev.target as HTMLElement)?.tagName === "INPUT") return;
      if (fishing?.stage === "bite" && (ev.code === "Space" || ev.code === "KeyE" || ev.code === "Enter")) { ev.preventDefault(); hook(); return; }
      if (dlg || fishing) return;
      if (ev.code === "Escape") { setBoard(null); setBagOpen(false); setStoreOpen(false); setMenuOpen(false); return; }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(ev.code)) ev.preventDefault();
      if (ev.code === "KeyI" || ev.code === "Tab") { ev.preventDefault(); setBagOpen((b) => !b); return; }
      if (bagOpen || menuOpen) return;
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
  }, [phase, dlg, fishing, bagOpen, menuOpen, hook, upd]);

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
    await e.loadScene("city", cine ? [PLAZA[0], PLAZA[1] + 230] : PLAZA, "up");
    setLeaving(true); setPhase("playing");
    window.setTimeout(() => setLeaving(false), 700);
    startMusic("town");
    if (cine) {
      e.walkPath([[PLAZA[0], PLAZA[1] + 90], [PLAZA[0], PLAZA[1]]], 0.9);
      setWelcome(true);
      window.setTimeout(() => setWelcome(false), 3600);
    }
    if (intro) {
      const wait = cine ? 3400 : 900;
      const mayor: Actor = { name: "Mayor Hollis", sheet: e.folkSheets.mayor, x: PLAZA[0] + 36, y: PLAZA[1] - 56, dir: "down", moving: false, anim: 0, path: [], routeIdx: 0, idle: 99, idleFor: 99, id: "mayor_intro" };
      e.npcs.push(mayor); e.player.dir = "up";
      window.setTimeout(() => {
        e.focusOn(PLAZA[0] + 18, PLAZA[1] - 60);
        const por = portraitOf("mayor");
        setDlg({ id: "intro", build: () => ({ key: "intro", name: "Mayor Hollis", title: "Mayor of Crystal Hollow", portrait: por, pages: LINES.intro.map(fill),
          onDone: () => { mayor.path = e.findPath(mayor.x, mayor.y, PLAZA[0], 920); window.setTimeout(() => { e.npcs = e.npcs.filter((n) => n !== mayor); }, 2600); } }) });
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

  return (
    <div className="cr-root fixed inset-0 overflow-hidden bg-[#1c1830] text-white" data-move={moveMode}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none select-none"
        onPointerDown={(ev) => { if (fishing?.stage === "bite") { hook(); return; } if (phase !== "playing" || dlg || fishing) return; if (joy && ev.pointerType !== "mouse") return; const r = (ev.target as HTMLCanvasElement).getBoundingClientRect(); engineRef.current?.click(ev.clientX - r.left, ev.clientY - r.top); }} />

      {phase === "playing" && (
        <>
          {/* top left: place */}
          <div className="cr-hud-tl pointer-events-none absolute left-2 top-2 z-20 flex flex-col gap-1.5 sm:left-3 sm:top-3">
            <div className="cr-plate">
              <Icon name={hud.scene === "city" ? "home" : hud.scene === "mine" ? "pickaxe" : hud.scene === "dock" ? "rod" : hud.scene === "farm" ? "rake" : "home"} size={18} />
              <div className="min-w-0">
                <div className="cr-plate-title">{TITLES[hud.scene] ?? engineRef.current?.scene?.city ?? "Crystal Hollow"}</div>
                <div className="cr-plate-sub">{hud.zone}<span className="ml-2 opacity-60">{hud.tileX},{hud.tileY}</span></div>
              </div>
            </div>
            {profile && <button className="cr-comm-badge pointer-events-auto" style={{ ["--cc" as string]: COMMUNITIES[profile.starter].colour }} onClick={() => openBoard(profile.starter)}><Icon name={COMMUNITIES[profile.starter].icon} size={13} /><span>{COMMUNITIES[profile.starter].name}</span></button>}
            <div className={"cr-obj pointer-events-auto " + (objOpen ? "" : "closed")}>
              <button className="cr-obj-head" onClick={() => setObjOpen((o) => !o)}><Icon name="scroll" size={14} /> <span>{active.length ? "Tasks" : "Objectives"}</span><span className="ml-auto opacity-70">{objOpen ? "-" : "+"}</span></button>
              {objOpen && (
                <ul>
                  {objectives.slice(0, 2).map((o) => <li key={o}><i />{o}</li>)}
                  {active.map((t) => { const ts = save.tasks[t.id]; return <li key={t.id} className={ts.progress >= t.goal ? "ok" : ""}><i />{t.title} <b>{ts.progress}/{t.goal}</b></li>; })}
                  {!objectives.length && !active.length && <li><i />Take a job from Zara at the Task Board</li>}
                </ul>
              )}
            </div>
          </div>
          {/* top right: gold, bag, menu */}
          <div className="cr-hud-tr absolute right-2 top-2 z-20 flex items-start gap-1.5 sm:right-3 sm:top-3">
            <div className="cr-plate cr-gold"><Icon name="gem" size={20} /><div><div className="cr-plate-sub">{SOFT_CURRENCY}</div><div className="cr-gold-n">{save.gold}</div></div></div>
            <div className="cr-plate cr-rush"><Icon name="rushcoin" size={20} /><div><div className="cr-plate-sub">{PREMIUM_CURRENCY}</div><div className="cr-rush-n">{save.rush ?? 0}</div></div>
              <button className="cr-topup" aria-label={"Top up " + PREMIUM_CURRENCY} onClick={() => setStoreOpen(true)}>+</button></div>
            <button className="cr-sq" aria-label={muted ? "Unmute sound" : "Mute sound"} onClick={() => setMuted((m) => !m)}><Icon name={muted ? "sound_off" : "sound_on"} size={20} /></button>
            <button className="cr-sq" aria-label="Bag" onClick={() => setBagOpen((b) => !b)}><Icon name="bag" size={20} />{bagCount(save.bag) > 0 && <span className="cr-badge">{bagCount(save.bag)}</span>}</button>
            <button className="cr-sq" aria-label="Menu" onClick={() => setMenuOpen((m) => !m)}><Icon name="menu" size={18} /></button>
          </div>
          {/* bottom left: tools */}
          <div className={"cr-hud-bl absolute bottom-2 left-2 z-20 flex items-end gap-1.5 sm:bottom-3 sm:left-3 " + (joy ? "joy" : "")}>
            {(["pickaxe", "rod", "hoe"] as ToolId[]).map((id, i) => {
              const t = save.tools[id]; const pct = t.dur / MAX_DUR[t.tier];
              return (
                <button key={id} onClick={() => upd((s) => ({ ...s, active: id }))} className={"cr-slot " + (save.active === id ? "on" : "")} aria-label={TOOL_NAMES[id][t.tier]}>
                  <span className="cr-slot-k">{i + 1}</span>
                  <Icon name={TOOL_ICON[id]} size={26} />
                  <span className="cr-dur"><i style={{ width: Math.round(pct * 100) + "%", background: pct > 0.5 ? "#72e6f4" : pct > 0.2 ? "#f6c548" : "#e84e42" }} /></span>
                </button>
              );
            })}
            <div className="cr-plate cr-toolinfo hidden sm:flex"><div><div className="cr-plate-title">{TOOL_NAMES[save.active][save.tools[save.active].tier]}</div><div className="cr-plate-sub">{save.tools[save.active].dur} / {MAX_DUR[save.tools[save.active].tier]} durability</div></div></div>
          </div>
          {joy && !dlg && !fishing && !bagOpen && !menuOpen && !storeOpen && board === null && (
            <>
              <Joystick engine={engineRef} />
              <ActionButton ready={!!hud.prompt} label="Use" onPress={() => engineRef.current?.interact()} />
            </>
          )}
          {(coarse || joy) && (
            <div className="absolute left-1/2 top-2 z-20 -translate-x-1/2 sm:top-3">
              <MoveToggle mode={moveMode} onChange={chooseMove} />
            </div>
          )}
          {!coarse && <div className="cr-keys pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 md:block">WASD or click to move · E to interact · I bag · Z zoom</div>}
        </>
      )}

      {/* prompt pill near the player, tappable */}
      {pr && promptLabel && phase === "playing" && !dlg && !fishing && (
        <button className="cr-prompt absolute z-20" style={{ left: Math.round(pr.x), top: Math.round(pr.y) + 4 }} aria-label={promptLabel}
          onPointerDown={(ev) => ev.stopPropagation()} onClick={() => engineRef.current?.interact()}>
          {!coarse && <kbd>E</kbd>}<span>{promptLabel}</span>
        </button>
      )}

      {fishing?.stage === "bite" && <button className="cr-hook absolute left-1/2 top-[22%] z-30 -translate-x-1/2" onPointerDown={(ev) => { ev.stopPropagation(); hook(); }}>Tap to hook!</button>}
      {fishing?.stage === "wait" && <div className="cr-plate pointer-events-none absolute left-1/2 top-[22%] z-20 -translate-x-1/2"><div className="cr-plate-title">Waiting for a bite...</div></div>}
      {fishing?.stage === "reel" && <Fishing fish={fishing.fish} rodTier={save.tools.rod.tier} calm={st?.id === 2} onResult={reelDone} />}

      {dlgData && <Dialogue d={dlgData} onClose={closeDlg} />}

      {storeOpen && phase === "playing" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(10,8,24,0.45)] p-3" onClick={() => setStoreOpen(false)}>
          <div className="cr-panel cr-store" onClick={(e) => e.stopPropagation()}>
            <div className="cr-ob-head"><span className="w-[56px]" /><h2 className="cr-h2">{PREMIUM_CURRENCY}</h2><button className="cr-x static" aria-label="Close" onClick={() => setStoreOpen(false)}>X</button></div>
            <div className="cr-store-sub">Premium coins for {PREMIUM_USES.join(", ").toLowerCase()}. They become the CrystalRush token on chain. You have <b>{save.rush ?? 0}</b>.</div>
            <div className="cr-store-grid">
              {PREMIUM_PACKS.map((pk) => (
                <div key={pk.id} className="cr-pack">
                  {pk.tag && <span className="cr-pack-tag">{pk.tag}</span>}
                  <Icon name="rushcoin" size={40} />
                  <div className="cr-pack-n">{pk.coins.toLocaleString("en-US")}</div>
                  <div className="cr-pack-b">{pk.bonus ? "+" + pk.bonus + " bonus" : PREMIUM_CURRENCY}</div>
                  <button className="cr-cta cr-pack-btn" disabled={!PREMIUM_PAYMENTS_LIVE} title="Top ups open with the wallet launch">{PREMIUM_PAYMENTS_LIVE ? "Top up" : "Opens at wallet launch"}</button>
                </div>
              ))}
            </div>
            <div className="cr-hint mt-2 text-center">Top ups open when the CrystalRush wallet launches. No payment is taken and no coins are added before then.</div>
          </div>
        </div>
      )}

      {bagOpen && phase === "playing" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(10,8,24,0.45)] p-3" onClick={() => setBagOpen(false)}>
          <div className="cr-panel cr-bag" onClick={(e) => e.stopPropagation()}>
            <div className="cr-ob-head"><span className="w-[56px]" /><h2 className="cr-h2">Bag</h2><button className="cr-x static" aria-label="Close" onClick={() => setBagOpen(false)}>X</button></div>
            <div className="cr-bag-grid">
              {(Object.keys(ITEMS) as ItemId[]).filter((k) => (save.bag[k] ?? 0) > 0).map((k) => (
                <div key={k} className="cr-item" title={ITEMS[k].note}>
                  <Icon name={ITEMS[k].icon} size={32} /><span className="cr-item-n">{save.bag[k]}</span>
                  <div className="cr-item-name">{ITEMS[k].name}</div><div className="cr-item-sub">{ITEMS[k].kind === "gem" ? "Exchange 45" : ITEMS[k].sell + " each"}</div>
                </div>
              ))}
              {!bagCount(save.bag) && <div className="cr-hint col-span-full py-6 text-center">Your bag is empty. Fish, mine or farm to fill it.</div>}
            </div>
          </div>
        </div>
      )}

      {menuOpen && phase === "playing" && (
        <div className="absolute inset-0 z-30" onClick={() => setMenuOpen(false)}>
          <div className="cr-panel cr-menu absolute right-2 top-14 sm:right-3" onClick={(e) => e.stopPropagation()}>
            <div className="cr-kicker">Settler</div>
            <div className="cr-plate-title mb-2">{profile?.name} <span className="opacity-60">the {st?.name}</span></div>
            <button className="cr-cta w-full" onClick={() => setMuted((m) => !m)}><Icon name={muted ? "sound_off" : "sound_on"} size={16} className="mr-2" />{muted ? "Sound off" : "Sound on"}</button>
            <div className="cr-kicker mt-2">Movement</div>
            <div className="cr-menu-move">
              <button className={"cr-cta " + (joy ? "on" : "")} onClick={() => chooseMove("joystick")}>Joystick</button>
              <button className={"cr-cta " + (!joy ? "on" : "")} onClick={() => chooseMove("tap")}>Tap</button>
            </div>
            <button className="cr-cta mt-1.5 w-full" onClick={newCharacter}>New character</button>
          </div>
        </div>
      )}


      {board !== null && phase === "playing" && (() => { const c = COMMUNITIES[board]; const member = (profile?.starter ?? 1) === board; return (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[rgba(8,6,20,0.55)] p-2" onClick={() => setBoard(null)}>
          <div className="cr-panel cr-board" style={{ ["--cc" as string]: c.colour }} onClick={(e) => e.stopPropagation()}>
            <div className="cr-ob-head"><span className="cr-comm-ico"><Icon name={c.icon} size={20} /></span><div className="min-w-0 flex-1"><h2 className="cr-h2">{c.name}</h2><div className="cr-hint">{c.trade} community of Crystal Hollow</div></div><button className="cr-x static" aria-label="Close" onClick={() => setBoard(null)}>X</button></div>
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

      {portraitTouch && (
        <div className="cr-rotate absolute inset-0 z-[60] flex flex-col items-center justify-center gap-6 p-8 text-center">
          <div className="cr-rotate-phone" aria-hidden><i /></div>
          <div>
            <div className="cr-h2">Rotate your phone</div>
            <div className="cr-hint mt-2 max-w-[260px]">Crystal Hollow plays in landscape. Turn your phone sideways to continue.</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/city/v3/icons/shard.png" width={36} height={36} alt="" className="pixelated cr-rotate-gem" />
        </div>
      )}
    </div>
  );
}

export type { Look };
