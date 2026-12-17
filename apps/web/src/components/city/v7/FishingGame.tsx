"use client";
/* Crystal Lake fishing: 1 equip rod + bait on the radial wheel, 2 cast, 3 bite and reel it in on the
   bamboo bar (hold to raise the green catch zone, let go to drop it), 4 catch. */
import { useCallback, useEffect, useRef, useState } from "react";
import { V7Icon, Riv } from "./ui";

type Stage = "equip" | "cast" | "wait" | "bite" | "reel" | "done";
const STEPS = ["1 EQUIP ROD + BAIT", "2 CAST LINE", "3 BITE! REEL IT IN", "4 CATCH"];

export default function FishingGame({ bait, rodTier, onCast, onBite, onReelTick, onResult, onClose }: {
  bait: number; rodTier: number; onCast: (withBait: boolean) => void; onBite: () => void; onReelTick: () => void;
  onResult: (caught: boolean, usedBait: boolean) => void; onClose: () => void;
}) {
  const [stage, setStage] = useState<Stage>("equip");
  const [rod, setRod] = useState(false);
  const [useBait, setUseBait] = useState(false);
  const [hold, setHold] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const stageRef = useRef(stage); stageRef.current = stage;
  const holdRef = useRef(false);
  const timers = useRef<number[]>([]);
  const zoneEl = useRef<HTMLDivElement>(null), markEl = useRef<HTMLImageElement>(null), fishEl = useRef<HTMLImageElement>(null), fillEl = useRef<HTMLDivElement>(null), pctEl = useRef<HTMLSpanElement>(null), lineEl = useRef<HTMLDivElement>(null);
  const sim = useRef({ zone: 0.6, zv: 0, fish: 0.5, target: 0.5, retarget: 0, prog: 0.3, tick: 0 });
  const zoneH = 0.24 + rodTier * 0.03;

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const cast = useCallback(() => {
    if (!rod) { setHint("Equip the Bamboo Rod first"); return; }
    setStage("wait"); setHint(null); onCast(useBait);
    const wait = (useBait ? 1300 : 2300) + Math.random() * 1400;
    later(() => {
      if (stageRef.current !== "wait") return;
      setStage("bite"); onBite();
      later(() => { if (stageRef.current === "bite") { setStage("cast"); setHint("It slipped away. Cast again!"); } }, 1900);
    }, wait);
  }, [rod, useBait, onCast, onBite]);

  const startReel = useCallback(() => {
    if (stageRef.current !== "bite") return;
    sim.current = { zone: 0.55, zv: 0, fish: 0.45, target: 0.4, retarget: 0, prog: 0.3, tick: 0 };
    setStage("reel");
  }, []);

  const finish = useCallback((caught: boolean) => {
    stageRef.current = "done"; setStage("done");
    later(() => onResult(caught, useBait), caught ? 1500 : 900);
  }, [onResult, useBait]);

  // reel physics
  useEffect(() => {
    if (stage !== "reel") return;
    let raf = 0, last = 0;
    const tick = (ts: number) => {
      const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts;
      const s = sim.current;
      s.zv += (holdRef.current ? -2.3 : 1.9) * dt; s.zv *= 0.92; s.zone += s.zv * dt * 1.6;
      if (s.zone < 0) { s.zone = 0; s.zv = 0; } if (s.zone > 1 - zoneH) { s.zone = 1 - zoneH; s.zv = 0; }
      s.retarget -= dt;
      if (s.retarget <= 0) { s.target = 0.05 + Math.random() * 0.9; s.retarget = 0.5 + Math.random() * (useBait ? 1.3 : 0.9); }
      const fsp = useBait ? 0.45 : 0.6;
      s.fish += Math.sign(s.target - s.fish) * Math.min(Math.abs(s.target - s.fish), fsp * dt);
      const inZone = s.fish >= s.zone && s.fish <= s.zone + zoneH;
      s.prog += (inZone ? 0.3 : -0.17) * dt; s.prog = Math.max(0, Math.min(1, s.prog));
      s.tick += dt; if (inZone && s.tick > 0.12) { s.tick = 0; onReelTick(); }
      if (zoneEl.current) { zoneEl.current.style.top = (s.zone * 100).toFixed(2) + "%"; zoneEl.current.style.height = (zoneH * 100).toFixed(1) + "%"; zoneEl.current.classList.toggle("in", inZone); }
      if (markEl.current) markEl.current.style.top = (s.fish * 100).toFixed(2) + "%";
      if (fishEl.current) { fishEl.current.style.top = (18 + s.fish * 66).toFixed(2) + "%"; fishEl.current.style.transform = "scaleX(" + (s.target > s.fish ? 1 : -1) + ") rotate(" + ((s.target - s.fish) * 30).toFixed(1) + "deg)"; }
      if (lineEl.current) lineEl.current.style.height = (7 + s.fish * 66).toFixed(2) + "%";
      if (fillEl.current) fillEl.current.style.height = "calc(" + (s.prog * 100).toFixed(1) + "% - 4px)";
      if (pctEl.current) pctEl.current.textContent = Math.round(s.prog * 100) + "%";
      if (s.prog >= 1) { finish(true); return; }
      if (s.prog <= 0) { finish(false); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, zoneH, useBait, finish, onReelTick]);

  const press = useCallback((down: boolean) => {
    if (stageRef.current === "bite" && down) { startReel(); holdRef.current = true; setHold(true); return; }
    holdRef.current = down; setHold(down);
  }, [startReel]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.code === "Escape" && (stageRef.current === "equip" || stageRef.current === "cast")) { onClose(); return; }
      if (e.code !== "Space" && e.code !== "Enter" && e.code !== "KeyE") return;
      e.preventDefault(); if (e.repeat) return;
      const st = stageRef.current;
      if (st === "equip") { setRod(true); if (bait > 0) setUseBait(true); setStage("cast"); return; }
      if (st === "cast") { cast(); return; }
      press(true);
    };
    const ku = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") press(false); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, [cast, press, bait, onClose]);

  const stepIdx = stage === "equip" ? 0 : stage === "cast" || stage === "wait" ? 1 : stage === "bite" || stage === "reel" ? 2 : 3;
  const wheel: { id: string; icon: string; q?: number; ok: boolean }[] = [
    { id: "rod", icon: "fishing_rod", ok: true }, { id: "bait", icon: "bait_worms", q: bait, ok: bait > 0 }, { id: "pickaxe", icon: "pickaxe", ok: false },
    { id: "can", icon: "watering_can", ok: false }, { id: "basket", icon: "harvest_basket", ok: false }, { id: "skates", icon: "roller_skates", ok: false },
  ];
  return (
    <div className="v7-fish v7" onPointerDown={(e) => e.stopPropagation()}>
      <div className="v7-steps">{STEPS.map((s, i) => <div key={s} className={"v7-step " + (i === stepIdx ? "on" : i < stepIdx ? "done" : "")}>{s}</div>)}</div>
      {hint && <div className="v7-hint">{hint}</div>}
      {stage === "wait" && <div className="v7-hint">Waiting for a bite...</div>}

      {(stage === "equip" || stage === "cast") && (
        <div className="v7-wheel">
          <div className="v7-ring" />
          {wheel.map((w, i) => {
            const a = -Math.PI / 2 + (i / wheel.length) * Math.PI * 2, r = 0.39;
            const on = (w.id === "rod" && rod) || (w.id === "bait" && useBait);
            return (
              <button key={w.id} className={"v7-wslot " + (on ? "on" : "")} disabled={!w.ok} style={{ left: 50 + Math.cos(a) * r * 100 + "%", top: 50 + Math.sin(a) * r * 100 + "%" }}
                aria-label={w.id} onClick={() => { if (w.id === "rod") setRod((v) => !v); if (w.id === "bait") setUseBait((v) => !v); setHint(null); }}>
                <V7Icon name={w.icon} />{w.q !== undefined && <span className="wq">x{w.q}</span>}
              </button>
            );
          })}
          <div className="v7-hub"><V7Icon name={rod ? "fishing_rod" : "hud_settings"} size={34} /><span>{rod ? (useBait ? "ROD + BAIT" : "ROD ONLY") : "EQUIP"}</span></div>
        </div>
      )}
      {(stage === "equip" || stage === "cast") && (
        <div className="v7-fish-cta">
          <button className="v7-btn r" onClick={onClose}>CLOSE</button>
          {stage === "equip" ? <button className="v7-btn g" disabled={!rod} onClick={() => setStage("cast")}>{rod ? "READY" : "TAP THE ROD"}</button>
            : <button className="v7-btn e" onClick={cast}>CAST LINE</button>}
        </div>
      )}
      {stage === "bite" && (
        <div className="v7-fish-cta"><button className="v7-btn g v7-bite" onPointerDown={(e) => { e.preventDefault(); press(true); }} onPointerUp={() => press(false)}>BITE! TAP TO REEL</button></div>
      )}

      {(stage === "reel" || stage === "done") && (
        <>
          <div className="v7-woodf">
            <Riv />
            <div className="v7-title" style={{ top: -22 }}>CRYSTAL LAKE</div>
            <div className="v7-water">
              <div className="v7-surface" />
              <div ref={lineEl} className="v7-line" style={{ height: "40%" }} />
              {[12, 30, 55, 74, 88].map((x, i) => <i key={x} className="v7-weed" style={{ left: x + "%", height: 40 + (i % 3) * 22, animationDelay: i * 0.3 + "s" }} />)}
              {[20, 48, 66, 82].map((x, i) => <i key={x} className="v7-bub" style={{ left: x + "%", bottom: 10 + i * 6 + "%", width: 6 + (i % 2) * 4, height: 6 + (i % 2) * 4, animationDelay: i * 0.7 + "s" }} />)}
              <div className="v7-sand" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={fishEl} src="/city/v7/icons/fish_bass.png" alt="" className="v7-ic v7-fishspr" style={{ top: "50%" }} />
            </div>
            <div className="v7-bamboo">
              <div ref={zoneEl} className="v7-czone" style={{ top: "55%", height: zoneH * 100 + "%" }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={markEl} src="/city/v7/icons/fish_bass.png" alt="" className="v7-ic v7-fmark" style={{ top: "45%" }} />
            </div>
            <div className="v7-meter"><div ref={fillEl} className="v7-mfill" style={{ height: "30%" }} /><span ref={pctEl} className="v7-mpct">30%</span></div>
          </div>
          {stage === "reel" && (
            <button className={"v7-btn g v7-reel " + (hold ? "hold" : "")} onPointerDown={(e) => { e.preventDefault(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); press(true); }}
              onPointerUp={() => press(false)} onPointerCancel={() => press(false)} onContextMenu={(e) => e.preventDefault()}>HOLD / TAP TO REEL</button>
          )}
        </>
      )}
    </div>
  );
}
