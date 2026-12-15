'use client';

import React from 'react';
import { X, Zap, Lock, CheckCircle2, XCircle, Radio } from 'lucide-react';
import type { FiberPaymentEvent } from '@crystalrush/shared';

interface Props {
  open: boolean;
  onClose: () => void;
  payments: FiberPaymentEvent[];
  fiberMode: 'live_fnn' | 'simulator';
  channelId?: string;
}

function truncateHash(hash: string): string {
  if (!hash || hash.length < 14) return hash;
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}

export function LiveFiberFeed({ open, onClose, payments, fiberMode, channelId }: Props) {
  if (!open) return null;

  return (
    <aside className="fixed right-16 top-16 bottom-36 z-40 w-80 sb-modal rounded-xl flex flex-col overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950">
        <div className="flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <div>
            <div className="text-xs font-bold text-zinc-100">Live Fiber Wallet Feed</div>
            <div className="text-[10px] font-mono text-zinc-400 flex items-center gap-1.5">
              <span
                className={`inline-block w-1.5 h-1.5 rounded-full ${
                  fiberMode === 'live_fnn' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {fiberMode === 'live_fnn' ? 'LIVE FNN TESTNET' : 'FIBER SIMULATOR'}
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white"
          title="Close Fiber Feed"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {channelId && (
        <div className="px-3.5 py-1.5 bg-black border-b border-zinc-800/80 text-[10px] font-mono text-zinc-400 flex items-center justify-between">
          <span>Active Channel</span>
          <span className="text-emerald-400">{truncateHash(channelId)}</span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 bg-[#08080a]">
        {payments.length === 0 ? (
          <div className="text-center text-xs text-zinc-500 py-8 font-mono">
            Waiting for Fiber channel events...
          </div>
        ) : (
          payments.map((ev) => {
            const isHoldLock = ev.kind === 'hold_lock';
            const isHoldSettle = ev.kind === 'hold_settle';
            const isHoldCancel = ev.kind === 'hold_cancel';

            const assetColor =
              ev.asset === 'GOLD'
                ? 'text-amber-300 bg-amber-500/10 border-amber-500/30'
                : ev.asset === 'RUSD'
                  ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
                  : 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30';

            return (
              <div
                key={ev.id}
                className={`rounded-lg p-2.5 border text-xs ${
                  isHoldSettle
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : isHoldLock
                      ? 'bg-purple-950/30 border-purple-500/40'
                      : isHoldCancel
                        ? 'bg-rose-950/30 border-rose-500/40'
                        : 'bg-zinc-950 border-zinc-800/90'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="font-medium text-zinc-100 truncate flex items-center gap-1.5">
                    {isHoldLock && <Lock className="w-3 h-3 text-purple-400 shrink-0" />}
                    {isHoldSettle && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
                    {isHoldCancel && <XCircle className="w-3 h-3 text-rose-400 shrink-0" />}
                    {!isHoldLock && !isHoldSettle && !isHoldCancel && (
                      <Zap className="w-3 h-3 text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">{ev.label}</span>
                  </span>
                  <span className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold shrink-0 ${assetColor}`}>
                    {ev.amount} {ev.asset}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                  <span className="truncate max-w-[170px]">
                    {ev.from} → {ev.to}
                  </span>
                  <span className="text-emerald-400 shrink-0">{ev.latencyMs}ms</span>
                </div>

                <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-zinc-500">
                  <span>{truncateHash(ev.paymentHash)}</span>
                  <span>{new Date(ev.timestamp).toLocaleTimeString([], { hour12: false })}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
