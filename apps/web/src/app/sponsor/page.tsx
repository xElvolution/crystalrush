'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Megaphone,
  Users,
  Clock,
  Gem,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import type { SponsorCave } from '@crystalrush/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000';

export default function SponsorPortalPage() {
  const [caves, setCaves] = useState<SponsorCave[]>([]);
  const [fiberMode, setFiberMode] = useState<'live_fnn' | 'simulator'>('simulator');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Create cave form
  const [brandName, setBrandName] = useState('CKB Builders DAO');
  const [bannerMessage, setBannerMessage] = useState('MINE FREE RUSD IN OUR CAVE');
  const [accentColor, setAccentColor] = useState('#38bdf8');
  const [asset, setAsset] = useState<'RUSD' | 'CKB'>('RUSD');
  const [totalBudget, setTotalBudget] = useState('50');
  const [rewardPerCrystal, setRewardPerCrystal] = useState('0.5');
  const [durationMinutes, setDurationMinutes] = useState('120');

  const fetchCaves = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/sponsors`);
      if (!res.ok) return;
      const data = await res.json();
      setCaves(data.caves || []);
      if (data.fiberMode) setFiberMode(data.fiberMode);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCaves();
    const timer = setInterval(() => void fetchCaves(), 4000);
    return () => clearInterval(timer);
  }, [fetchCaves]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/sponsors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName,
          bannerMessage,
          accentColor,
          asset,
          totalBudget: Number(totalBudget),
          rewardPerCrystal: Number(rewardPerCrystal),
          durationMinutes: Number(durationMinutes),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Failed to fund Sponsored Cave.');
      } else {
        setStatusMsg(
          `Funded "${data.cave.brandName}" (${data.cave.totalBudget} ${data.cave.asset})! Branded cave banner & crystals are now live in the Crystal Mine.`
        );
        await fetchCaves();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReclaim = async (caveId: string) => {
    const res = await fetch(`${API_BASE}/api/sponsors/${caveId}/reclaim`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setStatusMsg(
        `Reclaimed ${data.refundAmount} ${data.cave.asset} unmined balance back to ${data.cave.brandName} via instant Fiber settlement!`
      );
      await fetchCaves();
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1020] text-slate-100 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rpg-panel rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-slate-200 hover:text-amber-300 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to CrystalRush World
            </Link>
            <span className="px-3 py-1 rounded-full text-[11px] font-mono bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
              {fiberMode === 'live_fnn' ? '● LIVE FNN TESTNET' : '● FIBER SIMULATOR'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-amber-300 font-mono text-xs">
            <Megaphone className="w-4 h-4" />
            <span>B2B / Creator Marketing Primitive on Nervos Fiber</span>
          </div>
        </div>

        {/* Hero */}
        <div className="rpg-panel rounded-2xl p-6 md:p-8 border-amber-500/40">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white flex items-center gap-3">
            <Sparkles className="w-7 h-7 text-amber-400" />
            CrystalRush Sponsor Cave Portal
          </h1>
          <p className="text-sm text-slate-300 mt-2 max-w-3xl">
            Fund a branded cave shaft inside the live multiplayer Crystal Mine with a Nervos Fiber channel pool. Players see your pixel-art banner, mine your branded crystals for instant hold-invoice rewards, and you can reclaim 100% of any unmined remainder balance in one click.
          </p>
        </div>

        {statusMsg && (
          <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-sm text-emerald-200 flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Create & Fund Cave Form */}
          <form onSubmit={handleCreate} className="lg:col-span-5 rpg-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-base">
              <Zap className="w-5 h-5" />
              <span>1. Create &amp; Fund Sponsored Cave</span>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Brand / Project Name</label>
              <input
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Pixel-Art Mine Banner Message</label>
              <input
                type="text"
                required
                value={bannerMessage}
                onChange={(e) => setBannerMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Fiber Asset</label>
                <select
                  value={asset}
                  onChange={(e) => {
                    const next = e.target.value as 'RUSD' | 'CKB';
                    setAsset(next);
                    setTotalBudget(next === 'CKB' ? '500' : '50');
                    setRewardPerCrystal(next === 'CKB' ? '15' : '0.5');
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white font-mono"
                >
                  <option value="RUSD">RUSD (Testnet)</option>
                  <option value="CKB">CKB (Testnet)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Cave Accent Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-9 w-12 rounded bg-slate-900 border border-slate-700 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-slate-300">{accentColor}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Budget ({asset})</label>
                <input
                  type="number"
                  step="any"
                  min={1}
                  required
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Per Crystal</label>
                <input
                  type="number"
                  step="any"
                  min={0.05}
                  required
                  value={rewardPerCrystal}
                  onChange={(e) => setRewardPerCrystal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Duration (m)</label>
                <input
                  type="number"
                  min={5}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 disabled:opacity-50 text-slate-950 font-black text-sm tracking-wide transition"
            >
              {submitting ? 'FUNDING FIBER CHANNEL...' : `FUND SPONSORED CAVE (${totalBudget} ${asset})`}
            </button>
          </form>

          {/* Right: Live Telemetry & Remainder Refund Dashboard */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                2. Live Cave Telemetry &amp; Remainder Refunds ({caves.length})
              </h2>
              <span className="text-[11px] font-mono text-slate-400">Auto-refreshes every 4s</span>
            </div>

            {loading ? (
              <div className="rpg-panel rounded-2xl p-8 text-center text-sm font-mono text-slate-400">
                Loading sponsored caves...
              </div>
            ) : caves.length === 0 ? (
              <div className="rpg-panel rounded-2xl p-8 text-center text-sm font-mono text-slate-400">
                No sponsored caves funded yet. Launch one on the left!
              </div>
            ) : (
              caves.map((cave) => {
                const pctRemaining =
                  cave.totalBudget > 0 ? Math.round((cave.remainingBudget / cave.totalBudget) * 100) : 0;
                return (
                  <div
                    key={cave.id}
                    className="rpg-panel rounded-2xl p-5 space-y-4"
                    style={{ borderColor: cave.status === 'active' ? cave.accentColor : '#334155' }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: cave.accentColor }}
                          />
                          <h3 className="text-lg font-bold text-white">{cave.brandName}</h3>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              cave.status === 'active'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : cave.status === 'refunded'
                                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                  : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {cave.status}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-slate-400 mt-1">
                          Banner: &ldquo;{cave.bannerMessage}&rdquo; · Shaft #{cave.slotIndex + 1} · Channel{' '}
                          {cave.channelId.slice(0, 10)}…
                        </div>
                      </div>

                      {cave.status !== 'refunded' && (
                        <button
                          onClick={() => handleReclaim(cave.id)}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-500/40 text-cyan-300 font-mono font-bold text-xs flex items-center gap-1.5 transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reclaim Unmined ({cave.remainingBudget} {cave.asset})
                        </button>
                      )}
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                        <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                          <Users className="w-3 h-3 text-cyan-400" /> Unique Miners
                        </div>
                        <div className="text-lg font-black font-mono text-white mt-0.5">
                          {cave.metrics.uniqueMiners}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                        <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-400" /> Avg Dwell
                        </div>
                        <div className="text-lg font-black font-mono text-white mt-0.5">
                          {cave.metrics.avgDwellSeconds}s
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                        <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                          <Gem className="w-3 h-3 text-purple-400" /> Distributed
                        </div>
                        <div className="text-lg font-black font-mono text-emerald-300 mt-0.5">
                          {cave.metrics.totalDistributed} {cave.asset}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                        <div className="text-[10px] font-mono text-slate-400">Remaining Pool</div>
                        <div className="text-lg font-black font-mono text-amber-300 mt-0.5">
                          {cave.remainingBudget} {cave.asset}
                        </div>
                      </div>
                    </div>

                    {/* Pool progress bar */}
                    <div>
                      <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                        <span>Fiber Pool Remaining ({pctRemaining}%)</span>
                        <span>
                          {cave.metrics.crystalsMined} crystals mined · {cave.rewardPerCrystal} {cave.asset}/crystal
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                        <div
                          className="h-full transition-all"
                          style={{ width: `${pctRemaining}%`, backgroundColor: cave.accentColor }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
