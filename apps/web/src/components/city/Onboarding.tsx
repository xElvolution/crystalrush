import { useEffect, useRef, useState } from "react";
import { composeSheet, composePortrait, hasV9Portrait, STARTERS, SKINS, HAIRS, HAIR_STYLES, type Look, type Action, type HairStyle } from "./charsheet";
import { sfx } from "./sfx";

export interface Profile { name: string; starter: 1 | 2 | 3; look: Look }

type Mode = "idle" | "walk" | "cycle" | "rotate";
const OUTFIT_NAMES: Record<string, string> = {
  miner: "Copper", miner_b: "Teal", miner_c: "Indigo",
  fisher: "Harbour", fisher_b: "Plum", fisher_c: "Seafoam",
  farmer: "Denim", farmer_b: "Berry", farmer_c: "Moss",
};
const OUTFIT_SWATCH: Record<string, string> = {
  miner: "#b85a30", miner_b: "#2a9690", miner_c: "#6058c0",
  fisher: "#3b5f8f", fisher_b: "#9c4e94", fisher_c: "#369c7e",
  farmer: "#4a6fa5", farmer_b: "#b84870", farmer_c: "#588c42",
};

/** Live sprite stage: renders crisp 512x512 pixel-art starter portraits (with full Skin/Hair/Outfit customization)
 *  or crisp DPR-aware composed sheets for non-starter looks. */
export function CharPreview({ look, mode, scale = 3, className = "" }: { look: Look; mode: Mode; action?: Action; scale?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const useV9 = hasV9Portrait(look);
  const size = useV9 ? (scale === 1 ? 64 : scale === 2 ? 156 : scale === 3 ? 208 : 244) : 64 * scale;

  useEffect(() => {
    let alive = true, raf = 0;
    const t0 = performance.now();

    if (useV9) {
      composePortrait(look).then((portraitCanvas) => {
        if (!alive || !portraitCanvas) return;
        const draw = () => {
          const cv = ref.current; if (!cv) return;
          const dpr = Math.max(1, Math.min(3, Math.round(window.devicePixelRatio || 1)));
          const pxSize = Math.round(size * dpr);
          if (cv.width !== pxSize || cv.height !== pxSize) { cv.width = pxSize; cv.height = pxSize; }
          const x = cv.getContext("2d")!;
          x.clearRect(0, 0, pxSize, pxSize);
          const sec = (performance.now() - t0) / 1000;
          const bob = mode === "idle" ? 0 : Math.sin(sec * 3.2) * (mode === "cycle" || mode === "rotate" ? 2.4 : 1.4) * dpr;

          // Grounded ellipse shadow under boots
          x.fillStyle = "rgba(7, 11, 22, 0.44)";
          x.beginPath();
          x.ellipse(pxSize * 0.5, pxSize * 0.945, pxSize * 0.22, pxSize * 0.042, 0, 0, Math.PI * 2);
          x.fill();

          // High-quality crisp draw from 512x512 native pixel-art portrait
          x.imageSmoothingEnabled = true;
          x.imageSmoothingQuality = "high";
          x.drawImage(portraitCanvas, 0, 0, 512, 512, 0, Math.round(bob), pxSize, pxSize);
          if (mode !== "idle") raf = requestAnimationFrame(draw);
        };
        draw();
      });
      return () => { alive = false; cancelAnimationFrame(raf); };
    }

    composeSheet(look, "walk").then((sh) => {
      if (!alive) return;
      const draw = () => {
        const cv = ref.current; if (!cv) return;
        const dpr = Math.max(1, Math.min(3, Math.round(window.devicePixelRatio || 1)));
        const intScale = scale * dpr;
        const pxSize = 64 * intScale;
        if (cv.width !== pxSize || cv.height !== pxSize) { cv.width = pxSize; cv.height = pxSize; }
        const x = cv.getContext("2d")!;
        x.imageSmoothingEnabled = false;
        x.clearRect(0, 0, pxSize, pxSize);
        const t = (performance.now() - t0) / 1000;
        let col = 0, row = 1;
        if (mode === "walk") row = Math.floor(t * 7) % 4;
        else if (mode === "rotate") { col = Math.floor(t / 1.05) % 4; row = Math.floor(t * 6) % 4; }
        else if (mode === "cycle") { const phase = t % 3.6; row = phase < 2.2 ? Math.floor(t * 7) % 4 : 1; }
        x.fillStyle = "rgba(8, 12, 24, 0.38)";
        x.beginPath(); x.ellipse(pxSize / 2, pxSize - 5 * intScale, 14 * intScale, 4 * intScale, 0, 0, Math.PI * 2); x.fill();
        x.drawImage(sh, col * 64, row * 64, 64, 64, 0, 0, pxSize, pxSize);
        if (mode !== "idle") raf = requestAnimationFrame(draw);
      };
      draw();
    });
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [look.bt, look.skin, look.hair, look.hairColor, look.outfit, look.hat, mode, scale, size, useV9]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size, imageRendering: useV9 ? "auto" : "pixelated" }}
      className={(useV9 ? "" : "pixelated ") + className}
    />
  );
}

const BACKDROP = ["mine", "dock", "farm"];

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
