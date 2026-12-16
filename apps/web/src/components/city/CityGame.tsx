"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CityEngine, type HudState, type Interact } from "./engine";
import LoadingScreen from "./LoadingScreen";

type ToolId = "pickaxe" | "rod" | "rake";
interface Tool { id: ToolId; name: string; key: string; dur: number }
interface Item { id: string; name: string; price: number; note: string; icon: string; tool?: ToolId }
interface Task { id: string; title: string; detail: string; reward: number; goal: number; place: string }

const SUPERMARKET: { tools: Item[]; food: Item[] } = {
  tools: [
    { id: "pickaxe", name: "Iron Pickaxe", price: 45, note: "Breaks copper and quartz veins", icon: "pickaxe", tool: "pickaxe" },
    { id: "rod", name: "Willow Rod", price: 35, note: "Steady line for river trout", icon: "rod", tool: "rod" },
    { id: "rake", name: "Garden Rake", price: 30, note: "Tills two plots per swing", icon: "rake", tool: "rake" },
  ],
  food: [
    { id: "bread", name: "Fresh Bread", price: 4, note: "Restores 20 stamina", icon: "scroll" },
    { id: "apples", name: "Apple Basket", price: 6, note: "Restores 30 stamina", icon: "scroll" },
    { id: "stew", name: "Trail Stew", price: 9, note: "Restores 60 stamina", icon: "scroll" },
    { id: "tea", name: "Crystal Tea", price: 7, note: "Faster mining for 5 minutes", icon: "crystal" },
  ],
};
const TASKS: Task[] = [
  { id: "ore", title: "Copper for the forge", detail: "Bring 10 copper ore to the Tool Shop.", reward: 25, goal: 10, place: "Crystal Mine" },
  { id: "trout", title: "Fresh catch", detail: "Catch 3 river trout for the fish stall.", reward: 18, goal: 3, place: "Fishing Dock" },
  { id: "wheat", title: "Sunwheat harvest", detail: "Harvest 12 sunwheat for the bakery shelf.", reward: 15, goal: 12, place: "Sunfield Farm" },
  { id: "geode", title: "Heartstone shard", detail: "Crack a geode and return a crystal shard to the Town Hall.", reward: 40, goal: 1, place: "Crystal Mine" },
];
const EXITS: Record<string, { title: string; body: string; tool: string }> = {
  exit_mine: { title: "Crystal Mine", body: "The north trail climbs to the mine mouth. Copper, quartz and rare geodes wait in the lower tunnels.", tool: "Pickaxe" },
  exit_dock: { title: "Fishing Dock", body: "West along Dockside Road to the river pier. Trout bite at sunrise and carp after dusk.", tool: "Rod" },
  exit_farm: { title: "Sunfield Farm", body: "East past the stone gate to the open fields. Plots, orchards and the sunwheat terraces.", tool: "Rake" },
};

