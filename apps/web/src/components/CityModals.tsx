'use client';

import React, { useState } from 'react';
import { ShoppingBag, Coins, Sparkles, Send, Check, Lock, Backpack } from 'lucide-react';
import {
  BATTLE_PASS_COST_RUSD,
  RESOURCE_SELL_PRICES,
  SKIN_CATALOG,
  SUPERMARKET_CATALOG,
  type ItemId,
  type PlayerState,
  type RemotePlayerSnapshot,
  type SkinId,
} from '@crystalrush/shared';

export type ActiveModal = 'supermarket' | 'market' | 'battlepass' | 'p2p' | 'backpack' | null;

interface Props {
  modal: ActiveModal;
  self: PlayerState;
  remotePlayers: RemotePlayerSnapshot[];
  onClose: () => void;
  onBuyShopItem: (itemId: string) => void;
  onSellResource: (itemId: ItemId, qty: number) => void;
  onSellAll: () => void;
  onUnlockBattlePass: () => void;
  onBuySkin: (skinId: SkinId) => void;
  onSendP2PGold: (toPlayerId: string, amount: number, memo: string) => void;
  onUseBerry: () => void;
}

export function CityModals({
  modal,
  self,
  remotePlayers,
  onClose,
  onBuyShopItem,
  onSellResource,
  onSellAll,
  onUnlockBattlePass,
  onBuySkin,
  onSendP2PGold,
  onUseBerry,
}: Props) {
  const [p2pTarget, setP2pTarget] = useState('');
  const [p2pAmount, setP2pAmount] = useState('10');
  const [p2pMemo, setP2pMemo] = useState('GG!');

  if (!modal) return null;

  const sellableIds: ItemId[] = [
    'copper_ore',
    'quartz_crystal',
    'river_perch',
    'silver_carp',
    'sunwheat',
    'glowberry',
  ];

  const totalSellValue = sellableIds.reduce(
    (sum, id) => sum + (self.inventory[id] || 0) * RESOURCE_SELL_PRICES[id].sellGold,
    0
  );

  const keeperSprite =
    modal === 'supermarket'
      ? '/sprites/ember_smith.png'
      : modal === 'market'
        ? '/sprites/azure_ranger.png'
        : modal === 'battlepass'
          ? '/sprites/golden_baron.png'
          : `/sprites/${self.skin}.png`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-4">
      <div className="sb-modal rounded-xl w-full max-w-2xl max-h-[84vh] flex flex-col overflow-hidden">
        {/* Spellborne-style Centered Title Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={keeperSprite}
              alt="Shopkeeper"
              className="w-10 h-10 rounded-lg border border-zinc-700 object-cover pixelated bg-zinc-900"
            />
            <div>
              <h2 className="font-bold text-sm tracking-wide text-white flex items-center gap-2">
                {modal === 'supermarket' && (
                  <>
                    <ShoppingBag className="w-4 h-4 text-emerald-400" /> City Supermarket — Greater Market
                  </>
                )}
                {modal === 'market' && (
                  <>
                    <Coins className="w-4 h-4 text-amber-400" /> City Market Stall — Sell Resources
                  </>
                )}
                {modal === 'battlepass' && (
                  <>
                    <Sparkles className="w-4 h-4 text-purple-400" /> Crystal Guild — Battle Pass &amp; Outfits
                  </>
                )}
                {modal === 'p2p' && (
                  <>
                    <Send className="w-4 h-4 text-cyan-400" /> Instant P2P Fiber GOLD Transfer
                  </>
                )}
                {modal === 'backpack' && (
                  <>
                    <Backpack className="w-4 h-4 text-amber-300" /> Hunter Backpack &amp; Tools
                  </>
                )}
              </h2>
              <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                Channel: <span className="text-amber-300 font-bold">{self.channel.goldBalance} GOLD</span> ·{' '}
                <span className="text-emerald-400 font-bold">{self.channel.rusdBalance.toFixed(2)} RUSD</span> ·{' '}
                <span className="text-cyan-300">{self.channel.ckbBalance} CKB</span>
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-2.5 flex-1">
          {modal === 'supermarket' &&
            SUPERMARKET_CATALOG.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-zinc-950 border border-zinc-800/90 hover:border-zinc-600 transition"
              >
                <div>
                  <div className="font-semibold text-sm text-zinc-100">{item.name}</div>
                  <div className="text-xs text-zinc-400 mt-0.5">{item.description}</div>
                </div>
                <button
                  onClick={() => onBuyShopItem(item.id)}
                  disabled={self.channel.goldBalance < item.costGold}
                  className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-black font-bold text-xs font-mono shrink-0 transition"
                >
                  {item.costGold} GOLD
                </button>
              </div>
            ))}

          {modal === 'market' && (
            <>
              <div className="flex items-center justify-between p-3.5 rounded-lg bg-zinc-950 border border-amber-500/30">
                <div>
                  <div className="text-sm font-semibold text-amber-200">Instant Fiber Market Settlement</div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Sell all harvested ores, fish, and crops directly into your GOLD UDT channel.
                  </div>
                </div>
                <button
                  onClick={onSellAll}
                  disabled={totalSellValue <= 0}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-black font-bold text-xs font-mono shrink-0"
                >
                  SELL ALL (+{totalSellValue} GOLD)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {sellableIds.map((id) => {
                  const meta = RESOURCE_SELL_PRICES[id];
                  const qty = self.inventory[id] || 0;
                  return (
                    <div
                      key={id}
                      className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-sm font-medium text-zinc-100">
                          {meta.icon} {meta.name}
                        </div>
                        <div className="text-xs font-mono text-zinc-400">
                          x{qty} · {meta.sellGold} GOLD ea
                        </div>
                      </div>
                      <button
                        onClick={() => onSellResource(id, qty)}
                        disabled={qty <= 0}
                        className="px-2.5 py-1.5 rounded-md bg-zinc-900 hover:bg-amber-400 hover:text-black border border-zinc-700 disabled:opacity-30 text-xs font-mono font-bold text-amber-300 transition"
                      >
                        Sell
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {modal === 'battlepass' && (
            <>
              <div className="p-4 rounded-lg bg-zinc-950 border border-purple-500/40 flex items-center justify-between gap-4">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-purple-400">
                    Season 1 · Native Fiber RUSD
                  </div>
                  <div className="text-sm font-bold text-white mt-0.5">CrystalRush Season Battle Pass</div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Unlocks glowing Fiber tool auras + exclusive Void Hunter &amp; Fiber Baron character skins.
                  </div>
                </div>
                {self.battlePassUnlocked ? (
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0">
                    <Check className="w-4 h-4" /> ACTIVE
                  </span>
                ) : (
                  <button
                    onClick={onUnlockBattlePass}
                    disabled={self.channel.rusdBalance < BATTLE_PASS_COST_RUSD}
                    className="px-4 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 disabled:opacity-35 text-white font-bold text-xs font-mono shrink-0"
                  >
                    UNLOCK ({BATTLE_PASS_COST_RUSD} RUSD)
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SKIN_CATALOG.map((skin) => {
                  const isEquipped = self.skin === skin.id;
                  const lockedByBP = Boolean(skin.requiresBattlePass && !self.battlePassUnlocked);
                  return (
                    <div
                      key={skin.id}
                      className={`p-3 rounded-lg border flex items-center gap-3 ${
                        isEquipped ? 'bg-zinc-900 border-purple-400' : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                        <img
                        src={`/sprites/${skin.id}.png`}
                        alt={skin.name}
                        className="w-12 h-12 rounded-md border border-zinc-700 object-contain p-1 pixelated bg-zinc-900 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-white truncate">{skin.name}</div>
                        <div className="text-[11px] text-zinc-400 line-clamp-2">{skin.description}</div>
                        <button
                          onClick={() => onBuySkin(skin.id)}
                          disabled={lockedByBP || isEquipped}
                          className="mt-2 px-2.5 py-1 rounded bg-zinc-900 hover:bg-purple-500 border border-zinc-700 disabled:opacity-45 text-[11px] font-mono font-bold text-purple-200 hover:text-white flex items-center gap-1"
                        >
                          {lockedByBP && <Lock className="w-3 h-3" />}
                          {isEquipped
                            ? 'EQUIPPED'
                            : skin.costRusd === 0
                              ? 'EQUIP'
                              : `UNLOCK (${skin.costRusd} RUSD)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {modal === 'backpack' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                {(['pickaxe', 'rod', 'rake'] as const).map((k) => {
                  const t = self.tools[k];
                  return (
                    <div key={k} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                      <div className="text-[10px] font-mono uppercase text-zinc-500">{k}</div>
                      <div className="text-sm font-bold text-white mt-0.5">{t ? t.name : 'Not Owned'}</div>
                      {t ? (
                        <div className="mt-2">
                          <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className={t.durability <= 0 ? 'bg-rose-500 h-full' : 'bg-emerald-400 h-full'}
                              style={{ width: `${(t.durability / t.maxDurability) * 100}%` }}
                            />
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 mt-1">
                            Durability: {t.durability}/{t.maxDurability}
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-400 mt-1">Talk to Quartermaster Briggs</div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {(Object.keys(RESOURCE_SELL_PRICES) as ItemId[]).map((id) => {
                  const meta = RESOURCE_SELL_PRICES[id];
                  const qty = self.inventory[id];
                  return (
                    <div key={id} className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-center">
                      <div className="text-xl">{meta.icon}</div>
                      <div className="text-xs font-medium text-zinc-200 mt-1 truncate">{meta.name}</div>
                      <div className="text-xs font-mono text-amber-300 font-bold">x{qty}</div>
                    </div>
                  );
                })}
              </div>

              {self.inventory.stamina_berry > 0 && (
                <button
                  onClick={onUseBerry}
                  className="w-full py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono text-emerald-300"
                >
                  🍓 Eat Stamina Berry (+40 Stamina · {self.inventory.stamina_berry} left)
                </button>
              )}
            </div>
          )}

          {modal === 'p2p' && (
            <div className="space-y-3">
              {remotePlayers.length === 0 ? (
                <div className="p-4 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-400">
                  No other players online right now. Open CrystalRush in a second browser tab to test live multiplayer avatars and instant P2P Fiber GOLD transfers!
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-mono text-zinc-400 mb-1">Recipient Player</label>
                    <select
                      value={p2pTarget || remotePlayers[0]?.id || ''}
                      onChange={(e) => setP2pTarget(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-sm text-white"
                    >
                      {remotePlayers.map((rp) => (
                        <option key={rp.id} value={rp.id}>
                          {rp.name} ({rp.zone.toUpperCase()})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-mono text-zinc-400 mb-1">Amount (GOLD)</label>
                      <input
                        type="number"
                        min={1}
                        value={p2pAmount}
                        onChange={(e) => setP2pAmount(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-sm text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-zinc-400 mb-1">Memo</label>
                      <input
                        type="text"
                        value={p2pMemo}
                        onChange={(e) => setP2pMemo(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-sm text-white"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const targetId = p2pTarget || remotePlayers[0]?.id;
                      if (targetId) {
                        onSendP2PGold(targetId, Number(p2pAmount) || 1, p2pMemo);
                        onClose();
                      }
                    }}
                    className="w-full py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-sm"
                  >
                    Send Instant Fiber GOLD
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Spellborne-style Footer with crisp white [Esc] Close button */}
        <div className="px-5 py-3 border-t border-zinc-800/90 flex justify-end bg-zinc-950">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs flex items-center gap-2 transition"
          >
            <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-white text-[10px] font-mono">Esc</span>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
