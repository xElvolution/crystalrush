"use client";

import { useEffect, useRef, useState } from "react";
import { ITEMS, type ItemId } from "./content";
import { sfx } from "./sfx";

const FISH: Record<string, { speed: number; jitter: number }> = {
  trout: { speed: 0.9, jitter: 0.35 }, carp: { speed: 0.7, jitter: 0.25 }, sunfish: { speed: 1.5, jitter: 0.6 }, koi: { speed: 1.9, jitter: 0.8 },
};

/** Reel mini-game: hold to lift the catch zone and keep the fish inside it until the meter fills. */
export default function Fishing({ fish, rodTier, calm, onResult }: { fish: ItemId; rodTier: number; calm: boolean; onResult: (ok: boolean) => void }) {
  const [, force] = useState(0);
  const st = useRef({ zone: 0.2, zv: 0, fishY: 0.4, target: 0.5, prog: 0.3, hold: false, t: 0, done: false });
  const cfg = FISH[fish] ?? FISH.trout;
  const zoneH = 0.22 + rodTier * 0.05 + (calm ? 0.06 : 0);
  useEffect(() => {
    let raf = 0, last = performance.now(), snd = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const s = st.current; if (s.done) return;
      s.t += dt;
      s.zv += (s.hold ? 2.6 : -2.2) * dt; s.zv *= 0.92;
      s.zone = Math.max(0, Math.min(1 - zoneH, s.zone + s.zv * dt * 1.4));
      if (s.zone <= 0 || s.zone >= 1 - zoneH) s.zv *= -0.3;
      if (Math.random() < dt * (1.2 + cfg.jitter * 2)) s.target = Math.random();
      s.fishY += (s.target - s.fishY) * dt * cfg.speed * 1.6 + (Math.random() - 0.5) * cfg.jitter * dt;
      s.fishY = Math.max(0.02, Math.min(0.98, s.fishY));
      const inside = s.fishY >= s.zone && s.fishY <= s.zone + zoneH;
      s.prog += (inside ? 0.32 : -0.2) * dt;
      snd += dt; if (inside && snd > 0.12) { snd = 0; sfx.reel(); }
      if (s.prog >= 1) { s.done = true; sfx.catch(); onResult(true); return; }
      if (s.prog <= 0) { s.done = true; sfx.lose(); onResult(false); return; }
      force((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const kd = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "KeyE" || e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); st.current.hold = true; } };
    const ku = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "KeyE" || e.code === "ArrowUp" || e.code === "KeyW") st.current.hold = false; };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, [cfg, zoneH, onResult]);
  const s = st.current;
  const inside = s.fishY >= s.zone && s.fishY <= s.zone + zoneH;
  return (
    <div className="absolute inset-0 z-30 select-none" onPointerDown={() => (st.current.hold = true)} onPointerUp={() => (st.current.hold = false)} onPointerCancel={() => (st.current.hold = false)} onPointerLeave={() => (st.current.hold = false)} style={{ touchAction: "none" }}>
      <div className="cr-panel cr-reel absolute right-[4%] top-1/2 -translate-y-1/2">
        <div className="cr-kicker text-center">Reel in</div>
        <div className="flex items-stretch gap-2">
          <div className="cr-reel-bar">
            <div className={"cr-reel-zone " + (inside ? "in" : "")} style={{ bottom: (s.zone * 100) + "%", height: (zoneH * 100) + "%" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={"/city/v3/icons/" + ITEMS[fish].icon + ".png"} alt="" className="cr-reel-fish pixelated" style={{ bottom: "calc(" + (s.fishY * 100) + "% - 12px)" }} />
          </div>
          <div className="cr-reel-prog"><div style={{ height: (Math.max(0, s.prog) * 100) + "%" }} /></div>
        </div>
        <div className="cr-hint mt-1 text-center">Hold to lift</div>
      </div>
    </div>
  );
}
