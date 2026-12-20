"use client";
/* CrystalRush v7 HUD pieces: real-art icons, top-left location plate, currencies, right icon stack,
   keyboard-safe chat bar, reward banners, Adventurer Bag, fast-travel map and small panels. */
import { useEffect, useRef, useState, type ReactNode } from "react";

export function V7Icon({ name, size, className = "", alt = "" }: { name: string; size?: number; className?: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={"/city/v7/icons/" + name + ".png"} alt={alt} className={"v7-ic " + className} draggable={false} style={size ? { width: size, height: size } : undefined} />;
}

export interface Banner { id: number; icon: string; text: ReactNode; gold?: boolean }
export function Banners({ items }: { items: Banner[] }) {
  return (
    <div className="v7-banners">
      {items.map((b) => (
        <div key={b.id} className={"v7-pn v7-banner " + (b.gold ? "gold" : "")}><V7Icon name={b.icon} /><span>{b.text}</span></div>
      ))}
    </div>
  );
}

export function Riv() { return <><i className="v7-riv a" /><i className="v7-riv b" /><i className="v7-riv c" /><i className="v7-riv d" /></>; }

/* ------------------------------------------------------------------ top left */
export function TopLeft(p: { portrait: string | null; title: string; zone: string; clock: string; objectives: { text: string; ok?: boolean; count?: string }[]; open: boolean; onToggle: () => void }) {
  return (
    <div className="v7-tl v7">
      <div className="v7-pn v7-loc">
        <div className="v7-av">{p.portrait ? <img src={p.portrait} alt="" /> : <V7Icon name="hud_profile" size={30} />}</div>
        <div className="min-w-0">
          <div className="v7-loc-t">{p.title}</div>
          <div className="v7-loc-s"><V7Icon name="pin" />{p.zone}</div>
          <div className="v7-loc-s"><V7Icon name="clock" />{p.clock}</div>
        </div>
      </div>
      <div className={"v7-pn v7-obj " + (p.open ? "" : "closed")}>
        <button className="v7-obj-h" onClick={p.onToggle}><V7Icon name="hud_tasks" size={14} /><span>OBJECTIVES</span><span>{p.open ? "-" : "+"}</span></button>
        {p.open && <ul>{p.objectives.slice(0, 4).map((o) => <li key={o.text} className={o.ok ? "ok" : ""}><i />{o.text}{o.count && <b>{o.count}</b>}</li>)}</ul>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ top right + stack */
export function TopRight(p: { gold: number; rush: number; onRushInfo: () => void; softName: string; premiumName: string }) {
  return (
    <div className="v7-tr v7">
      <div className="v7-pn v7-cur"><V7Icon name="coin" /><div><small>{p.softName.toUpperCase()}</small><span className="v7-gold">{p.gold.toLocaleString("en-US")}</span></div></div>
      <div className="v7-pn v7-cur"><V7Icon name="wallet" /><div><small>{p.premiumName.toUpperCase()}</small><span>{p.rush}</span></div><button className="v7-plus" aria-label={"About " + p.premiumName} onClick={p.onRushInfo}>?</button></div>
    </div>
  );
}
export type StackId = "skates" | "map" | "bag" | "events" | "profile" | "tasks" | "settings";
export function IconStack(p: { skates: boolean; bagCount: number; active: StackId | null; onPress: (id: StackId) => void; events?: number }) {
  const items: { id: StackId; icon: string; label: string }[] = [
    { id: "skates", icon: "roller_skates", label: p.skates ? "SKATES ON" : "SKATES" },
    { id: "map", icon: "hud_map", label: "MAP" },
    { id: "bag", icon: "hud_backpack", label: "BAG" },
    { id: "events", icon: "hud_events", label: "EVENTS" },
    { id: "profile", icon: "hud_profile", label: "PROFILE" },
    { id: "tasks", icon: "hud_tasks", label: "TASKS" },
    { id: "settings", icon: "hud_settings", label: "SETTINGS" },
  ];
  return (
    <div className="v7-stack v7">
      {items.map((it) => (
        <button key={it.id} className={"v7-pn v7-ib " + it.id + ((it.id === "skates" ? p.skates : p.active === it.id) ? " on" : "")} aria-label={it.label} aria-pressed={it.id === "skates" ? p.skates : undefined} onClick={() => p.onPress(it.id)}>
          <V7Icon name={it.icon} /><span>{it.label}</span>
          {it.id === "bag" && p.bagCount > 0 && <i className="v7-dot">{p.bagCount > 99 ? "99" : p.bagCount}</i>}
          {it.id === "events" && (p.events ?? 0) > 0 && <i className="v7-dot">{p.events}</i>}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ keyboard-safe chat */
export interface ChatMsg { id: number; who: string; text: string }
export function ChatBar({ msgs, onSend, joy, name }: { msgs: ChatMsg[]; onSend: (t: string) => void; joy: boolean; name: string }) {
  const [text, setText] = useState("");
  const [lift, setLift] = useState(0);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // When the phone keyboard opens, the visual viewport shrinks (iOS) or the window shrinks (Android).
    // Lift the bar by the covered height so the text being typed always stays visible.
    const vv = window.visualViewport;
    const calc = () => {
      if (!vv) { setLift(0); return; }
      const covered = window.innerHeight - (vv.height + vv.offsetTop);
      setLift(focused && covered > 40 ? covered : 0);
    };
    calc();
    vv?.addEventListener("resize", calc); vv?.addEventListener("scroll", calc); window.addEventListener("resize", calc);
    const t = focused ? window.setInterval(calc, 250) : 0;
    return () => { vv?.removeEventListener("resize", calc); vv?.removeEventListener("scroll", calc); window.removeEventListener("resize", calc); if (t) window.clearInterval(t); };
  }, [focused]);
  const send = () => { const t = text.trim(); if (!t) return; onSend(t.slice(0, 120)); setText(""); };
  const show = msgs.slice(-4);
  return (
    <div className={"v7-chat v7 " + (joy && !focused ? "joy" : "")} style={{ bottom: (lift ? lift + 8 : undefined) }}>
      {show.length > 0 && <div className="v7-chat-log">{show.map((m) => <div key={m.id}><b>{m.who}</b>{m.text}</div>)}</div>}
      <form className="v7-pn v7-chat-bar" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder={"Say hi, " + name + "..."} enterKeyHint="send" autoComplete="off" spellCheck={false}
          onFocus={() => setFocused(true)} onBlur={() => window.setTimeout(() => setFocused(false), 120)} aria-label="Chat message" />
        <button type="submit" className="v7-send" aria-label="Send"><V7Icon name="send" /></button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ Adventurer Bag */
export type BagTab = "all" | "seeds" | "tools" | "skins";
export interface BagEntry { key: string; name: string; icon?: string; render?: () => ReactNode; qty?: number; cls: string; kind: string; lv?: string; dur?: number; stats: [string, string][]; desc: string; pill?: string;
  actions: { label: string; tone: "g" | "e" | "b" | "r"; onClick: () => void; disabled?: boolean }[] }
export function BagModal({ entries, onClose, capacity }: { entries: BagEntry[]; onClose: () => void; capacity: number }) {
  const [tab, setTab] = useState<BagTab>("all");
  const list = entries.filter((e) => tab === "all" ? e.kind !== "skin" : tab === "seeds" ? e.kind === "seed" : tab === "tools" ? e.kind === "tool" : e.kind === "skin");
  const [sel, setSel] = useState<string | null>(null);
  const cur = list.find((e) => e.key === sel) ?? list[0];
  const used = entries.filter((e) => e.kind !== "skin" && e.kind !== "tool").reduce((n, e) => n + (e.qty ?? 0), 0);
  const slots = Math.max(12, Math.ceil(list.length / 4) * 4);
  return (
    <div className="v7-dim v7" onClick={onClose}>
      <div className="v7-wood v7-bag" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Adventurer Bag">
        <Riv />
        <div className="v7-in">
          <div className="v7-bag-h">
            <div className="v7-emb"><V7Icon name="hud_backpack" /></div>
            <div><h2>ADVENTURER BAG</h2><p>Seeds, tools, crystals, fish and crops you carry</p></div>
            <div className="v7-cap"><span>{used}/{capacity}</span><div className="v7-capbar"><i style={{ width: Math.min(100, (used / capacity) * 100) + "%" }} /></div></div>
            <button className="v7-x" aria-label="Close bag" onClick={onClose}>X</button>
          </div>
          <div className="v7-tabs">
            {(["all", "seeds", "tools", "skins"] as BagTab[]).map((t) => <button key={t} className={"v7-tab " + (tab === t ? "on" : "")} onClick={() => { setTab(t); setSel(null); }}>{t.toUpperCase()}</button>)}
          </div>
          <div className="v7-bag-b">
            <div className="v7-left">
              <div className="v7-grid">
                {Array.from({ length: slots }, (_, i) => {
                  const e = list[i];
                  if (!e) return <div key={"e" + i} className="v7-slot empty" />;
                  return (
                    <button key={e.key} className={"v7-slot " + e.cls + (cur?.key === e.key ? " sel" : "")} onClick={() => setSel(e.key)} aria-label={e.name}>
                      {e.render ? e.render() : <V7Icon name={e.icon ?? "coin"} />}
                      {e.lv && <span className="lv">{e.lv}</span>}
                      {e.qty !== undefined && <span className="q">x{e.qty}</span>}
                      {e.dur !== undefined && <span className="dur"><i style={{ width: Math.round(e.dur * 100) + "%", background: e.dur > 0.5 ? "#4ce08a" : e.dur > 0.2 ? "#f4c84b" : "#e5484d" }} /></span>}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="v7-right">
              {cur ? (
                <>
                  <div className="v7-disp">{cur.render ? cur.render() : <V7Icon name={cur.icon ?? "coin"} />}</div>
                  <div className="v7-iname">{cur.name}</div>
                  {cur.pill && <div className="v7-pill">{cur.pill}</div>}
                  <div className="v7-stats">{cur.stats.map(([k, v]) => <div key={k} className="v7-st"><span>{k}</span><span>{v}</span></div>)}</div>
                  <div className="v7-desc">{cur.desc}</div>
                  <div className="v7-acts">{cur.actions.map((a) => <button key={a.label} className={"v7-btn " + a.tone} disabled={a.disabled} onClick={a.onClick}>{a.label}</button>)}</div>
                </>
              ) : <div className="v7-desc">Nothing here yet. Fish, mine or farm to fill your bag.</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ fast travel map */
export interface Dest { id: string; scene: string; zone?: string; at: [number, number]; name: string; img: string }
export const DESTS: Dest[] = [
  { id: "plaza", scene: "city", zone: "Town Hall Plaza", at: [3200, 585], name: "Town Hall Plaza", img: "/city/keyart_v6.jpg" },
  { id: "park", scene: "city", zone: "Hollow Park", at: [560, 620], name: "Hollow Park Cart Station", img: "/city/v7/scenes/hollow_park_cart_station_v7.webp" },
  { id: "market", scene: "city", zone: "Market Street", at: [1920, 620], name: "Market Street", img: "/city/v7/scenes/supermarket_v7.webp" },
  { id: "lantern", scene: "city", zone: "Lantern Row", at: [4480, 620], name: "Lantern Row (Homes)", img: "/city/v7/scenes/cottage_v7.webp" },
  { id: "promenade", scene: "city", zone: "Willow Promenade", at: [640, 1345], name: "Willow Promenade", img: "/city/v8/scenes/city_promenade_v8r2.webp" },
  { id: "exchange", scene: "city", zone: "Crystal Exchange", at: [1920, 1345], name: "Crystal Exchange", img: "/city/v7/scenes/crystal_exchange_ext_v7.webp" },
  { id: "arena", scene: "city", zone: "Crystal Arena", at: [4480, 1345], name: "Crystal Arena", img: "/city/v7/scenes/crystal_arena_ext_v7.webp" },
  { id: "farm", scene: "farm", at: [80, 345], name: "Sunfield Farm", img: "/city/v8/scenes/farm_expanded_v9.webp" },
  { id: "lake", scene: "dock", at: [1180, 620], name: "Crystal Lake Dock", img: "/city/v7/scenes/fishing_pond_v7.webp" },
  { id: "mine", scene: "minegate", at: [350, 640], name: "Crystal Mine Gate", img: "/city/v7/scenes/miners_guild_mine_gate_v7.webp" },
];
export function MapModal({ here, zone, onGo, onClose, viaCart }: { here: string; zone?: string; onGo: (d: Dest) => void; onClose: () => void; viaCart: boolean }) {
  return (
    <div className="v7-dim v7" onClick={onClose}>
      <div className="v7-wood v7-map" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Fast travel map">
        <Riv />
        <div className="v7-title">{viaCart ? "CART STATION" : "CRYSTAL CITY MAP"}</div>
        <div className="v7-in">
          <button className="v7-x v7-close" aria-label="Close map" onClick={onClose}>X</button>
          <div className="v7-map-sub">{viaCart ? "Otto's cart runs everywhere in the valley. Pick a stop." : "Tap a place to fast travel there."}</div>
          <div className="v7-dests">
            {DESTS.map((d) => {
              const isHere = here === d.scene && (!d.zone || zone === d.zone);
              return (
                <button key={d.id} className={"v7-dest " + (isHere ? "here" : "")} style={{ backgroundImage: "url(" + d.img + ")" }} onClick={() => onGo(d)}>
                  {isHere && <em>HERE</em>}<span>{d.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Panel({ title, icon, onClose, children }: { title: string; icon: string; onClose: () => void; children: ReactNode }) {
  return (
    <>
      <div className="absolute inset-0 z-30" onClick={onClose} />
      <div className="v7-pn gold v7-panel v7" role="dialog" aria-label={title}>
        <h3><span className="flex items-center gap-2"><V7Icon name={icon} size={18} />{title}</span><button className="v7-x" style={{ width: 24, height: 24 }} aria-label="Close" onClick={onClose}>X</button></h3>
        {children}
      </div>
    </>
  );
}