function Icon({ name, size = 24 }: { name: string; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={"/city/icons/" + name + ".png"} width={size} height={size} alt="" className="pixelated" draggable={false} />;
}

export default function CityGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<CityEngine | null>(null);
  const [hud, setHud] = useState<HudState>({ zone: "Town Hall Plaza", tileX: 32, tileY: 21, prompt: null, online: 9 });
  const [ready, setReady] = useState(false);
  const [gold, setGold] = useState(120);
  const [tools, setTools] = useState<Tool[]>([
    { id: "pickaxe", name: "Pickaxe", key: "1", dur: 62 },
    { id: "rod", name: "Rod", key: "2", dur: 80 },
    { id: "rake", name: "Rake", key: "3", dur: 45 },
  ]);
  const [active, setActive] = useState<ToolId>("pickaxe");
  const [bag, setBag] = useState<Record<string, number>>({});
  const [obj, setObj] = useState({ hall: false, board: false, buy: false, mine: false });
  const [tracked, setTracked] = useState<string[]>([]);
  const [modal, setModal] = useState<Interact | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [shopTab, setShopTab] = useState<"tools" | "food">("tools");
  const [cityName, setCityName] = useState("Crystal Hollow");
  const [hideHud, setHideHud] = useState(false);
  const [progress, setProgress] = useState(0.04);
  const [started, setStarted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [small, setSmall] = useState(false);
  const [showObj, setShowObj] = useState(false);
  const [pr, setPr] = useState<{ x: number; y: number; w: number; h: number; below: boolean } | null>(null);

  const play = useCallback(() => {
    setLeaving(true);
    window.setTimeout(() => setStarted(true), 650);
  }, []);

  const say = useCallback((m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? null : t)), 2200); }, []);

  const open = useCallback((i: Interact) => {
    setModal(i);
    if (i.kind === "townhall") setObj((o) => ({ ...o, hall: true }));
    if (i.kind === "board") setObj((o) => ({ ...o, board: true }));
    if (i.id === "exit_mine") setObj((o) => ({ ...o, mine: true }));
  }, []);

  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return;
    const q = new URLSearchParams(window.location.search);
    const at = q.get("at")?.split(",").map(Number);
    const face = q.get("face") as "down" | "up" | "left" | "right" | null;
    if (q.get("hud") === "0") setHideHud(true);
    const smallScreen = window.innerWidth < 700 || window.innerHeight < 520;
    setSmall(smallScreen);
    const eng = new CityEngine(cv, {
      onProgress: (d, t) => setProgress(0.08 + 0.92 * (d / Math.max(1, t))),
      onHud: (h) => { setHud(h); if (h.zone === "Mine Trail") setObj((o) => (o.mine ? o : { ...o, mine: true })); },
      onInteract: open,
      at: at && at.length === 2 && at.every((n) => Number.isFinite(n)) ? [at[0], at[1]] : null,
      zoom: Number(q.get("zoom")) || (smallScreen ? 1 : 2), face,
    });
    engineRef.current = eng;
    const fit = () => eng.resize(window.innerWidth, window.innerHeight, Math.min(3, window.devicePixelRatio || 1));
    fit(); window.addEventListener("resize", fit);
    let alive = true;
    const t0 = performance.now();
    eng.load().then(() => {
      if (!alive) return;
      setCityName(eng.map.city); eng.start();
      // keep the loading screen on screen long enough to read, even when assets come from cache
      const wait = Math.max(0, 1400 - (performance.now() - t0));
      window.setTimeout(() => { if (!alive) return; setProgress(1); setReady(true); if (q.get("autostart") === "1") { setStarted(true); setLeaving(true); } }, wait);
      new Image().src = "/city/keyart_v6.jpg";
    });
    (window as unknown as { __city: CityEngine }).__city = eng;
    return () => { alive = false; eng.stop(); window.removeEventListener("resize", fit); };
  }, [open]);

  useEffect(() => { const e = engineRef.current; if (e) { e.paused = !!modal || !started; if (modal || !started) e.keys.clear(); } }, [modal, started, ready]);

  // prompt pill position (drawn in React so it can be tapped on touch screens)
  useEffect(() => {
    let raf = 0, last = "";
    const tick = () => {
      const e = engineRef.current;
      const r = e && started ? e.promptRect() : null;
      const k = r ? [r.x, r.y, r.w, e?.prompt?.id].join(",") : "";
      if (k !== last) { last = k; setPr(r && e?.prompt ? { ...r } : null); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [started]);

  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      const e = engineRef.current; if (!e) return;
      if (ev.code === "Escape") { setModal(null); return; }
      if (modal) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(ev.code)) ev.preventDefault();
      if (ev.code === "KeyE" || ev.code === "Enter") { e.interact(); return; }
      if (ev.code === "KeyT") { open({ id: "taskboard", kind: "board", prompt: "", x: 0, y: 0, w: 0, h: 0 }); return; }
      if (ev.code === "KeyZ") { e.zoom = e.zoom === 2 ? 1 : 2; return; }
      if (ev.code === "Digit1") setActive("pickaxe");
      if (ev.code === "Digit2") setActive("rod");
      if (ev.code === "Digit3") setActive("rake");
      e.key(ev.code, true);
    };
    const up = (ev: KeyboardEvent) => engineRef.current?.key(ev.code, false);
    const blur = () => engineRef.current?.keys.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, [modal, open]);

  const buy = (it: Item) => {
    if (gold < it.price) { say("Not enough Gold Bars"); return; }
    setGold((g) => g - it.price);
    if (it.tool) setTools((ts) => ts.map((t) => (t.id === it.tool ? { ...t, dur: 100 } : t)));
    setBag((b) => ({ ...b, [it.id]: (b[it.id] ?? 0) + 1 }));
    setObj((o) => ({ ...o, buy: true }));
    say(it.name + " added to your pack");
  };
  const repair = (t: Tool) => {
    const cost = Math.ceil((100 - t.dur) / 5);
    if (!cost) { say(t.name + " is already in top shape"); return; }
    if (gold < cost) { say("Not enough Gold Bars"); return; }
    setGold((g) => g - cost); setTools((ts) => ts.map((x) => (x.id === t.id ? { ...x, dur: 100 } : x)));
    say(t.name + " restored to full durability");
  };

  const objectives = [
    { done: obj.hall, label: "Visit the Town Hall" },
    { done: obj.board, label: "Read the Task Board" },
    { done: obj.buy, label: "Buy a tool or supplies" },
    { done: obj.mine, label: "Find the trail to the Mine" },
  ];
  const panel = "rounded-xl border border-teal-200/20 bg-[#0b2326]/60 backdrop-blur-md shadow-[0_8px_28px_rgba(0,0,0,0.35)]";

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-[#1d3626] text-[#eafff8]">
      <canvas
        ref={canvasRef}
        className="pixelated absolute inset-0 h-full w-full cursor-pointer"
        onPointerDown={(ev) => { if (ev.button === 0 && !modal && started) engineRef.current?.click(ev.clientX, ev.clientY); }}
        style={{ touchAction: "none" }}
        onContextMenu={(ev) => ev.preventDefault()}
      />
      {!started && <LoadingScreen progress={progress} ready={ready} leaving={leaving} onPlay={play} />}

      {started && pr && hud.prompt && !modal && (
        <button
          onPointerDown={(ev) => { ev.stopPropagation(); engineRef.current?.interact(); }}
          className="absolute z-20 flex items-center gap-2 rounded-[10px] border-[1.5px] border-amber-200/85 bg-[#081e22]/80 pl-[7px] pr-3 text-[14px] font-semibold text-[#f2fff9] shadow-lg"
          style={{ left: pr.x, top: pr.y, width: pr.w, height: pr.h, touchAction: "manipulation" }}
          aria-label={hud.prompt.prompt}
        >
          <span className="grid h-[18px] w-5 place-items-center rounded-[5px] bg-[#f4c860] text-[12px] font-extrabold text-[#1a2a22]">{small ? "▸" : "E"}</span>
          <span className="whitespace-nowrap">{hud.prompt.prompt}</span>
        </button>
      )}

      {started && !hideHud && (
        <>
          {/* location */}
          <div className={panel + " absolute left-2 top-2 w-[176px] px-2.5 py-1.5 sm:left-4 sm:top-4 sm:w-[272px] sm:px-4 sm:py-3"}>
            <div className="flex items-center gap-2">
              <Icon name="crystal" size={small ? 16 : 22} />
              <div className="text-[14px] sm:text-[17px] font-bold leading-tight tracking-wide text-[#fff3cf]">{cityName}</div>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-teal-100/85 sm:mt-1 sm:text-[13px]">
              <span>{hud.zone}</span>
              <span className="whitespace-nowrap font-mono tabular-nums text-teal-100/70">{hud.tileX},{hud.tileY}</span>
            </div>
          </div>

          {/* objectives */}
          {small && (
            <button onClick={() => setShowObj((v) => !v)} className={panel + " absolute left-2 top-[58px] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200/90"}>
              Objectives {objectives.filter((o) => o.done).length}/{objectives.length} {showObj ? "▴" : "▾"}
            </button>
          )}
          <div className={panel + " absolute left-2 top-[88px] w-[220px] px-3 py-2.5 sm:left-4 sm:top-[98px] sm:w-[272px] sm:px-4 sm:py-3 " + (small && !showObj ? "hidden" : "")}>
            <div className="mb-2 hidden text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200/90 sm:block">Objectives</div>
            <ul className="space-y-1.5">
              {objectives.map((o) => (
                <li key={o.label} className="flex items-center gap-2 text-[13.5px]">
                  <span className={"grid h-4 w-4 place-items-center rounded-[5px] border text-[10px] " + (o.done ? "border-emerald-300 bg-emerald-400/90 text-[#0b2326]" : "border-teal-100/40")}>{o.done ? "✓" : ""}</span>
                  <span className={o.done ? "text-teal-100/50 line-through" : ""}>{o.label}</span>
                </li>
              ))}
              {tracked.map((id) => (
                <li key={id} className="flex items-center gap-2 text-[13.5px] text-amber-100">
                  <span className="grid h-4 w-4 place-items-center rounded-[5px] border border-amber-200/60 text-[9px]">◆</span>
                  {TASKS.find((t) => t.id === id)?.title ?? EXITS[id]?.title}
                </li>
              ))}
            </ul>
          </div>

          {/* gold + online */}
          <div className="absolute right-2 top-2 flex items-center gap-1.5 sm:right-4 sm:top-4 sm:gap-2">
            <div className={panel + " hidden items-center gap-2 px-3 py-2 text-[13px] text-teal-100/85 sm:flex"}>
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" /> {hud.online} in town
            </div>
            <div className={panel + " flex items-center gap-1.5 px-2 py-1.5 sm:gap-2.5 sm:px-3.5 sm:py-2"}>
              <Icon name="goldbar" size={small ? 20 : 26} />
              <div className="leading-none">
                <div className="hidden text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200/80 sm:block">Gold Bars</div>
                <div className="text-[15px] font-extrabold tabular-nums text-[#ffe08a] sm:mt-0.5 sm:text-[19px]">{gold.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {/* tools */}
          <div className="absolute bottom-2 left-2 flex gap-1.5 sm:bottom-4 sm:left-4 sm:gap-2">
            {tools.map((t) => (
              <button key={t.id} onClick={() => setActive(t.id)}
                className={panel + " relative h-[50px] w-[50px] transition sm:h-[68px] sm:w-[68px] " + (active === t.id ? "border-amber-300/90 ring-2 ring-amber-300/40" : "hover:border-teal-100/50")}>
                <span className="absolute left-1.5 top-1 text-[10px] font-bold text-teal-100/60">{t.key}</span>
                <span className="grid h-full place-items-center pb-2"><Icon name={t.id} size={small ? 26 : 36} /></span>
                <span className="absolute inset-x-2 bottom-2 h-1.5 overflow-hidden rounded-full bg-black/40">
                  <span className={"block h-full rounded-full " + (t.dur > 50 ? "bg-emerald-400" : t.dur > 25 ? "bg-amber-400" : "bg-rose-400")} style={{ width: t.dur + "%" }} />
                </span>
              </button>
            ))}
            <div className={panel + " hidden flex-col justify-center px-3 text-[12px] sm:flex"}>
              <div className="font-semibold text-[#fff3cf]">{tools.find((t) => t.id === active)?.name}</div>
              <div className="text-teal-100/70">{tools.find((t) => t.id === active)?.dur}% durability</div>
            </div>
          </div>

          {/* task board button */}
          <button onClick={() => open({ id: "taskboard", kind: "board", prompt: "", x: 0, y: 0, w: 0, h: 0 })}
            className={panel + " absolute bottom-2 right-2 flex items-center gap-1.5 px-2.5 py-2 text-[12px] font-semibold text-[#fff3cf] hover:border-amber-300/70 sm:bottom-4 sm:right-4 sm:gap-2.5 sm:px-4 sm:py-3 sm:text-[14px]"}>
            <Icon name="scroll" size={small ? 18 : 24} /> <span className="sm:hidden">Tasks</span><span className="hidden sm:inline">Open Task Board</span> <span className="ml-1 hidden rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] text-teal-100/80 sm:inline">T</span>
          </button>

          <div className="pointer-events-none absolute bottom-5 left-1/2 hidden -translate-x-1/2 rounded-full bg-[#0b2326]/45 px-4 py-1.5 text-[12px] text-teal-50/75 backdrop-blur-sm sm:block">
            WASD, arrows or click to move · E to interact · Z to zoom
          </div>
        </>
      )}

      {toast && (
        <div className="absolute left-1/2 top-6 -translate-x-1/2 rounded-full border border-amber-200/40 bg-[#0b2326]/85 px-4 py-2 text-[13.5px] font-medium text-amber-50 backdrop-blur">{toast}</div>
      )}

      {modal && (
        <div className="absolute inset-0 grid place-items-center bg-[#04110f]/45 backdrop-blur-[2px]" onMouseDown={() => setModal(null)}>
          <div className="w-[480px] max-w-[92vw] rounded-2xl border border-amber-200/30 bg-[#0b2326]/90 p-5 shadow-2xl backdrop-blur-md" onMouseDown={(e) => e.stopPropagation()}>
            <Modal modal={modal} gold={gold} tab={shopTab} setTab={setShopTab} buy={buy} tools={tools} repair={repair} bag={bag}
              tracked={tracked} track={(id) => { setTracked((t) => (t.includes(id) ? t : [...t, id])); say("Added to your objectives"); }} close={() => setModal(null)} />
          </div>
        </div>
      )}
    </div>
  );
}

