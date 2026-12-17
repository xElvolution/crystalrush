"use client";

import { useEffect, useState } from "react";

/** CrystalRush loading / start screen. Shows the approved v6 key art, a progress bar while the city preloads, then Play. */
export default function LoadingScreen({ progress, ready, leaving, onPlay, onContinue, onNew, name }: { progress: number; ready: boolean; leaving: boolean; onPlay: () => void; onContinue?: () => void; onNew?: () => void; name?: string }) {
  const [tip, setTip] = useState(0);
  const tips = [
    "Mine copper and geodes in the Crystal Mine to the north.",
    "Cast a line at the Fishing Dock, west across the river bridge.",
    "Grow sunwheat and carrots on Sunfield Farm, east of town.",
    "Tools wear out. Smith Garo repairs and upgrades them at the Tool Shop.",
    "Meet other settlers in the Town Hall Plaza.",
  ];
  useEffect(() => { const i = window.setInterval(() => setTip((t) => (t + 1) % tips.length), 3200); return () => window.clearInterval(i); }, [tips.length]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (ready && (e.code === "Enter" || e.code === "Space") && (e.target as HTMLElement)?.tagName !== "INPUT") { e.preventDefault(); (onContinue ?? onPlay)(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [ready, onPlay, onContinue]);
  const pct = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  return (
    <div className={"cr-load absolute inset-0 z-40 flex flex-col overflow-hidden bg-[#0a2a3a] transition-opacity duration-700 " + (leaving ? "pointer-events-none opacity-0" : "opacity-100")} aria-label="CrystalRush loading screen">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/city/keyart_v6.jpg" alt="" aria-hidden draggable={false}
        className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl brightness-[0.55]" />
      {/* The art always shows whole (object-contain) inside the space above the controls, so the logo is never cut on short landscape phones. */}
      <div className="cr-load-stage relative flex min-h-0 flex-1 items-center justify-center px-2 pt-[max(6px,env(safe-area-inset-top))]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/city/keyart_v6.jpg" alt="CrystalRush: the farmer, the fisher and the miner" draggable={false}
          className="cr-kenburns block h-full w-full object-contain" />
      </div>
      <div className="pointer-events-none absolute inset-0">
        {[12, 27, 41, 58, 73, 86, 19, 66].map((l, i) => (
          <span key={l} className="cr-spark absolute block" style={{ left: l + "%", bottom: "-4%", animationDelay: (i * 0.9) + "s", width: 4 + (i % 3) * 2, height: 4 + (i % 3) * 2 }} />
        ))}
      </div>

      <div className="cr-load-ui relative z-10 flex shrink-0 flex-col items-center bg-[linear-gradient(180deg,rgba(4,20,26,0)_0%,rgba(4,20,26,0.82)_38%,rgba(4,20,26,0.96)_100%)] px-5 pb-[max(10px,env(safe-area-inset-bottom))] pt-3">
        <div className="w-full max-w-[560px]">
          {!ready ? (
            <>
              <div className="mb-2 flex items-end justify-between text-[12px] font-bold uppercase tracking-[0.18em] text-[#fff1c2] [text-shadow:0_2px_0_rgba(30,18,6,0.8)]">
                <span className="cr-dots">Loading Crystal Hollow</span>
                <span className="font-mono tabular-nums text-[#ffe08a]">{pct}%</span>
              </div>
              <div className="relative h-[18px] w-full overflow-hidden rounded-[4px] border-[3px] border-[#3a2412] bg-[#1a1208] shadow-[0_0_0_2px_#d9a441,0_6px_18px_rgba(0,0,0,0.5)]">
                <div className="cr-fill h-full transition-[width] duration-300 ease-out" style={{ width: pct + "%" }} />
                <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(0,0,0,0)_0,rgba(0,0,0,0)_22px,rgba(40,24,8,0.35)_22px,rgba(40,24,8,0.35)_24px)]" />
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center">
              {onContinue ? (
                <>
                  <button onClick={onContinue} autoFocus
                    className="cr-play relative rounded-[6px] border-[3px] border-[#3a2412] bg-[linear-gradient(180deg,#ffe08a_0%,#f0b93e_48%,#d9901f_52%,#c47d14_100%)] px-8 py-2.5 text-[20px] font-black uppercase tracking-[0.14em] text-[#3a2412] shadow-[0_0_0_2px_#f6d27a,0_6px_0_#6b3f10,0_12px_28px_rgba(0,0,0,0.5)] transition active:translate-y-[3px] sm:px-12 sm:text-[24px]">
                    <span className="[text-shadow:0_1px_0_rgba(255,245,210,0.8)]">Continue as {name}</span>
                  </button>
                  <button onClick={onNew} className="mt-3 rounded-[4px] border-2 border-[#5fe3dc] bg-[rgba(8,30,44,0.75)] px-5 py-1.5 text-[13px] font-bold uppercase tracking-[0.16em] text-[#d6fffb] shadow-[0_0_10px_rgba(95,227,220,0.35)] transition hover:bg-[rgba(16,50,70,0.85)]">New character</button>
                </>
              ) : (
                <button onClick={onPlay} autoFocus
                  className="cr-play relative rounded-[6px] border-[3px] border-[#3a2412] bg-[linear-gradient(180deg,#ffe08a_0%,#f0b93e_48%,#d9901f_52%,#c47d14_100%)] px-12 py-3 text-[24px] font-black uppercase tracking-[0.22em] text-[#3a2412] shadow-[0_0_0_2px_#f6d27a,0_6px_0_#6b3f10,0_12px_28px_rgba(0,0,0,0.5)] transition active:translate-y-[3px] active:shadow-[0_0_0_2px_#f6d27a,0_3px_0_#6b3f10] sm:px-16 sm:text-[28px]">
                  <span className="[text-shadow:0_1px_0_rgba(255,245,210,0.8)]">Play</span>
                </button>
              )}
            </div>
          )}
          <div className="mt-4 flex items-center justify-center gap-2 text-center text-[12.5px] text-[#e8fbf5]/85">
            <span className="inline-block h-2 w-2 rotate-45 bg-[#5fe3dc] shadow-[0_0_6px_#5fe3dc]" />
            <span key={tip} className="cr-tip">{tips[tip]}</span>
          </div>
        </div>
      </div>
      <style>{`
        .cr-load-stage img { filter: drop-shadow(0 6px 18px rgba(0,0,0,0.45)); }
        @media (max-height: 460px) {
          .cr-load-ui { padding-top: 6px; }
          .cr-load-ui .cr-play { padding-top: 6px; padding-bottom: 6px; font-size: 18px; }
          .cr-load-ui .mt-4 { margin-top: 6px; }
          .cr-load-ui .mt-3 { margin-top: 6px; }
        }
        @media (max-height: 340px) { .cr-load-ui .mt-4 { font-size: 11px; } }
        .cr-fill { background: linear-gradient(180deg,#b8fff6 0%,#4fd8cf 45%,#1fa8a4 55%,#178a86 100%); box-shadow: inset 0 2px 0 rgba(255,255,255,0.45); }
        .cr-spark { background: #9ff5ee; box-shadow: 0 0 8px #5fe3dc; transform: rotate(45deg); opacity: 0; animation: crsp 7s linear infinite; }
        @keyframes crsp { 0% { transform: translateY(0) rotate(45deg); opacity: 0; } 10% { opacity: .9; } 100% { transform: translateY(-90vh) rotate(45deg); opacity: 0; } }
        .cr-play { animation: crpulse 1.8s ease-in-out infinite; }
        @keyframes crpulse { 0%,100% { filter: brightness(1); } 50% { filter: brightness(1.12); } }
        .cr-tip { animation: crfade .6s ease-out; }
        @keyframes crfade { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; } }
        .cr-dots::after { content: ""; animation: crdots 1.4s steps(4) infinite; }
        @keyframes crdots { 0% { content: ""; } 25% { content: "."; } 50% { content: ".."; } 75% { content: "..."; } }
      `}</style>
    </div>
  );
}
