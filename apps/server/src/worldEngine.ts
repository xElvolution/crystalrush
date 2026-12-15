import crypto from 'node:crypto';
export interface SocketLike {
  readyState: number;
  OPEN: number;
  send(data: string): void;
  on(event: 'message', listener: (raw: Buffer | ArrayBuffer | Buffer[] | string) => void): void;
  on(event: 'close', listener: () => void): void;
}
import {
  BATTLE_PASS_COST_RUSD,
  CITY_SPAWN_TILE,
  createInitialFarmPlots,
  createInitialResourceNodes,
  getZoneAt,
  HOLD_INVOICE_TTL_MS,
  RESOURCE_SELL_PRICES,
  SKIN_CATALOG,
  SPONSOR_CAVE_SLOTS,
  STARTER_GOLD_REWARD,
  STARTER_TOOL_DURABILITY,
  SUPERMARKET_CATALOG,
  TILE_SIZE,
  VOID_GEODE_REWARD_RUSD,
  type ClientMessage,
  type FarmPlot,
  type FiberPaymentEvent,
  type HoldInvoiceLock,
  type ItemId,
  type PlayerState,
  type RemotePlayerSnapshot,
  type ResourceNode,
  type ServerMessage,
  type SkinId,
  type SponsorCave,
  type ToolType,
} from '@crystalrush/shared';
import { FiberClient } from './fiberClient.js';

interface ConnectedPlayer {
  state: PlayerState;
  socket: SocketLike;
  unlockedSkins: Set<SkinId>;
  sponsorCaveEnteredAt?: number;
}

interface SponsorCaveInternal {
  cave: SponsorCave;
  uniqueMinerIds: Set<string>;
}

const ADJECTIVES = ['Swift', 'Amber', 'Pixel', 'Crystal', 'Fiber', 'Cobalt', 'Sunny', 'Mossy'];
const NOUNS = ['Miner', 'Ranger', 'Fox', 'Spark', 'Scout', 'Fisher', 'Knight', 'Tiller'];

export class WorldEngine {
  private players = new Map<string, ConnectedPlayer>();
  private nodes = new Map<string, ResourceNode>();
  private farmPlots = new Map<string, FarmPlot>();
  private sponsorCaves = new Map<string, SponsorCaveInternal>();
  private recentPayments: FiberPaymentEvent[] = [];
  private tickTimer?: NodeJS.Timeout;

  constructor(public readonly fiber: FiberClient) {
    for (const node of createInitialResourceNodes()) {
      this.nodes.set(node.id, node);
    }
    for (const plot of createInitialFarmPlots()) {
      this.farmPlots.set(plot.id, plot);
    }
    // Seed one live demo Sponsored Cave so judges see a branded shaft immediately
    void this.seedInitialSponsorCave();
    this.startLoop();
  }

  private async seedInitialSponsorCave() {
    await this.createSponsorCave({
      brandName: 'Nervos Fiber Guild',
      bannerMessage: 'MINE INSTANT RUSD CRYSTALS',
      accentColor: '#10b981',
      asset: 'RUSD',
      totalBudget: 25,
      rewardPerCrystal: 0.35,
      durationMinutes: 180,
    });
  }

  private startLoop() {
    this.tickTimer = setInterval(() => {
      const now = Date.now();

      // 1. Respawn depleted resource nodes
      for (const node of this.nodes.values()) {
        if (node.depletedUntil > 0 && now >= node.depletedUntil) {
          node.depletedUntil = 0;
          node.hp = node.maxHp;
          this.broadcast({ type: 'node_update', node });
        }
      }

      // 2. Grow watered farm crops
      for (const plot of this.farmPlots.values()) {
        if (plot.stage === 'watered' && plot.readyAt > 0 && now >= plot.readyAt) {
          plot.stage = 'ready';
          plot.readyAt = 0;
          this.broadcast({ type: 'farm_update', plot });
        }
      }

      // 3. Expire timed-out hold invoices & regenerate player stamina slowly in City
      for (const conn of this.players.values()) {
        let changed = false;
        if (conn.state.zone === 'city' && conn.state.stamina < conn.state.maxStamina) {
          conn.state.stamina = Math.min(conn.state.maxStamina, conn.state.stamina + 2);
          changed = true;
        }
        const expired = conn.state.activeHolds.filter((h) => h.status === 'locked' && now >= h.expiresAt);
        if (expired.length > 0) {
          for (const hold of expired) {
            void this.cancelSingleHold(conn, hold, 'Hold invoice timed out');
          }
          changed = true;
        }
        if (changed) {
          this.send(conn.socket, { type: 'self_update', self: conn.state });
        }
      }

      // 4. Mark expired sponsor campaigns
      let cavesChanged = false;
      for (const entry of this.sponsorCaves.values()) {
        if (entry.cave.status === 'active' && now >= entry.cave.expiresAt) {
          entry.cave.status = 'ended';
          cavesChanged = true;
        }
      }
      if (cavesChanged) {
        this.broadcastSponsorCaves();
      }
    }, 1000);
  }

  destroy() {
    if (this.tickTimer) clearInterval(this.tickTimer);
  }

  private send(socket: SocketLike, msg: ServerMessage) {
    if (socket.readyState === socket.OPEN) {
      socket.send(JSON.stringify(msg));
    }
  }

  private broadcast(msg: ServerMessage, excludeId?: string) {
    const raw = JSON.stringify(msg);
    for (const [id, conn] of this.players.entries()) {
      if (id === excludeId) continue;
      if (conn.socket.readyState === conn.socket.OPEN) {
        conn.socket.send(raw);
      }
    }
  }

  private recordPayment(payment: FiberPaymentEvent) {
    this.recentPayments.unshift(payment);
    if (this.recentPayments.length > 40) {
      this.recentPayments.length = 40;
    }
    this.broadcast({ type: 'fiber_payment', payment });
  }

