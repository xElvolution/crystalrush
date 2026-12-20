"use client";

import { useEffect, useRef, useState } from "react";
import { composeSheet, HAIRS, HAIR_STYLES, SKINS, STARTERS, type Action, type Look, type HairStyle } from "./charsheet";
import { sfx } from "./sfx";

export interface Profile { name: string; starter: 1 | 2 | 3; look: Look }

const OUTFIT_NAMES: Record<string, string> = { miner: "Copper", miner_b: "Teal", miner_c: "Indigo", fisher: "Harbour", fisher_b: "Sea Green", fisher_c: "Sunset", farmer: "Denim", farmer_b: "Meadow", farmer_c: "Berry" };
const OUTFIT_SWATCH: Record<string, string> = { miner: "#b85c34", miner_b: "#2f989a", miner_c: "#5c48a8", fisher: "#345c9a", fisher_b: "#349266", fisher_c: "#b87834", farmer: "#3e6496", farmer_b: "#488a46", farmer_c: "#9c3e6c" };

type Mode = "cycle" | "rotate" | "walk" | "idle";
const DIRS = ["down", "right", "up", "left"] as const;
const COL: Record<string, number> = { down: 0, left: 1, up: 2, right: 3 };

/** Animated sprite preview drawn with crisp pixels. */
const BACKDROP = ["mine", "dock", "farm"] as const;

export function CharPreview({ look, mode, scale = 3, className = "" }: { look: Look; mode: Mode; action?: Action; scale?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [label, setLabel] = useState("");
  useEffect(() => {
    let raf = 0, alive = true;
    composeSheet(look, "walk").then((sheet) => {
      if (!alive) return;
      const t0 = performance.now();
      const draw = (now: number) => {
        const cv = ref.current; if (!cv) return;
        const dpr = Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)));
        const pxScale = scale * dpr;
        const target = 64 * pxScale;
        if (cv.width !== target || cv.height !== target) { cv.width = target; cv.height = target; }
        const x = cv.getContext("2d")!;
        x.imageSmoothingEnabled = false;
        x.clearRect(0, 0, target, target);
        const t = (now - t0) / 1000;
        let dir = "down", frame = 1, bob = 0, lab = "";
        if (mode === "rotate") { const k = Math.floor(t / 1.4) % 4; dir = DIRS[k]; frame = Math.floor(t * 7) % 4; lab = ["Front", "Side", "Back", "Side"][k]; }
        else if (mode === "walk") { frame = Math.floor(t * 7) % 4; }
        else if (mode === "idle") { frame = 1; bob = Math.floor(t * 2) % 2; }
        else {
          const ph = t % 7.2;
          if (ph < 5.2) { const k = Math.floor(ph / 1.3) % 4; dir = DIRS[k]; frame = Math.floor(t * 7) % 4; lab = k === 0 ? "Walk" : k === 2 ? "Turn" : "Walk"; }
          else { frame = 1; bob = Math.floor(t * 2) % 2; lab = "Idle"; }
        }
        // crisp ground shadow
        x.fillStyle = "rgba(10,8,30,0.38)";
        x.beginPath();
        x.ellipse(32 * pxScale, 59 * pxScale, 11 * pxScale, 3.5 * pxScale, 0, 0, Math.PI * 2);
        x.fill();
        x.imageSmoothingEnabled = false;
        x.drawImage(sheet, COL[dir] * 64, frame * 64, 64, 64, 0, bob * pxScale, target, target);
        if (lab !== labelRef.current) { labelRef.current = lab; setLabel(lab); }
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    });
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [look, mode, scale]);
  const labelRef = useRef("");
  return (
    <div className={"relative " + className}>
      <canvas ref={ref} width={64 * scale} height={64 * scale} className="pixelated block" style={{ width: 64 * scale, height: 64 * scale, imageRendering: "pixelated" }} />
      {label && mode !== "idle" && mode !== "walk" && <span className="cr-chip absolute left-1/2 top-0 -translate-x-1/2">{label}</span>}
    </div>
  );
}

