"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "./sfx";

export interface Choice { label: string; sub?: string; primary?: boolean; disabled?: boolean; onPick: () => void; keep?: boolean }
export interface DialogueData { key: string; name: string; title: string; portrait: string | null; pages: string[]; choices?: Choice[]; onDone?: () => void }

/** Split "[[word]]" markup into plain and highlighted runs. */
function runs(text: string) {
  const out: { t: string; hi: boolean }[] = [];
  const re = /\[\[(.+?)\]\]/g; let last = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(text))) { if (m.index > last) out.push({ t: text.slice(last, m.index), hi: false }); out.push({ t: m[1], hi: true }); last = m.index + m[0].length; }
  if (last < text.length) out.push({ t: text.slice(last), hi: false });
  return out;
}

export default function Dialogue({ d, onClose }: { d: DialogueData; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState(0);
  const parts = useMemo(() => runs(d.pages[page] ?? ""), [d, page]);
  const total = useMemo(() => parts.reduce((n, r) => n + r.t.length, 0), [parts]);
  const done = shown >= total;
  const last = page >= d.pages.length - 1;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setPage(0); setShown(0); }, [d.key]);
  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => setShown((s) => { const n = Math.min(total, s + 1); if (n % 3 === 0) sfx.blip(); return n; }), 22);
    return () => window.clearInterval(id);
  }, [done, total, page, d.key]);

  const advance = () => {
    if (!done) { setShown(total); return; }
    if (!last) { setPage((p) => p + 1); setShown(0); sfx.tick(); return; }
    if (!d.choices?.length) { d.onDone?.(); onClose(); }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") { e.preventDefault(); e.stopPropagation(); advance(); }
      if (e.code === "Escape") { e.preventDefault(); onClose(); }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  });

  let left = shown;
  const showChoices = last && done && !!d.choices?.length;
  return (
    <div className="cr-dlg-wrap pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-2 pb-[max(10px,env(safe-area-inset-bottom))] sm:px-4 sm:pb-5">
      <div ref={ref} className="cr-dlg pointer-events-auto relative w-full max-w-[820px]" onClick={advance} role="dialog" aria-label={d.name + " says"}>
        {d.portrait && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.portrait} alt="" aria-hidden className="cr-portrait pixelated" draggable={false} />
        )}
        <div className="cr-dlg-head">
          <span className="cr-name">{d.name}</span>
          <span className="cr-sub">{d.title}</span>
        </div>
        <div className="cr-dlg-btns" onClick={(e) => e.stopPropagation()}>
          {!last && <button className="cr-skip" onClick={() => { setPage(d.pages.length - 1); setShown(9999); sfx.tick(); }}>SKIP</button>}
          <button className="cr-x" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 10 10" width="12" height="12" aria-hidden><path d="M1 1h2v1h1v1h2V2h1V1h2v2H8v1H7v2h1v1h1v2H7V8H6V7H4v1H3v1H1V7h1V6h1V4H2V3H1z" fill="currentColor" /></svg>
          </button>
        </div>
        <div className="cr-dlg-body">
          <p className="cr-text">
            {parts.map((r, i) => {
              if (left <= 0) return null;
              const t = r.t.slice(0, left); left -= r.t.length;
              return r.hi ? <span key={i} className="cr-hi">{t}</span> : <span key={i}>{t}</span>;
            })}
            {!done && <span className="cr-caret" />}
          </p>
          {showChoices ? (
            <div className="cr-choices" onClick={(e) => e.stopPropagation()}>
              {d.choices!.map((c, i) => (
                <button key={i} disabled={c.disabled} className={"cr-cta " + (c.primary ? "cr-cta-primary" : "")}
                  onClick={() => { if (c.disabled) return; sfx.tick(); c.onPick(); if (!c.keep) onClose(); }}>
                  <span>{c.label}</span>{c.sub && <em>{c.sub}</em>}
                </button>
              ))}
            </div>
          ) : (
            <div className={"cr-tap " + (done ? "on" : "")}>{last && !d.choices?.length ? "Tap to close" : "Tap to continue"} <span className="cr-tri" /></div>
          )}
        </div>
        <div className="cr-pages">{d.pages.map((_, i) => <i key={i} className={i === page ? "on" : ""} />)}</div>
      </div>
    </div>
  );
}