  private toRemoteSnapshot(p: PlayerState): RemotePlayerSnapshot {
    return {
      id: p.id,
      name: p.name,
      x: p.x,
      y: p.y,
      dir: p.dir,
      zone: p.zone,
      skin: p.skin,
      equippedTool: p.equippedTool,
      hasHoldLock: p.activeHolds.some((h) => h.status === 'locked'),
      battlePassUnlocked: p.battlePassUnlocked,
      activeAction: p.activeAction,
    };
  }

  getSponsorCaves(): SponsorCave[] {
    return Array.from(this.sponsorCaves.values()).map((e) => e.cave);
  }

  getRecentPayments(): FiberPaymentEvent[] {
    return this.recentPayments;
  }

  private broadcastSponsorCaves() {
    this.broadcast({ type: 'sponsor_caves_update', caves: this.getSponsorCaves() });
  }

  async createSponsorCave(input: {
    brandName: string;
    bannerMessage: string;
    accentColor: string;
    asset: 'CKB' | 'RUSD';
    totalBudget: number;
    rewardPerCrystal?: number;
    durationMinutes?: number;
  }): Promise<SponsorCave> {
    const usedSlots = new Set(
      Array.from(this.sponsorCaves.values())
        .filter((e) => e.cave.status === 'active')
        .map((e) => e.cave.slotIndex)
    );
    const availableSlot = SPONSOR_CAVE_SLOTS.find((s) => !usedSlots.has(s.slotIndex)) || SPONSOR_CAVE_SLOTS[0];

    // If reusing slot, mark old cave ended
    for (const entry of this.sponsorCaves.values()) {
      if (entry.cave.slotIndex === availableSlot.slotIndex && entry.cave.status === 'active') {
        entry.cave.status = 'ended';
      }
    }

    const caveId = 'cave_' + crypto.randomBytes(4).toString('hex');
    const channelId = '0x' + crypto.randomBytes(16).toString('hex');
    const durationMs = Math.max(5, input.durationMinutes || 60) * 60_000;
    const rewardPerCrystal =
      input.rewardPerCrystal ?? (input.asset === 'CKB' ? 10 : 0.35);

    const cave: SponsorCave = {
      id: caveId,
      brandName: input.brandName.trim().slice(0, 28) || 'Sponsor Cave',
      bannerMessage: input.bannerMessage.trim().slice(0, 42) || 'MINE BRANDED REWARDS',
      accentColor: input.accentColor || '#10b981',
      asset: input.asset,
      totalBudget: Number(input.totalBudget),
      remainingBudget: Number(input.totalBudget),
      rewardPerCrystal,
      slotIndex: availableSlot.slotIndex,
      createdAt: Date.now(),
      expiresAt: Date.now() + durationMs,
      status: 'active',
      channelId,
      metrics: {
        uniqueMiners: 0,
        totalVisits: 0,
        totalDwellMs: 0,
        avgDwellSeconds: 0,
        crystalsMined: 0,
        totalDistributed: 0,
      },
    };

    this.sponsorCaves.set(caveId, { cave, uniqueMinerIds: new Set() });

    // Remove existing crystal nodes in that slot and spawn branded crystals
    for (const [nodeId, node] of this.nodes.entries()) {
      if (node.kind === 'sponsored_crystal' && availableSlot.crystalTiles.some((t) => t.tx === node.tx && t.ty === node.ty)) {
        this.nodes.delete(nodeId);
      }
    }

    for (let i = 0; i < availableSlot.crystalTiles.length; i++) {
      const tile = availableSlot.crystalTiles[i];
      const node: ResourceNode = {
        id: `sp_${caveId}_${i}`,
        kind: 'sponsored_crystal',
        tx: tile.tx,
        ty: tile.ty,
        hp: 4,
        maxHp: 4,
        depletedUntil: 0,
        sponsorCaveId: caveId,
        accentColor: cave.accentColor,
        rewardAmount: cave.rewardPerCrystal,
      };
      this.nodes.set(node.id, node);
      this.broadcast({ type: 'node_update', node });
    }

    const payment = await this.fiber.executeInstantPayment({
      from: cave.brandName,
      to: `Sponsor Pool (${caveId})`,
      amount: cave.totalBudget,
      asset: cave.asset,
      kind: 'sponsor_fund',
      label: `Funded Sponsored Cave "${cave.brandName}"`,
    });
    this.recordPayment(payment);
    this.broadcastSponsorCaves();
    return cave;
  }

  async reclaimSponsorCave(caveId: string): Promise<{ cave: SponsorCave; refundAmount: number } | null> {
    const entry = this.sponsorCaves.get(caveId);
    if (!entry) return null;
    const { cave } = entry;
    if (cave.status === 'refunded') {
      return { cave, refundAmount: 0 };
    }
    const refundAmount = Number(Math.max(0, cave.remainingBudget).toFixed(4));
    cave.remainingBudget = 0;
    cave.status = 'refunded';

    if (refundAmount > 0) {
      const payment = await this.fiber.executeInstantPayment({
        from: `Sponsor Pool (${caveId})`,
        to: cave.brandName,
        amount: refundAmount,
        asset: cave.asset,
        kind: 'sponsor_refund',
        label: `Reclaimed unmined balance for "${cave.brandName}"`,
      });
      this.recordPayment(payment);
    }
    this.broadcastSponsorCaves();
    return { cave, refundAmount };
  }