function Panel({ step, title, children, onBack }: { step: number; title: string; children: React.ReactNode; onBack?: () => void }) {
  return (
    <div className="cr-panel cr-ob relative mx-auto flex w-full max-w-[940px] flex-col">
      <div className="cr-ob-head">
        {onBack ? <button className="cr-btn-ghost" onClick={() => { sfx.tick(); onBack(); }}>BACK</button> : <span className="w-[56px]" />}
        <div className="text-center">
          <div className="cr-kicker">Step {step} of 3</div>
          <h2 className="cr-h2">{title}</h2>
        </div>
        <div className="cr-steps">{[1, 2, 3].map((i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      </div>
      {children}
    </div>
  );
}

export default function Onboarding({ onDone, initial }: { onDone: (p: Profile) => void; initial?: Profile | null }) {
  const [step, setStep] = useState(1);
  const [tall, setTall] = useState(false);
  const [hover, setHover] = useState(0);
  const [typing, setTyping] = useState(false);
  const [vv, setVv] = useState<{ top: number; height: number } | null>(null);
  const [outfit, setOutfit] = useState(initial?.look.outfit ?? "");
  useEffect(() => { const f = () => setTall(window.innerHeight >= 680 && window.innerWidth >= 900); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const [name, setName] = useState(initial?.name ?? "");
  const [starter, setStarter] = useState<1 | 2 | 3>(initial?.starter ?? 1);
  const base = STARTERS.find((s) => s.id === starter)!;
  const [skin, setSkin] = useState(base.look.skin);
  const [hair, setHair] = useState<HairStyle>(base.look.hair);
  const [hairColor, setHairColor] = useState(base.look.hairColor);
  const look: Look = { ...base.look, skin, hair, hairColor, outfit: (outfit && outfit.startsWith(base.look.outfit) ? outfit : base.look.outfit) as Look["outfit"] };

  // Phone keyboards shrink the visual viewport and cover the name field. Track it (resize + scroll) and the
  // input focus, and pin the name form to the top of whatever part of the screen is still visible.
  useEffect(() => {
    const v = window.visualViewport;
    const f = () => {
      const top = v ? v.offsetTop : 0, height = v ? v.height : window.innerHeight;
      setVv({ top, height });
    };
    f();
    v?.addEventListener("resize", f); v?.addEventListener("scroll", f); window.addEventListener("resize", f);
    return () => { v?.removeEventListener("resize", f); v?.removeEventListener("scroll", f); window.removeEventListener("resize", f); };
  }, []);
  const touch = typeof window !== "undefined" && (window.matchMedia("(pointer: coarse)").matches || window.innerHeight < 520);
  const kb = step === 1 && ((typing && touch) || (!!vv && vv.height < window.innerHeight - 60) || (!!vv && vv.height < 280 && window.innerHeight < 520));

  const clean = name.replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, 16);

  const pick = (id: 1 | 2 | 3) => { const s = STARTERS.find((q) => q.id === id)!; setStarter(id); setSkin(s.look.skin); setHair(s.look.hair); setHairColor(s.look.hairColor); setOutfit(s.look.outfit); sfx.tick(); };

  return (
    <div className={"cr-ob-wrap absolute inset-0 z-40 flex items-center justify-center overflow-y-auto p-3 sm:p-6 " + (kb ? "cr-ob-kb" : "")}
      style={kb && vv ? { top: vv.top, height: vv.height, bottom: "auto" } : undefined}>
      {step === 1 && (
        <Panel step={1} title="What should the town call you?">
          <div className="cr-name-body flex flex-1 flex-col items-center justify-center gap-4 py-2 sm:flex-row sm:gap-10">
            <div className="cr-stage cr-name-stage"><CharPreview look={look} mode="cycle" action={base.action} scale={tall ? 4 : 3} /></div>
            <form className="flex w-full max-w-[420px] flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (clean.length >= 2) { sfx.tick(); setStep(2); } }}>
              <label className="cr-label" htmlFor="cr-name">Settler name</label>
              <input id="cr-name" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} placeholder="Type a name" className="cr-input" autoComplete="off" spellCheck={false} enterKeyHint="go" onPointerDown={() => setTyping(true)} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} />
              <div className="cr-hint cr-name-hint">2 to 16 letters. Other players see it above your head.</div>
              <button type="submit" disabled={clean.length < 2} className="cr-cta cr-cta-primary self-start">Next</button>
            </form>
          </div>
        </Panel>
      )}
      {step === 2 && (
        <Panel step={2} title="Choose your starter" onBack={() => setStep(1)}>
          <div className="grid grid-cols-3 gap-2 py-1 sm:gap-4">
            {STARTERS.map((s) => {
              const on = starter === s.id;
              return (
                <button key={s.id} onClick={() => pick(s.id)} onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(0)}
                  className={"cr-card " + (on ? "on" : "")} aria-pressed={on}>
                  <div className={"cr-card-top cr-bd-" + BACKDROP[s.id - 1]}>
                    <CharPreview look={on ? look : s.look} mode={on ? "cycle" : hover === s.id ? "walk" : "idle"} action={s.action} scale={tall ? 3 : 2} />
                  </div>
                  <div className="cr-card-body">
                    <div className="cr-card-name">{s.role}</div>
                    <div className="cr-card-row">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={"/city/v7/icons/" + s.toolIcon + ".png"} width={tall ? 30 : 24} height={tall ? 30 : 24} alt="" className="cr-tool-ic" draggable={false} />
                      <span>{s.tool}</span>
                    </div>
                    <div className="cr-perk"><b>{s.perk}</b><span>{s.perkDetail}</span></div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex justify-end pt-2"><button className="cr-cta cr-cta-primary" onClick={() => { sfx.tick(); setStep(3); }}>Next</button></div>
        </Panel>
      )}
      {step === 3 && (
        <Panel step={3} title="Make them yours" onBack={() => setStep(2)}>
          <div className="flex flex-1 flex-row items-center gap-3 py-1 sm:gap-8">
            <div className="cr-stage shrink-0"><CharPreview look={look} mode="rotate" scale={tall ? 4 : 3} /></div>
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3">
              <div>
                <div className="cr-label">Skin tone</div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(SKINS).map(([k, v]) => (
                    <button key={k} aria-label={v.name} title={v.name} onClick={() => { setSkin(Number(k)); sfx.tick(); }} className={"cr-sw " + (skin === Number(k) ? "on" : "")} style={{ background: "#" + v.ramp.split(" ")[1] }} />
                  ))}
                </div>
              </div>
              <div>
                <div className="cr-label">Hair style</div>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_STYLES.map((hs) => <button key={hs.id} onClick={() => { setHair(hs.id); sfx.tick(); }} className={"cr-opt " + (hair === hs.id ? "on" : "")}>{hs.name}</button>)}
                </div>
              </div>
              <div>
                <div className="cr-label">Hair colour</div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(HAIRS).map(([k, v]) => (
                    <button key={k} aria-label={v.name} title={v.name} onClick={() => { setHairColor(k); sfx.tick(); }} className={"cr-sw " + (hairColor === k ? "on" : "")} style={{ background: "#" + v.ramp.split(" ")[1] }} />
                  ))}
                </div>
              </div>
              <div>
                <div className="cr-label">Outfit</div>
                <div className="flex flex-wrap gap-1.5">
                  {[base.look.outfit, base.look.outfit + "_b", base.look.outfit + "_c"].map((o, i) => (
                    <button key={o} onClick={() => { setOutfit(o); sfx.tick(); }} className={"cr-opt cr-outfit " + (look.outfit === o ? "on" : "")}><i style={{ background: OUTFIT_SWATCH[o] ?? "#888" }} />{OUTFIT_NAMES[o] ?? "Look " + (i + 1)}</button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end"><button className="cr-cta cr-cta-primary" onClick={() => { sfx.fanfare(); onDone({ name: clean, starter, look }); }}>Enter Crystal Hollow</button></div>
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}
