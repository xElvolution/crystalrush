"use client";

import { useEffect, useRef, useState } from "react";
import type { CityEngine } from "./engine";

export type MoveMode = "joystick" | "tap";
export const MOVE_MODE_KEY = "crystalrush_move_mode";

const RADIUS = 40;     // px the nub can travel from the centre
const DEADZONE = 10;   // px before the player starts moving

/** Call of Duty style circular virtual thumbstick, bottom-left. Pointer capture keeps the drag on the stick. */
export function Joystick({ engine }: { engine: React.RefObject<CityEngine | null> }) {
  const base = useRef<HTMLDivElement>(null);
  const pid = useRef<number | null>(null);
  const [nub, setNub] = useState({ x: 0, y: 0, on: false });

  const release = () => { pid.current = null; setNub({ x: 0, y: 0, on: false }); engine.current?.setStick(0, 0); };
  useEffect(() => () => { engine.current?.setStick(0, 0); }, [engine]);

  const track = (ev: React.PointerEvent) => {
    const el = base.current; if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > RADIUS) { dx = (dx / d) * RADIUS; dy = (dy / d) * RADIUS; }
    setNub({ x: dx, y: dy, on: true });
    if (d < DEADZONE) { engine.current?.setStick(0, 0); return; }
    // rescale so speed ramps from 0 at the deadzone edge to full at the rim
    const mag = Math.min(1, (Math.min(d, RADIUS) - DEADZONE) / (RADIUS - DEADZONE));
    const ux = dx / Math.max(d, 1e-6), uy = dy / Math.max(d, 1e-6);
    engine.current?.setStick(ux * mag, uy * mag);
  };

  return (
    <div ref={base} className={"cr-joy " + (nub.on ? "on" : "")} role="application" aria-label="Movement joystick" data-testid="joystick"
      onPointerDown={(ev) => { ev.preventDefault(); ev.stopPropagation(); pid.current = ev.pointerId; try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* older browsers */ } track(ev); }}
      onPointerMove={(ev) => { if (pid.current === ev.pointerId) { ev.preventDefault(); track(ev); } }}
      onPointerUp={(ev) => { if (pid.current === ev.pointerId) release(); }}
      onPointerCancel={(ev) => { if (pid.current === ev.pointerId) release(); }}
      onLostPointerCapture={() => { if (pid.current !== null) release(); }}
      onContextMenu={(ev) => ev.preventDefault()}>
      <div className="cr-joy-base" />
      <i className="cr-joy-tick n" /><i className="cr-joy-tick s" /><i className="cr-joy-tick e" /><i className="cr-joy-tick w" />
      <div className="cr-joy-nub" data-testid="joystick-nub" style={{ transform: "translate(" + nub.x.toFixed(1) + "px," + nub.y.toFixed(1) + "px)" }} />
    </div>
  );
}

/** Right-thumb action button (fires on click, so the press never lands on a dialogue that just opened): hooks a bite, otherwise does what E does (talk, fish, enter, use). */
export function ActionButton({ ready, label, onPress }: { ready: boolean; label: string; onPress: () => void }) {
  return (
    <button className={"cr-act " + (ready ? "ready" : "")} aria-label={label} data-testid="action-button"
      onPointerDown={(ev) => { ev.preventDefault(); ev.stopPropagation(); }} onClick={(ev) => { ev.stopPropagation(); onPress(); }} onContextMenu={(ev) => ev.preventDefault()}>
      <span className="cr-act-ico" aria-hidden />
      <span>{label}</span>
    </button>
  );
}

export function MoveToggle({ mode, onChange, className = "" }: { mode: MoveMode; onChange: (m: MoveMode) => void; className?: string }) {
  const next: MoveMode = mode === "joystick" ? "tap" : "joystick";
  return (
    <button className={"cr-move-toggle " + className} data-testid="move-toggle" aria-label={"Movement: " + (mode === "joystick" ? "Joystick" : "Tap") + ". Switch to " + (next === "joystick" ? "Joystick" : "Tap")}
      onPointerDown={(ev) => ev.stopPropagation()} onClick={() => onChange(next)}>
      <i className={"cr-move-ico " + (mode === "joystick" ? "stick" : "tap")} aria-hidden />
      <span>{mode === "joystick" ? "Stick" : "Tap"}</span>
    </button>
  );
}
