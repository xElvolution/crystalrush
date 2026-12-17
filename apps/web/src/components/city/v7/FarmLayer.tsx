"use client";
/* Sunfield Farm tile-by-tile planting: an interactive grid laid exactly over the fenced tilled soil of the farm art.
   The layer lives in world coordinates and follows the camera every frame (no React re-render per frame). */
import { useEffect, useRef } from "react";
import type { CityEngine } from "../engine";
import { V7Icon } from "./ui";

export type FarmTool = "seed_sunberry" | "seed_wheat" | "seed_moonroot" | "watering_can" | "harvest_basket";
export interface Tile { crop?: "crop_sunberry" | "wheat" | "crop_moonroot"; seed?: string; at?: number; dur?: number; wet?: boolean }
export const SEED_INFO: Record<string, { crop: NonNullable<Tile["crop"]>; grow: number; name: string }> = {
  seed_sunberry: { crop: "crop_sunberry", grow: 26, name: "Sunberry" },
  seed_wheat: { crop: "wheat", grow: 20, name: "Wheat" },
  seed_moonroot: { crop: "crop_moonroot", grow: 32, name: "Moonroot" },
};
export const CROP_ICON: Record<string, string> = { crop_sunberry: "crop_sunberry", wheat: "crop_wheat", crop_moonroot: "crop_moonroot" };
export function tileProgress(t: Tile, now: number) { return t.at && t.dur ? Math.min(1, (now - t.at) / (t.dur * 1000)) : 0; }

export function FarmLayer({ engine, grid, tiles, tool, now, onTap, canPlant }: {
  engine: CityEngine; grid: { x: number; y: number; w: number; h: number; cols: number; rows: number }; tiles: Tile[]; tool: FarmTool; now: number;
  onTap: (i: number) => void; canPlant: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) { const z = engine.zoom; el.style.transform = "translate(" + (-engine.camX * z).toFixed(2) + "px," + (-engine.camY * z).toFixed(2) + "px) scale(" + z + ")"; el.style.setProperty("--z", String(z)); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine]);
  const tw = grid.w / grid.cols, th = grid.h / grid.rows;
  return (
    <div ref={ref} className="v7-farm v7" style={{ width: engine.scene.width, height: engine.scene.height }}>
      {tiles.slice(0, grid.cols * grid.rows).map((t, i) => {
        const cx = i % grid.cols, cy = Math.floor(i / grid.cols);
        const pr = tileProgress(t, now), ready = !!t.crop && pr >= 1, growing = !!t.crop && pr < 1;
        const empty = !t.crop;
        const can = (empty && tool.startsWith("seed_") && canPlant) || (growing && tool === "watering_can" && !t.wet) || ready;
        const stage = pr < 0.34 ? "sprout1" : pr < 0.67 ? "sprout2" : "sprout3";
        const left = growing ? Math.max(0, Math.ceil(((t.dur ?? 0) * 1000 - (now - (t.at ?? 0))) / 1000)) : 0;
        const sz = stage === "sprout1" ? 0.42 : stage === "sprout2" ? 0.62 : 0.8;
        return (
          <div key={i} className={"v7-tile " + (can ? "can " : "") + (t.wet && growing ? "wet " : "") + (ready ? "rdy" : "")}
            style={{ left: grid.x + cx * tw, top: grid.y + cy * th, width: tw, height: th }}
            onPointerDown={(e) => { e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onTap(i); }} data-tile={i} role="button" aria-label={"Farm tile " + (i + 1)}>
            {t.crop && <V7Icon name={ready ? "sprout3" : stage} className="v7-crop" size={Math.round(th * sz)} />}
            {ready && <V7Icon name={CROP_ICON[t.crop!]} className="v7-crop" size={Math.round(th * 0.5)} />}
            {growing && <span className="v7-tmr">{"00:" + String(left).padStart(2, "0")}</span>}
            {ready && <span className="v7-tmr rdy">READY!</span>}
            {empty && can && <span className="v7-tap">TAP TO PLANT</span>}
          </div>
        );
      })}
    </div>
  );
}

export function FarmHotbar({ tool, setTool, counts }: { tool: FarmTool; setTool: (t: FarmTool) => void; counts: Record<string, number> }) {
  const slots: { id: FarmTool; icon: string; name: string; ct?: number }[] = [
    { id: "seed_sunberry", icon: "seed_sunberry", name: "SUNBERRY SEEDS", ct: counts.seed_sunberry ?? 0 },
    { id: "seed_wheat", icon: "seed_wheat", name: "WHEAT SEEDS", ct: counts.seed_wheat ?? 0 },
    { id: "seed_moonroot", icon: "seed_moonroot", name: "MOONROOT SEEDS", ct: counts.seed_moonroot ?? 0 },
    { id: "watering_can", icon: "watering_can", name: "WATERING CAN" },
    { id: "harvest_basket", icon: "harvest_basket", name: "HARVEST BASKET" },
  ];
  return (
    <div className="v7-pn v7-hot v7" onPointerDown={(e) => e.stopPropagation()}>
      {slots.map((s, i) => (
        <button key={s.id} className={"v7-hs " + (tool === s.id ? "sel" : "")} onClick={() => setTool(s.id)} aria-label={s.name} aria-pressed={tool === s.id}>
          <span className="key">{i + 1}</span>{tool === s.id && <span className="seltag">SELECTED</span>}
          <V7Icon name={s.icon} /><span><span className="nm">{s.name}</span>{s.ct !== undefined && <><br /><span className="ct">x{s.ct}</span></>}</span>
        </button>
      ))}
    </div>
  );
}