function Header({ icon, title, sub }: { icon: string; title: string; sub: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="grid h-11 w-11 place-items-center rounded-xl border border-teal-100/20 bg-black/20"><Icon name={icon} size={30} /></div>
      <div>
        <div className="text-[18px] font-bold text-[#fff3cf]">{title}</div>
        <div className="text-[13px] text-teal-100/70">{sub}</div>
      </div>
    </div>
  );
}

function Modal(p: {
  modal: Interact; gold: number; tab: "tools" | "food"; setTab: (t: "tools" | "food") => void; buy: (i: Item) => void;
  tools: Tool[]; repair: (t: Tool) => void; bag: Record<string, number>; tracked: string[]; track: (id: string) => void; close: () => void;
}) {
  const { modal: m } = p;
  const row = "flex items-center gap-3 rounded-xl border border-teal-100/10 bg-black/15 px-3 py-2.5";
  const btn = "rounded-lg bg-amber-300 px-3 py-1.5 text-[13px] font-bold text-[#1a2a22] hover:bg-amber-200 disabled:opacity-40";
  const closeBtn = <button onClick={p.close} className="mt-4 w-full rounded-xl border border-teal-100/20 py-2 text-[14px] text-teal-50/90 hover:bg-white/5">Close</button>;

  if (m.kind === "shop" && m.id === "supermarket") {
    const items = SUPERMARKET[p.tab];
    return (<>
      <Header icon="goldbar" title="Hollow Supermarket" sub="Tools and food for every trail" />
      <div className="mb-3 flex gap-2">
        {(["tools", "food"] as const).map((t) => (
          <button key={t} onClick={() => p.setTab(t)} className={"rounded-lg px-3 py-1.5 text-[13px] font-semibold capitalize " + (p.tab === t ? "bg-teal-300 text-[#0b2326]" : "bg-white/5 text-teal-50/80")}>{t}</button>
        ))}
      </div>
      <div className="space-y-2">{items.map((it) => (
        <div key={it.id} className={row}>
          <Icon name={it.icon} size={28} />
          <div className="flex-1"><div className="text-[14px] font-semibold">{it.name}{p.bag[it.id] ? <span className="ml-2 text-[12px] text-teal-100/60">owned {p.bag[it.id]}</span> : null}</div><div className="text-[12.5px] text-teal-100/65">{it.note}</div></div>
          <button className={btn} disabled={p.gold < it.price} onClick={() => p.buy(it)}>{it.price} GB</button>
        </div>))}</div>
      {closeBtn}
    </>);
  }
  if (m.kind === "shop") {
    const fruit = m.id === "stall_fruit";
    const items: Item[] = fruit
      ? [{ id: "apples", name: "Apple Basket", price: 6, note: "Picked at Sunfield this morning", icon: "scroll" }, { id: "bread", name: "Fresh Bread", price: 4, note: "Still warm", icon: "scroll" }]
      : [{ id: "bait", name: "River Bait", price: 3, note: "Ten worms in damp moss", icon: "rod" }, { id: "trout", name: "Smoked Trout", price: 8, note: "Restores 40 stamina", icon: "rod" }];
    return (<>
      <Header icon={fruit ? "scroll" : "rod"} title={fruit ? "Orchard Stall" : "Dockside Fish Stall"} sub="Plaza market" />
      <div className="space-y-2">{items.map((it) => (
        <div key={it.id} className={row}><Icon name={it.icon} size={28} /><div className="flex-1"><div className="text-[14px] font-semibold">{it.name}</div><div className="text-[12.5px] text-teal-100/65">{it.note}</div></div>
          <button className={btn} disabled={p.gold < it.price} onClick={() => p.buy(it)}>{it.price} GB</button></div>))}</div>
      {closeBtn}
    </>);
  }
  if (m.kind === "smithy") return (<>
    <Header icon="pickaxe" title="Emberline Tool Shop" sub="Repairs, sharpening and fittings" />
    <div className="space-y-2">{p.tools.map((t) => {
      const cost = Math.ceil((100 - t.dur) / 5);
      return (<div key={t.id} className={row}><Icon name={t.id} size={28} />
        <div className="flex-1"><div className="text-[14px] font-semibold">{t.name}</div>
          <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-emerald-400" style={{ width: t.dur + "%" }} /></div></div>
        <button className={btn} disabled={!cost || p.gold < cost} onClick={() => p.repair(t)}>{cost ? "Repair " + cost + " GB" : "Full"}</button></div>);
    })}</div>
    {closeBtn}
  </>);
  if (m.kind === "board") return (<>
    <Header icon="scroll" title="Town Task Board" sub="Posted by the residents of Crystal Hollow" />
    <div className="space-y-2">{TASKS.map((t) => (
      <div key={t.id} className={row}>
        <div className="flex-1"><div className="text-[14px] font-semibold">{t.title}</div><div className="text-[12.5px] text-teal-100/65">{t.detail}</div>
          <div className="mt-1 text-[11.5px] text-teal-100/50">{t.place} · 0 / {t.goal}</div></div>
        <div className="text-right"><div className="mb-1 flex items-center justify-end gap-1 text-[13px] font-bold text-[#ffe08a]"><Icon name="goldbar" size={16} />{t.reward}</div>
          <button className={btn} disabled={p.tracked.includes(t.id)} onClick={() => p.track(t.id)}>{p.tracked.includes(t.id) ? "Accepted" : "Accept"}</button></div>
      </div>))}</div>
    {closeBtn}
  </>);
  if (m.kind === "townhall") return (<>
    <Header icon="crystal" title="Crystal Hollow Town Hall" sub="Heart of the shared city" />
    <p className="text-[14px] leading-relaxed text-teal-50/85">Mayor Edda Thornquill looks up from the ledger. &ldquo;Welcome, traveller. Every miner, angler and farmer in the valley trades through this plaza. Sign the resident roll, take work from the board outside, and bring your Gold Bars back to build the Hollow.&rdquo;</p>
    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
      {[["Residents", "1,284"], ["Open tasks", String(TASKS.length)], ["Season", "1"]].map(([a, b]) => (
        <div key={a} className="rounded-xl border border-teal-100/10 bg-black/15 py-2"><div className="text-[18px] font-bold text-[#fff3cf]">{b}</div><div className="text-[11.5px] text-teal-100/60">{a}</div></div>))}
    </div>
    {closeBtn}
  </>);
  if (m.kind === "exit") {
    const e = EXITS[m.id];
    return (<>
      <Header icon={m.id === "exit_mine" ? "pickaxe" : m.id === "exit_dock" ? "rod" : "rake"} title={e.title} sub={"Recommended tool: " + e.tool} />
      <p className="text-[14px] leading-relaxed text-teal-50/85">{e.body}</p>
      <button className={btn + " mt-4 w-full py-2.5 text-[14px]"} disabled={p.tracked.includes(m.id)} onClick={() => p.track(m.id)}>{p.tracked.includes(m.id) ? "Route tracked" : "Track route"}</button>
      {closeBtn}
    </>);
  }
  if (m.kind === "monument") return (<>
    <Header icon="crystal" title="The Heartstone" sub="Founding crystal of the Hollow" />
    <p className="text-[14px] leading-relaxed text-teal-50/85">The first settlers raised the town around this shard after it surfaced in the river at dawn. It still hums when the mine bell rings, and every geode cracked in the valley glows the same teal.</p>
    {closeBtn}
  </>);
  return (<>
    <Header icon="scroll" title={m.title ?? "House"} sub="Hearth Lane" />
    <p className="text-[14px] leading-relaxed text-teal-50/85">You knock twice. No answer, but a note is tucked into the door frame: &ldquo;Out at the dock until sundown. Leave parcels by the window box.&rdquo;</p>
    {closeBtn}
  </>);
}
