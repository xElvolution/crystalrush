"use client";
/* Crystal Mining mini-game: a cursor sweeps a track with coloured sweet spots. Hit while it sits in a zone
   to crack that crystal loose. Three misses and the vein shrugs you off. */
import { useCallback, useEffect, useRef, useState } from "react";
import { V7Icon, Riv } from "./ui";

export type Gem = "blue" | "violet" | "amber";
interface Zone { gem: Gem; from: number; w: number }
const GEM_NAME: Record<Gem, string> = { blue: "Blue", violet: "Violet", amber: "Amber" };
const XP: Record<Gem, number> = { blue: 12, violet: 18, amber: 30 };

function makeZones(main: Gem, round: number): Zone[] {
  const shrink = Math.max(0.65, 1 - round * 0.06);
  const pick = (w: number, avoid: Zone[]) => {
    for (let k = 0; k < 40; k++) {
      const from = 0.04 + Math.random() * (0.92 - w);
      if (avoid.every((z) => from + w < z.from - 0.03 || from > z.from + z.w + 0.03)) return from;
    }
    return 0.04;
  };
  const zs: Zone[] = [];
  const a = { gem: main, from: 0, w: 0.16 * shrink }; a.from = pick(a.w, zs); zs.push(a);
  const other: Gem = main === "blue" ? "violet" : "blue";
  const b = { gem: other, from: 0, w: 0.1 * shrink }; b.from = pick(b.w, zs); zs.push(b);
  const c = { gem: "amber" as Gem, from: 0, w: 0.055 * shrink }; c.from = pick(c.w, zs); zs.push(c);
  return zs;
}

export default function MiningGame({ ore, tier, onSwing, onGem, onEnd }: {
  ore: Gem; tier: number; onSwing: () => void; onGem: (g: Gem, xp: number) => void; onEnd: (cleared: boolean, gems: number) => void;
}) {
  const total = 4 + tier;
  const [hearts, setHearts] = useState(3);
  const [left, setLeft] = useState(total);
  const [zones, setZones] = useState<Zone[]>(() => makeZones(ore, 0));
  const [msg, setMsg] = useState<{ t: string; bad?: boolean; k: number } | null>(null);
  const [wob, setWob] = useState<Gem | null>(null);
  const [done, setDone] = useState(false);
  const cur = useRef<HTMLDivElement>(null);
  const pos = useRef(0.02); const dir = useRef(1); const round = useRef(0); const gems = useRef(0);
  const zonesRef = useRef(zones); zonesRef.current = zones;
  const doneRef = useRef(false); doneRef.current = done;
  const leftRef = useRef(total); const heartsRef = useRef(3);

  useEffect(() => {
    let raf = 0, last = 0;
    const tick = (ts: number) => {
      const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts;
      if (!doneRef.current) {
        const sp = 0.62 + round.current * 0.07;
        pos.current += dir.current * sp * dt;
        if (pos.current > 1) { pos.current = 1; dir.current = -1; } else if (pos.current < 0) { pos.current = 0; dir.current = 1; }
        if (cur.current) cur.current.style.left = (pos.current * 100).toFixed(2) + "%";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const finish = useCallback((cleared: boolean) => {
    doneRef.current = true; setDone(true);
    setMsg({ t: cleared ? "VEIN CLEARED!" : "THE VEIN HELD!", bad: !cleared, k: Date.now() });
    window.setTimeout(() => onEnd(cleared, gems.current), 1300);
  }, [onEnd]);

  const hit = useCallback(() => {
    if (doneRef.current) return;
    onSwing();
    const p = pos.current;
    const z = zonesRef.current.find((q) => p >= q.from && p <= q.from + q.w);
    if (z) {
      gems.current++; round.current++;
      onGem(z.gem, XP[z.gem]);
      setWob(z.gem); window.setTimeout(() => setWob(null), 260);
      setMsg({ t: z.gem === "amber" ? "PERFECT! +1 AMBER" : "NICE! +1 " + GEM_NAME[z.gem].toUpperCase(), k: Date.now() });
      const m = leftRef.current - 1; leftRef.current = m; setLeft(m);
      if (m <= 0) finish(true); else setZones(makeZones(ore, round.current));
    } else {
      setMsg({ t: "MISS!", bad: true, k: Date.now() });
      const m = heartsRef.current - 1; heartsRef.current = m; setHearts(m);
      if (m <= 0) finish(false);
    }
  }, [onSwing, onGem, finish, ore]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") { e.preventDefault(); if (!e.repeat) hit(); } if (e.code === "Escape" && !doneRef.current) finish(false); };
    window.addEventListener("keydown", kd); return () => window.removeEventListener("keydown", kd);
  }, [hit, finish]);

  const nodes: Gem[] = ore === "blue" ? ["violet", "blue", "amber"] : ore === "violet" ? ["blue", "violet", "amber"] : ["blue", "amber", "violet"];
  return (
    <div className="v7-mine v7" onPointerDown={(e) => e.stopPropagation()}>
      {msg && <div key={msg.k} className={"v7-msg " + (msg.bad ? "bad" : "")}>{msg.t}</div>}
      <div className="v7-wood v7-mine-frame">
        <Riv />
        <div className="v7-title">CRYSTAL VEIN · {GEM_NAME[ore].toUpperCase()}</div>
        <div className="v7-in">
          <div className="v7-vein">
            {nodes.map((g, i) => (
              <div key={g + i} className={"v7-node " + (i === 1 ? "main " : "") + (wob === g ? "hit " : "") + (left <= 0 ? "gone" : "")}>
                <V7Icon name={"crystal_" + g} className={"v7-g-" + g} />
                <span className="v7-ntag" style={{ color: g === "blue" ? "#8fd0ff" : g === "violet" ? "#c9a6ff" : "#ffd590" }}>{GEM_NAME[g].toUpperCase()}</span>
              </div>
            ))}
          </div>
          <div className="v7-side">
            <div className="v7-box v7-hearts"><span>STRIKES</span>{[0, 1, 2].map((i) => <V7Icon key={i} name={i < hearts ? "heart" : "heart_off"} />)}</div>
            <div className="v7-box">
              <div className="v7-lg"><V7Icon name="pickaxe" /><span>SWINGS LEFT <b className="v7-gold">{left}/{total}</b></span></div>
              <div className="v7-lg"><i className="v7-sw" style={{ background: "#2f7fd0" }} />BLUE · +12 XP</div>
              <div className="v7-lg"><i className="v7-sw" style={{ background: "#7c4fd0" }} />VIOLET · +18 XP</div>
              <div className="v7-lg"><i className="v7-sw" style={{ background: "#e89a2c" }} />AMBER · +30 XP</div>
            </div>
          </div>
          <div className="v7-track-row">
            <div className="v7-track">
              {zones.map((z) => <i key={z.gem} className={"v7-zone " + z.gem} style={{ left: z.from * 100 + "%", width: z.w * 100 + "%" }} />)}
              <div ref={cur} className="v7-cursor" style={{ left: "2%" }} />
            </div>
            <button className="v7-hit" onPointerDown={(e) => { e.preventDefault(); hit(); }} disabled={done} aria-label="Hit"><V7Icon name="pickaxe" />HIT!</button>
          </div>
        </div>
      </div>
    </div>
  );
}