  async handleConnect(socket: SocketLike) {
    const playerId = crypto.randomUUID();
    const randomName = `${ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]}${NOUNS[Math.floor(Math.random() * NOUNS.length)]}${Math.floor(10 + Math.random() * 89)}`;

    const { channel, event } = await this.fiber.provisionVisitorChannel(playerId, randomName);

    const spawnX = (CITY_SPAWN_TILE.tx + (Math.random() * 2 - 1)) * TILE_SIZE;
    const spawnY = (CITY_SPAWN_TILE.ty + (Math.random() * 2 - 1)) * TILE_SIZE;

    const state: PlayerState = {
      id: playerId,
      name: randomName,
      x: Math.round(spawnX),
      y: Math.round(spawnY),
      dir: 'down',
      zone: 'city',
      skin: 'default',
      battlePassUnlocked: false,
      stamina: 100,
      maxStamina: 100,
      equippedTool: 'pickaxe',
      tools: {}, // Granted by Quartermaster in starter quest (or bought at Supermarket)
      inventory: {
        copper_ore: 0,
        quartz_crystal: 0,
        river_perch: 0,
        silver_carp: 0,
        sunwheat: 0,
        glowberry: 0,
        seeds: 3,
        stamina_berry: 2,
      },
      questStage: 'talk_mayor',
      channel,
      activeHolds: [],
    };

    const conn: ConnectedPlayer = {
      state,
      socket,
      unlockedSkins: new Set<SkinId>(['default']),
    };
    this.players.set(playerId, conn);

    this.recordPayment(event);

    this.send(socket, {
      type: 'welcome',
      snapshot: {
        self: state,
        players: Array.from(this.players.values())
          .filter((p) => p.state.id !== playerId)
          .map((p) => this.toRemoteSnapshot(p.state)),
        nodes: Array.from(this.nodes.values()),
        farmPlots: Array.from(this.farmPlots.values()),
        sponsorCaves: this.getSponsorCaves(),
        recentPayments: this.recentPayments,
        fiberMode: this.fiber.mode,
        fnnNodeInfo: this.fiber.getNodeSummary(),
      },
    });

    this.broadcast({ type: 'player_joined', player: this.toRemoteSnapshot(state) }, playerId);

    socket.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as ClientMessage;
        void this.handleMessage(playerId, msg);
      } catch {
        // ignore malformed frames
      }
    });

    socket.on('close', () => {
      void this.handleDisconnect(playerId);
    });
  }

  private async handleDisconnect(playerId: string) {
    const conn = this.players.get(playerId);
    if (!conn) return;

    // Close out dwell time if inside sponsor cave
    this.updateSponsorCaveDwell(conn, undefined);

    // Cancel any unsettled Hold Invoices on disconnect
    const locked = conn.state.activeHolds.filter((h) => h.status === 'locked');
    for (const hold of locked) {
      await this.cancelSingleHold(conn, hold, 'Player disconnected');
    }

    this.players.delete(playerId);
    this.broadcast({ type: 'player_left', playerId });
  }

  private updateSponsorCaveDwell(conn: ConnectedPlayer, newCaveId: string | undefined) {
    const prevCaveId = conn.state.currentSponsorCaveId;
    if (prevCaveId === newCaveId) return;

    const now = Date.now();
    if (prevCaveId && conn.sponsorCaveEnteredAt) {
      const entry = this.sponsorCaves.get(prevCaveId);
      if (entry) {
        const dwell = Math.max(500, now - conn.sponsorCaveEnteredAt);
        entry.cave.metrics.totalDwellMs += dwell;
        entry.cave.metrics.avgDwellSeconds = Number(
          (entry.cave.metrics.totalDwellMs / Math.max(1, entry.cave.metrics.totalVisits) / 1000).toFixed(1)
        );
        this.broadcastSponsorCaves();
      }
    }

    conn.state.currentSponsorCaveId = newCaveId;
    if (newCaveId) {
      conn.sponsorCaveEnteredAt = now;
      const entry = this.sponsorCaves.get(newCaveId);
      if (entry) {
        entry.cave.metrics.totalVisits += 1;
        entry.uniqueMinerIds.add(conn.state.id);
        entry.cave.metrics.uniqueMiners = entry.uniqueMinerIds.size;
        this.broadcastSponsorCaves();
      }
    } else {
      conn.sponsorCaveEnteredAt = undefined;
    }
  }

  private findNearbySponsorCave(tx: number, ty: number): string | undefined {
    for (const entry of this.sponsorCaves.values()) {
      if (entry.cave.status !== 'active') continue;
      const slot = SPONSOR_CAVE_SLOTS[entry.cave.slotIndex];
      if (!slot) continue;
      if (Math.hypot(tx - slot.entranceTx, ty - slot.entranceTy) <= 4.2) {
        return entry.cave.id;
      }
    }
    return undefined;
  }

  private async settleAllLockedHolds(conn: ConnectedPlayer) {
    const locked = conn.state.activeHolds.filter((h) => h.status === 'locked');
    if (locked.length === 0) return;

    for (const hold of locked) {
      hold.status = 'settled';
      const event = await this.fiber.settleHoldInvoice({
        paymentHash: hold.paymentHash,
        playerName: conn.state.name,
        amount: hold.amount,
        asset: hold.asset,
        label:
          hold.source === 'sponsored_crystal'
            ? `Settled ${hold.sponsorName || 'Sponsor'} Cave Hold Invoice`
            : 'Settled Volatile Void Geode Hold Invoice',
      });
      this.recordPayment(event);

      if (hold.asset === 'RUSD') {
        conn.state.channel.rusdBalance = Number((conn.state.channel.rusdBalance + hold.amount).toFixed(4));
      } else {
        conn.state.channel.ckbBalance = Number((conn.state.channel.ckbBalance + hold.amount).toFixed(4));
      }

      this.broadcast({
        type: 'floating_text',
        feedback: {
          id: crypto.randomUUID(),
          x: conn.state.x,
          y: conn.state.y - 24,
          text: `+${hold.amount} ${hold.asset} [SETTLED]`,
          color: '#34d399',
        },
      });
    }

    conn.state.activeHolds = conn.state.activeHolds.filter((h) => h.status === 'locked');
    this.send(conn.socket, {
      type: 'toast',
      level: 'success',
      message: `City Gate reached! ${locked.length} Fiber Hold Invoice(s) settled instantly.`,
    });
    this.send(conn.socket, { type: 'self_update', self: conn.state });
  }

  private async cancelSingleHold(conn: ConnectedPlayer, hold: HoldInvoiceLock, reason: string) {
    if (hold.status !== 'locked') return;
    hold.status = 'cancelled';

    // Return sponsored budget if it was a sponsor crystal
    if (hold.sponsorCaveId) {
      const entry = this.sponsorCaves.get(hold.sponsorCaveId);
      if (entry && entry.cave.status === 'active') {
        entry.cave.remainingBudget = Number((entry.cave.remainingBudget + hold.amount).toFixed(4));
        entry.cave.metrics.totalDistributed = Number(
          Math.max(0, entry.cave.metrics.totalDistributed - hold.amount).toFixed(4)
        );
        this.broadcastSponsorCaves();
      }
    }

    const event = await this.fiber.cancelHoldInvoice({
      paymentHash: hold.paymentHash,
      playerName: conn.state.name,
      amount: hold.amount,
      asset: hold.asset,
      reason,
    });
    this.recordPayment(event);

    conn.state.activeHolds = conn.state.activeHolds.filter((h) => h.status === 'locked');
    this.send(conn.socket, {
      type: 'toast',
      level: 'warning',
      message: `Hold Invoice cancelled (${reason}) — ${hold.amount} ${hold.asset} returned to vault.`,
    });
    this.send(conn.socket, { type: 'self_update', self: conn.state });
  }

  private async handleMessage(playerId: string, msg: ClientMessage) {
    const conn = this.players.get(playerId);
    if (!conn) return;
    const p = conn.state;

    switch (msg.type) {
      case 'join': {
        if (msg.name && msg.name.trim()) {
          p.name = msg.name.trim().slice(0, 18);
          this.send(conn.socket, { type: 'self_update', self: p });
        }
        return;
      }

      case 'move': {
        p.x = msg.x;
        p.y = msg.y;
        p.dir = msg.dir;
        const tx = Math.floor(p.x / TILE_SIZE);
        const ty = Math.floor(p.y / TILE_SIZE);
        const prevZone = p.zone;
        const newZone = getZoneAt(tx, ty);
        p.zone = newZone;

        // Track Sponsor Cave dwell time
        this.updateSponsorCaveDwell(conn, newZone === 'mine' ? this.findNearbySponsorCave(tx, ty) : undefined);

        // Settle Fiber Hold Invoices the moment the player walks across the City Gate threshold!
        if (newZone === 'city' && prevZone !== 'city' && p.activeHolds.some((h) => h.status === 'locked')) {
          await this.settleAllLockedHolds(conn);
        }

        this.broadcast(
          {
            type: 'player_moved',
            playerId: p.id,
            x: p.x,
            y: p.y,
            dir: p.dir,
            zone: p.zone,
            equippedTool: p.equippedTool,
            hasHoldLock: p.activeHolds.some((h) => h.status === 'locked'),
            skin: p.skin,
            battlePassUnlocked: p.battlePassUnlocked,
          },
          p.id
        );
        return;
      }

      case 'equip_tool': {
        p.equippedTool = msg.tool;
        this.send(conn.socket, { type: 'self_update', self: p });
        return;
      }

      case 'interact_npc': {
        await this.handleNpcInteract(conn, msg.npcId);
        return;
      }

      case 'swing_tool': {
        await this.handleSwingTool(conn, msg.targetTx, msg.targetTy);
        return;
      }

      case 'fish_catch': {
        await this.handleFishCatch(conn, msg.nodeId, msg.success, msg.perfect);
        return;
      }

      case 'interact_farm': {
        await this.handleFarmInteract(conn, msg.plotId);
        return;
      }

      case 'buy_shop_item': {
        await this.handleShopBuy(conn, msg.itemId);
        return;
      }

      case 'sell_resource': {
        await this.handleSellResource(conn, msg.itemId, msg.quantity);
        return;
      }

      case 'sell_all_resources': {
        await this.handleSellAllResources(conn);
        return;
      }

      case 'use_stamina_berry': {
        if (p.inventory.stamina_berry <= 0) return;
        p.inventory.stamina_berry -= 1;
        p.stamina = Math.min(p.maxStamina, p.stamina + 40);
        this.broadcast({
          type: 'floating_text',
          feedback: { id: crypto.randomUUID(), x: p.x, y: p.y - 20, text: '+40 STAMINA', color: '#4ade80' },
        });
        this.send(conn.socket, { type: 'self_update', self: p });
        return;
      }

      case 'unlock_battle_pass': {
        if (p.battlePassUnlocked) return;
        if (p.channel.rusdBalance < BATTLE_PASS_COST_RUSD) {
          this.send(conn.socket, {
            type: 'toast',
            level: 'error',
            message: `Need ${BATTLE_PASS_COST_RUSD} RUSD to unlock Season Battle Pass.`,
          });
          return;
        }
        p.channel.rusdBalance = Number((p.channel.rusdBalance - BATTLE_PASS_COST_RUSD).toFixed(4));
        p.battlePassUnlocked = true;
        // Upgrade equipped tools with glowing aura!
        for (const t of Object.values(p.tools)) {
          if (t) t.glowing = true;
        }
        const payment = await this.fiber.executeInstantPayment({
          from: p.name,
          to: 'CrystalRush Battle Pass',
          amount: BATTLE_PASS_COST_RUSD,
          asset: 'RUSD',
          kind: 'battle_pass',
          label: 'Unlocked Season 1 Battle Pass + Glowing Tools',
        });
        this.recordPayment(payment);
        this.send(conn.socket, {
          type: 'toast',
          level: 'success',
          message: 'Season 1 Battle Pass unlocked! Exclusive skins & glowing tool aura active.',
        });
        this.send(conn.socket, { type: 'self_update', self: p });
        return;
      }

      case 'buy_skin': {
        const skin = SKIN_CATALOG.find((s) => s.id === msg.skinId);
        if (!skin) return;
        if (conn.unlockedSkins.has(skin.id)) {
          p.skin = skin.id;
          this.send(conn.socket, { type: 'self_update', self: p });
          return;
        }
        if (skin.requiresBattlePass && !p.battlePassUnlocked) {
          this.send(conn.socket, {
            type: 'toast',
            level: 'warning',
            message: 'Unlock the Season Battle Pass first to claim this skin!',
          });
          return;
        }
        if (p.channel.rusdBalance < skin.costRusd) {
          this.send(conn.socket, {
            type: 'toast',
            level: 'error',
            message: `Need ${skin.costRusd} RUSD in your Fiber channel.`,
          });
          return;
        }
        p.channel.rusdBalance = Number((p.channel.rusdBalance - skin.costRusd).toFixed(4));
        conn.unlockedSkins.add(skin.id);
        p.skin = skin.id;
        const payment = await this.fiber.executeInstantPayment({
          from: p.name,
          to: 'City Tailor Booth',
          amount: skin.costRusd,
          asset: 'RUSD',
          kind: 'skin_unlock',
          label: `Unlocked 16-bit skin: ${skin.name}`,
        });
        this.recordPayment(payment);
        this.send(conn.socket, { type: 'self_update', self: p });
        return;
      }

      case 'equip_skin': {
        if (conn.unlockedSkins.has(msg.skinId) || msg.skinId === 'default') {
          p.skin = msg.skinId;
          this.send(conn.socket, { type: 'self_update', self: p });
        }
        return;
      }

      case 'p2p_send_gold': {
        const amount = Math.floor(msg.amount);
        if (amount <= 0 || p.channel.goldBalance < amount) {
          this.send(conn.socket, { type: 'toast', level: 'error', message: 'Insufficient GOLD balance for P2P transfer.' });
          return;
        }
        const target = this.players.get(msg.toPlayerId);
        if (!target) {
          this.send(conn.socket, { type: 'toast', level: 'error', message: 'Target player is no longer online.' });
          return;
        }
        p.channel.goldBalance -= amount;
        target.state.channel.goldBalance += amount;
        const payment = await this.fiber.executeInstantPayment({
          from: p.name,
          to: target.state.name,
          amount,
          asset: 'GOLD',
          kind: 'p2p_trade',
          label: msg.memo ? `P2P GOLD: ${msg.memo}` : `P2P GOLD transfer to ${target.state.name}`,
        });
        this.recordPayment(payment);
        this.send(conn.socket, { type: 'self_update', self: p });
        this.send(target.socket, { type: 'self_update', self: target.state });
        this.send(target.socket, {
          type: 'toast',
          level: 'success',
          message: `Received +${amount} GOLD from ${p.name} via instant Fiber P2P!`,
        });
        return;
      }

      case 'simulate_faint': {
        // Lets judges test the Hold-Invoice cancel path on demand (or when stamina hits 0 in Mine)
        const locked = p.activeHolds.filter((h) => h.status === 'locked');
        for (const hold of locked) {
          await this.cancelSingleHold(conn, hold, 'Miner fainted in cavern');
        }
        p.x = CITY_SPAWN_TILE.tx * TILE_SIZE;
        p.y = CITY_SPAWN_TILE.ty * TILE_SIZE;
        p.zone = 'city';
        p.stamina = 60;
        this.send(conn.socket, { type: 'self_update', self: p });
        return;
      }
    }
  }

  private async handleNpcInteract(
    conn: ConnectedPlayer,
    npcId: 'mayor' | 'quartermaster' | 'supermarket' | 'market' | 'battlepass'
  ) {
    const p = conn.state;
    if (npcId === 'mayor') {
      if (p.questStage === 'talk_mayor') {
        p.questStage = 'talk_quartermaster';
        this.send(conn.socket, { type: 'self_update', self: p });
        this.send(conn.socket, {
          type: 'quest_dialog',
          npcName: 'Mayor Kai',
          title: 'Quest: Town Rookie',
          body: 'Welcome to CrystalRush! Your Nervos Fiber channel is already funded and live. Walk over to Quartermaster Briggs on the right side of the plaza to claim your starter Pickaxe, Fishing Rod, Farming Rake, and 50 GOLD!',
          rewardText: 'Next: Speak with Quartermaster Briggs',
        });
      } else if (p.questStage === 'talk_quartermaster') {
        this.send(conn.socket, {
          type: 'quest_dialog',
          npcName: 'Mayor Kai',
          title: 'Quest: Town Rookie',
          body: 'Quartermaster Briggs is just east of me in the town square. Grab your starter tools and 50 GOLD from him!',
        });
      } else {
        this.send(conn.socket, {
          type: 'quest_dialog',
          npcName: 'Mayor Kai',
          title: 'Explore All 4 Zones!',
          body: 'Head East to the Crystal Mine for Copper, Quartz, and Volatile Void Geodes (walk back across the City Gate to settle your Fiber Hold Invoice!), West to the River Lake to fish, or South to the Farm Patch!',
        });
      }
      return;
    }

    if (npcId === 'quartermaster') {
      if (p.questStage === 'talk_mayor' || p.questStage === 'talk_quartermaster') {
        p.questStage = 'gather_first';
        p.tools = {
          pickaxe: {
            type: 'pickaxe',
            name: 'Rusty Pickaxe',
            tier: 1,
            durability: STARTER_TOOL_DURABILITY,
            maxDurability: STARTER_TOOL_DURABILITY,
            glowing: p.battlePassUnlocked,
          },
          rod: {
            type: 'rod',
            name: 'Bamboo Fishing Rod',
            tier: 1,
            durability: STARTER_TOOL_DURABILITY,
            maxDurability: STARTER_TOOL_DURABILITY,
            glowing: p.battlePassUnlocked,
          },
          rake: {
            type: 'rake',
            name: 'Wooden Rake',
            tier: 1,
            durability: STARTER_TOOL_DURABILITY,
            maxDurability: STARTER_TOOL_DURABILITY,
            glowing: p.battlePassUnlocked,
          },
        };
        p.channel.goldBalance += STARTER_GOLD_REWARD;

        const payment = await this.fiber.executeInstantPayment({
          from: 'City Treasury',
          to: p.name,
          amount: STARTER_GOLD_REWARD,
          asset: 'GOLD',
          kind: 'quest_reward',
          label: 'Starter Quest "Town Rookie" reward',
        });
        this.recordPayment(payment);

        this.broadcast({
          type: 'floating_text',
          feedback: {
            id: crypto.randomUUID(),
            x: p.x,
            y: p.y - 24,
            text: `+${STARTER_GOLD_REWARD} GOLD`,
            color: '#fbbf24',
          },
        });

        this.send(conn.socket, { type: 'self_update', self: p });
        this.send(conn.socket, {
          type: 'quest_dialog',
          npcName: 'Quartermaster Briggs',
          title: 'Starter Gear Equipped!',
          body: 'Here is your Rusty Pickaxe, Bamboo Fishing Rod, and Wooden Rake (15/15 durability each), plus 50 GOLD streamed straight to your Fiber channel! Watch your durability — when a tool hits 0, visit the City Supermarket.',
          rewardText: '+50 GOLD UDT + 3 Starter Tools',
        });
      } else {
        this.send(conn.socket, {
          type: 'quest_dialog',
          npcName: 'Quartermaster Briggs',
          title: 'Stay Sharp Out There',
          body: 'Need repairs or stronger Iron/Carbon/Steel tools? Head over to the City Supermarket on the northwest side of town.',
        });
      }
    }
  }

  private async handleSwingTool(conn: ConnectedPlayer, targetTx: number, targetTy: number) {
    const p = conn.state;
    const tool = p.tools[p.equippedTool];

    this.broadcast({
      type: 'player_action',
      playerId: p.id,
      tool: p.equippedTool,
      targetX: targetTx * TILE_SIZE + 16,
      targetY: targetTy * TILE_SIZE + 16,
    });

    if (!tool) {
      this.send(conn.socket, {
        type: 'toast',
        level: 'warning',
        message: 'No tool equipped! Talk to Quartermaster Briggs in the City to get your starter tools.',
      });
      return;
    }
    if (tool.durability <= 0) {
      this.send(conn.socket, {
        type: 'toast',
        level: 'error',
        message: `${tool.name} is broken (0/${tool.maxDurability})! Visit the City Supermarket to repair or upgrade.`,
      });
      return;
    }

    // Find a resource node near targetTx, targetTy
    let targetNode: ResourceNode | undefined;
    for (const node of this.nodes.values()) {
      if (node.depletedUntil > 0) continue;
      if (Math.abs(node.tx - targetTx) <= 1 && Math.abs(node.ty - targetTy) <= 1) {
        if (node.kind !== 'fishing_spot') {
          targetNode = node;
          break;
        }
      }
    }

    if (!targetNode) return;

    if (p.equippedTool !== 'pickaxe') {
      this.send(conn.socket, {
        type: 'toast',
        level: 'info',
        message: 'Equip your Pickaxe (key 1) to mine rocks and crystals!',
      });
      return;
    }

    // Deduct durability & stamina
    tool.durability = Math.max(0, tool.durability - 1);
    p.stamina = Math.max(0, p.stamina - 3);
    const damage = tool.tier >= 2 ? 2 : 1;
    targetNode.hp = Math.max(0, targetNode.hp - damage);

    this.broadcast({
      type: 'floating_text',
      feedback: {
        id: crypto.randomUUID(),
        x: targetNode.tx * TILE_SIZE + 16,
        y: targetNode.ty * TILE_SIZE,
        text: `-${damage}`,
        color: '#f8fafc',
      },
    });

    if (targetNode.hp <= 0) {
      targetNode.depletedUntil = Date.now() + 18_000;
      if (p.questStage === 'gather_first') {
        p.questStage = 'completed';
      }

      if (targetNode.kind === 'copper_rock') {
        p.inventory.copper_ore += 1;
        this.broadcast({
          type: 'floating_text',
          feedback: {
            id: crypto.randomUUID(),
            x: targetNode.tx * TILE_SIZE + 16,
            y: targetNode.ty * TILE_SIZE - 16,
            text: '+1 Copper Ore',
            color: '#fb923c',
          },
        });
      } else if (targetNode.kind === 'quartz_rock') {
        p.inventory.quartz_crystal += 1;
        this.broadcast({
          type: 'floating_text',
          feedback: {
            id: crypto.randomUUID(),
            x: targetNode.tx * TILE_SIZE + 16,
            y: targetNode.ty * TILE_SIZE - 16,
            text: '+1 Quartz Crystal',
            color: '#e2e8f0',
          },
        });
      } else if (targetNode.kind === 'void_geode') {
        const { paymentHash, event } = await this.fiber.createHoldInvoice({
          playerName: p.name,
          amount: VOID_GEODE_REWARD_RUSD,
          asset: 'RUSD',
          label: 'Volatile Void Geode — Hold Invoice Locked',
        });
        this.recordPayment(event);

        const hold: HoldInvoiceLock = {
          id: crypto.randomUUID(),
          paymentHash,
          amount: VOID_GEODE_REWARD_RUSD,
          asset: 'RUSD',
          source: 'void_geode',
          createdAt: Date.now(),
          expiresAt: Date.now() + HOLD_INVOICE_TTL_MS,
          status: 'locked',
        };
        p.activeHolds.push(hold);

        this.broadcast({
          type: 'floating_text',
          feedback: {
            id: crypto.randomUUID(),
            x: targetNode.tx * TILE_SIZE + 16,
            y: targetNode.ty * TILE_SIZE - 20,
            text: `🔒 ${VOID_GEODE_REWARD_RUSD} RUSD HOLD LOCKED`,
            color: '#c084fc',
          },
        });
        this.send(conn.socket, {
          type: 'toast',
          level: 'info',
          message: `Volatile Void Geode extracted! Walk back across the City Gate to settle +${VOID_GEODE_REWARD_RUSD} RUSD.`,
        });
      } else if (targetNode.kind === 'sponsored_crystal' && targetNode.sponsorCaveId) {
        const entry = this.sponsorCaves.get(targetNode.sponsorCaveId);
        if (entry && entry.cave.status === 'active' && entry.cave.remainingBudget >= entry.cave.rewardPerCrystal) {
          const reward = entry.cave.rewardPerCrystal;
          entry.cave.remainingBudget = Number((entry.cave.remainingBudget - reward).toFixed(4));
          entry.cave.metrics.crystalsMined += 1;
          entry.cave.metrics.totalDistributed = Number((entry.cave.metrics.totalDistributed + reward).toFixed(4));

          const { paymentHash, event } = await this.fiber.createHoldInvoice({
            playerName: p.name,
            amount: reward,
            asset: entry.cave.asset,
            label: `${entry.cave.brandName} Crystal — Hold Invoice Locked`,
          });
          this.recordPayment(event);

          p.activeHolds.push({
            id: crypto.randomUUID(),
            paymentHash,
            amount: reward,
            asset: entry.cave.asset,
            source: 'sponsored_crystal',
            sponsorCaveId: entry.cave.id,
            sponsorName: entry.cave.brandName,
            createdAt: Date.now(),
            expiresAt: Date.now() + HOLD_INVOICE_TTL_MS,
            status: 'locked',
          });

          this.broadcastSponsorCaves();
          this.broadcast({
            type: 'floating_text',
            feedback: {
              id: crypto.randomUUID(),
              x: targetNode.tx * TILE_SIZE + 16,
              y: targetNode.ty * TILE_SIZE - 20,
              text: `🔒 ${reward} ${entry.cave.asset} [${entry.cave.brandName}]`,
              color: entry.cave.accentColor,
            },
          });
          this.send(conn.socket, {
            type: 'toast',
            level: 'info',
            message: `Mined ${entry.cave.brandName} crystal! Return to City to settle +${reward} ${entry.cave.asset}.`,
          });
        } else {
          p.inventory.quartz_crystal += 1;
          this.send(conn.socket, {
            type: 'toast',
            level: 'info',
            message: 'Sponsor pool depleted — received +1 Quartz Crystal instead.',
          });
        }
      }
    }

    // Check stamina faint in Mine
    if (p.stamina <= 0 && p.zone === 'mine') {
      const locked = p.activeHolds.filter((h) => h.status === 'locked');
      for (const hold of locked) {
        await this.cancelSingleHold(conn, hold, 'Exhausted stamina in Mine');
      }
      p.x = CITY_SPAWN_TILE.tx * TILE_SIZE;
      p.y = CITY_SPAWN_TILE.ty * TILE_SIZE;
      p.zone = 'city';
      p.stamina = 50;
    }

    this.broadcast({ type: 'node_update', node: targetNode });
    this.send(conn.socket, { type: 'self_update', self: p });
  }

  private async handleFishCatch(conn: ConnectedPlayer, nodeId: string, success: boolean, perfect: boolean) {
    const p = conn.state;
    const rod = p.tools.rod;
    if (!rod || rod.durability <= 0) {
      this.send(conn.socket, {
        type: 'toast',
        level: 'error',
        message: 'Your Fishing Rod is broken or missing! Visit Quartermaster Briggs or the Supermarket.',
      });
      return;
    }

    rod.durability = Math.max(0, rod.durability - 1);
    p.stamina = Math.max(0, p.stamina - 2);

    const node = this.nodes.get(nodeId);
    const fx = node ? node.tx * TILE_SIZE + 16 : p.x;
    const fy = node ? node.ty * TILE_SIZE : p.y - 16;

    if (success) {
      if (p.questStage === 'gather_first') p.questStage = 'completed';
      if (perfect || Math.random() < 0.35) {
        p.inventory.silver_carp += 1;
        this.broadcast({
          type: 'floating_text',
          feedback: { id: crypto.randomUUID(), x: fx, y: fy, text: '+1 Silver Carp!', color: '#38bdf8' },
        });
      } else {
        p.inventory.river_perch += 1;
        this.broadcast({
          type: 'floating_text',
          feedback: { id: crypto.randomUUID(), x: fx, y: fy, text: '+1 River Perch', color: '#7dd3fc' },
        });
      }
    } else {
      this.broadcast({
        type: 'floating_text',
        feedback: { id: crypto.randomUUID(), x: fx, y: fy, text: 'Got away...', color: '#94a3b8' },
      });
    }

    this.send(conn.socket, { type: 'self_update', self: p });
  }

  private async handleFarmInteract(conn: ConnectedPlayer, plotId: string) {
    const p = conn.state;
    const plot = this.farmPlots.get(plotId);
    if (!plot) return;

    const rake = p.tools.rake;
    if (!rake || rake.durability <= 0) {
      this.send(conn.socket, {
        type: 'toast',
        level: 'error',
        message: 'Your Farming Rake is broken or missing! Visit Quartermaster Briggs or the Supermarket.',
      });
      return;
    }

    const px = plot.tx * TILE_SIZE + 16;
    const py = plot.ty * TILE_SIZE;

    if (plot.stage === 'empty') {
      if (p.inventory.seeds <= 0) {
        // Micro-GOLD instant seed purchase right on the farm if out of seeds!
        if (p.channel.goldBalance >= 3) {
          p.channel.goldBalance -= 3;
          const payment = await this.fiber.executeInstantPayment({
            from: p.name,
            to: 'Farm Seed Dispenser',
            amount: 3,
            asset: 'GOLD',
            kind: 'supermarket_buy',
            label: 'Instant micro-GOLD seed purchase',
          });
          this.recordPayment(payment);
        } else {
          this.send(conn.socket, {
            type: 'toast',
            level: 'warning',
            message: 'Out of seeds! Buy a Seed Pack at the City Supermarket.',
          });
          return;
        }
      } else {
        p.inventory.seeds -= 1;
      }

      rake.durability = Math.max(0, rake.durability - 1);
      plot.stage = 'watered';
      plot.crop = Math.random() < 0.4 ? 'glowberry' : 'sunwheat';
      plot.plantedBy = p.id;
      plot.readyAt = Date.now() + 9_000; // Grows in 9 seconds for crisp hackathon pacing!

      this.broadcast({
        type: 'floating_text',
        feedback: { id: crypto.randomUUID(), x: px, y: py, text: 'Planted & Watered!', color: '#4ade80' },
      });
    } else if (plot.stage === 'ready') {
      rake.durability = Math.max(0, rake.durability - 1);
      if (p.questStage === 'gather_first') p.questStage = 'completed';

      if (plot.crop === 'glowberry') {
        p.inventory.glowberry += 1;
        this.broadcast({
          type: 'floating_text',
          feedback: { id: crypto.randomUUID(), x: px, y: py, text: '+1 Glowberry', color: '#a78bfa' },
        });
      } else {
        p.inventory.sunwheat += 1;
        this.broadcast({
          type: 'floating_text',
          feedback: { id: crypto.randomUUID(), x: px, y: py, text: '+1 Sunwheat', color: '#facc15' },
        });
      }
      plot.stage = 'empty';
      plot.readyAt = 0;
    } else {
      const secs = Math.max(1, Math.ceil((plot.readyAt - Date.now()) / 1000));
      this.send(conn.socket, {
        type: 'toast',
        level: 'info',
        message: `Crop is growing — ready to harvest in ~${secs}s!`,
      });
      return;
    }

    this.broadcast({ type: 'farm_update', plot });
    this.send(conn.socket, { type: 'self_update', self: p });
  }

  private async handleShopBuy(conn: ConnectedPlayer, itemId: string) {
    const p = conn.state;
    const item = SUPERMARKET_CATALOG.find((i) => i.id === itemId);
    if (!item) return;

    if (p.channel.goldBalance < item.costGold) {
      this.send(conn.socket, {
        type: 'toast',
        level: 'error',
        message: `Need ${item.costGold} GOLD (you have ${p.channel.goldBalance} GOLD). Sell resources at the Market Stall!`,
      });
      return;
    }

    p.channel.goldBalance -= item.costGold;

    if (item.category === 'repair') {
      for (const tool of Object.values(p.tools)) {
        if (tool) tool.durability = tool.maxDurability;
      }
      // If they didn't have tools yet, grant starter ones
      if (!p.tools.pickaxe) {
        p.tools.pickaxe = { type: 'pickaxe', name: 'Rusty Pickaxe', tier: 1, durability: 15, maxDurability: 15 };
      }
      if (!p.tools.rod) {
        p.tools.rod = { type: 'rod', name: 'Bamboo Fishing Rod', tier: 1, durability: 15, maxDurability: 15 };
      }
      if (!p.tools.rake) {
        p.tools.rake = { type: 'rake', name: 'Wooden Rake', tier: 1, durability: 15, maxDurability: 15 };
      }
    } else if (item.category === 'tool' && item.toolType) {
      p.tools[item.toolType] = {
        type: item.toolType,
        name: item.name,
        tier: item.tier || 2,
        durability: item.durability || 30,
        maxDurability: item.durability || 30,
        glowing: p.battlePassUnlocked,
      };
    } else if (item.category === 'seed') {
      p.inventory.seeds += 5;
    } else if (item.category === 'consumable') {
      p.inventory.stamina_berry += 3;
    }

    const payment = await this.fiber.executeInstantPayment({
      from: p.name,
      to: 'City Supermarket',
      amount: item.costGold,
      asset: 'GOLD',
      kind: item.category === 'repair' ? 'tool_repair' : 'supermarket_buy',
      label: `Supermarket: ${item.name}`,
    });
    this.recordPayment(payment);

    this.broadcast({
      type: 'floating_text',
      feedback: {
        id: crypto.randomUUID(),
        x: p.x,
        y: p.y - 24,
        text: `-${item.costGold} GOLD (${item.name})`,
        color: '#f87171',
      },
    });
    this.send(conn.socket, { type: 'toast', level: 'success', message: `Purchased ${item.name} via instant Fiber GOLD!` });
    this.send(conn.socket, { type: 'self_update', self: p });
  }

  private async handleSellResource(conn: ConnectedPlayer, itemId: ItemId, quantity: number) {
    const p = conn.state;
    const owned = p.inventory[itemId] || 0;
    const qty = Math.min(owned, Math.max(0, Math.floor(quantity)));
    if (qty <= 0) return;

    const meta = RESOURCE_SELL_PRICES[itemId];
    const payout = qty * meta.sellGold;
    p.inventory[itemId] -= qty;
    p.channel.goldBalance += payout;

    const payment = await this.fiber.executeInstantPayment({
      from: 'City Market Stall',
      to: p.name,
      amount: payout,
      asset: 'GOLD',
      kind: 'market_sell',
      label: `Sold ${qty}x ${meta.name}`,
    });
    this.recordPayment(payment);

    this.broadcast({
      type: 'floating_text',
      feedback: {
        id: crypto.randomUUID(),
        x: p.x,
        y: p.y - 24,
        text: `+${payout} GOLD`,
        color: '#fbbf24',
      },
    });
    this.send(conn.socket, { type: 'self_update', self: p });
  }

  private async handleSellAllResources(conn: ConnectedPlayer) {
    const p = conn.state;
    const sellable: ItemId[] = [
      'copper_ore',
      'quartz_crystal',
      'river_perch',
      'silver_carp',
      'sunwheat',
      'glowberry',
    ];
    let totalPayout = 0;
    let totalItems = 0;

    for (const id of sellable) {
      const count = p.inventory[id];
      if (count > 0) {
        totalPayout += count * RESOURCE_SELL_PRICES[id].sellGold;
        totalItems += count;
        p.inventory[id] = 0;
      }
    }
    if (totalItems === 0) {
      this.send(conn.socket, { type: 'toast', level: 'info', message: 'No harvested resources in backpack to sell.' });
      return;
    }

    p.channel.goldBalance += totalPayout;
    const payment = await this.fiber.executeInstantPayment({
      from: 'City Market Stall',
      to: p.name,
      amount: totalPayout,
      asset: 'GOLD',
      kind: 'market_sell',
      label: `Sold ${totalItems} harvested resources`,
    });
    this.recordPayment(payment);

    this.broadcast({
      type: 'floating_text',
      feedback: {
        id: crypto.randomUUID(),
        x: p.x,
        y: p.y - 24,
        text: `+${totalPayout} GOLD [SETTLED]`,
        color: '#fbbf24',
      },
    });
    this.send(conn.socket, { type: 'self_update', self: p });
  }
}
