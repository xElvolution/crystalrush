'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Fish, X } from 'lucide-react';

interface Props {
  nodeId: string;
  rodTier: number;
  onComplete: (success: boolean, perfect: boolean) => void;
  onCancel: () => void;
}

export function FishingMiniGame({ rodTier, onComplete, onCancel }: Props) {
  const [pos, setPos] = useState(50);
  const posRef = useRef(50);
  const dirRef = useRef(1);

  // Wider green catch zone for upgraded Carbon Rod
  const zoneWidth = rodTier >= 2 ? 32 : 24;
  const zoneStart = 50 - zoneWidth / 2;
  const zoneEnd = 50 + zoneWidth / 2;
  const perfectStart = 46;
  const perfectEnd = 54;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const speed = rodTier >= 2 ? 78 : 95; // % per second

    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      let next = posRef.current + dirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      posRef.current = next;
      setPos(next);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [rodTier]);

  const handleReel = () => {
    const p = posRef.current;
    const perfect = p >= perfectStart && p <= perfectEnd;
    const success = p >= zoneStart && p <= zoneEnd;
    onComplete(success, perfect);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
        e.preventDefault();
        handleReel();
      } else if (e.code === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
      <div className="rpg-panel rounded-2xl p-6 w-full max-w-md border-cyan-500/60">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-cyan-300 font-bold">
            <Fish className="w-5 h-5" />
            <span>River Lake - Timed Bobber Catch</span>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 mb-4">
          Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 font-mono">SPACE</kbd> or click{' '}
          <strong>REEL IN</strong> when the bobber hits the cyan zone (gold center = guaranteed Silver Carp!).
        </p>

        <div className="relative h-10 rounded-full bg-slate-900 border-2 border-slate-700 overflow-hidden mb-5">
          {/* Catch zone */}
          <div
            className="absolute top-0 bottom-0 bg-cyan-500/35 border-x border-cyan-400"
            style={{ left: `${zoneStart}%`, width: `${zoneWidth}%` }}
          />
          {/* Perfect zone */}
          <div
            className="absolute top-0 bottom-0 bg-amber-400/50 border-x border-amber-300"
            style={{ left: `${perfectStart}%`, width: `${perfectEnd - perfectStart}%` }}
          />
          {/* Bobber indicator */}
          <div
            className="absolute top-1 bottom-1 w-3 -ml-1.5 rounded-full bg-rose-500 border-2 border-white shadow-[0_0_12px_#f43f5e]"
            style={{ left: `${pos}%` }}
          />
        </div>

        <button
          onClick={handleReel}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 font-bold text-slate-950 tracking-wide transition"
        >
          REEL IN! (SPACE)
        </button>
      </div>
    </div>
  );
}
