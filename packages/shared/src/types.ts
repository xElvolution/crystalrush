export type ZoneId = 'city' | 'mine' | 'lake' | 'farm';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type ToolType = 'pickaxe' | 'rod' | 'rake';

export type AssetType = 'GOLD' | 'RUSD' | 'CKB';

export type SkinId = 'default' | 'azure_ranger' | 'ember_smith' | 'void_hunter' | 'golden_baron';

export type QuestStage = 'talk_mayor' | 'talk_quartermaster' | 'gather_first' | 'completed';

export interface ToolState {
  type: ToolType;
  name: string;
  tier: number;
  durability: number;
  maxDurability: number;
  glowing?: boolean;
}

export interface InventoryCounts {
  copper_ore: number;
  quartz_crystal: number;
  river_perch: number;
  silver_carp: number;
  sunwheat: number;
  glowberry: number;
  seeds: number;
  stamina_berry: number;
}

export type ItemId = keyof InventoryCounts;

export interface HoldInvoiceLock {
  id: string;
  paymentHash: string;
  amount: number;
  asset: 'RUSD' | 'CKB';
  source: 'void_geode' | 'sponsored_crystal';
  sponsorCaveId?: string;
  sponsorName?: string;
  createdAt: number;
  expiresAt: number;
  status: 'locked' | 'settled' | 'cancelled';
}

export interface PlayerChannelInfo {
  channelId: string;
  peerId: string;
  mode: 'live_fnn' | 'simulator';
  goldBalance: number;
  rusdBalance: number;
  ckbBalance: number;
  fundedAt: number;
}

export interface PlayerState {
  id: string;
  name: string;
  x: number; // pixel coordinates in world space (tile * 32)
  y: number;
  dir: Direction;
  zone: ZoneId;
  skin: SkinId;
  battlePassUnlocked: boolean;
  stamina: number;
  maxStamina: number;
  equippedTool: ToolType;
  tools: Partial<Record<ToolType, ToolState>>;
  inventory: InventoryCounts;
  questStage: QuestStage;
  channel: PlayerChannelInfo;
  activeHolds: HoldInvoiceLock[];
  activeAction?: {
    tool: ToolType;
    startedAt: number;
    targetX: number;
    targetY: number;
  };
  currentSponsorCaveId?: string;
}

export interface RemotePlayerSnapshot {
  id: string;
  name: string;
  x: number;
  y: number;
  dir: Direction;
  zone: ZoneId;
  skin: SkinId;
  equippedTool: ToolType;
  hasHoldLock: boolean;
  battlePassUnlocked: boolean;
  activeAction?: {
    tool: ToolType;
    startedAt: number;
    targetX: number;
    targetY: number;
  };
}

export type ResourceNodeKind =
  | 'copper_rock'
  | 'quartz_rock'
  | 'void_geode'
  | 'sponsored_crystal'
  | 'fishing_spot';

export interface ResourceNode {
  id: string;
  kind: ResourceNodeKind;
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  depletedUntil: number; // 0 if available
  sponsorCaveId?: string;
  accentColor?: string;
  rewardAmount?: number;
}

export type FarmPlotStage = 'empty' | 'planted' | 'watered' | 'ready';

export interface FarmPlot {
  id: string;
  tx: number;
  ty: number;
  stage: FarmPlotStage;
  crop: 'sunwheat' | 'glowberry';
  plantedBy?: string;
  readyAt: number;
}

export interface FiberPaymentEvent {
  id: string;
  timestamp: number;
  paymentHash: string;
  preimage?: string;
  from: string;
  to: string;
  amount: number;
  asset: AssetType;
  kind:
    | 'channel_fund'
    | 'quest_reward'
    | 'supermarket_buy'
    | 'tool_repair'
    | 'market_sell'
    | 'p2p_trade'
    | 'hold_lock'
    | 'hold_settle'
    | 'hold_cancel'
    | 'battle_pass'
    | 'skin_unlock'
    | 'sponsor_fund'
    | 'sponsor_refund';
  label: string;
  latencyMs: number;
  mode: 'live_fnn' | 'simulator';
}

export interface SponsorCave {
  id: string;
  brandName: string;
  bannerMessage: string;
  accentColor: string;
  asset: 'CKB' | 'RUSD';
  totalBudget: number;
  remainingBudget: number;
  rewardPerCrystal: number;
  slotIndex: number; // 0, 1, or 2 in the Mine
  createdAt: number;
  expiresAt: number;
  status: 'active' | 'ended' | 'refunded';
  channelId: string;
  metrics: {
    uniqueMiners: number;
    totalVisits: number;
    totalDwellMs: number;
    avgDwellSeconds: number;
    crystalsMined: number;
    totalDistributed: number;
  };
}

export interface FloatingFeedback {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
}

export interface ShopCatalogItem {
  id: string;
  name: string;
  description: string;
  category: 'tool' | 'repair' | 'consumable' | 'seed';
  costGold: number;
  toolType?: ToolType;
  durability?: number;
  tier?: number;
}

export interface SkinCatalogItem {
  id: SkinId;
  name: string;
  description: string;
  costRusd: number;
  requiresBattlePass?: boolean;
  primaryColor: string;
  accentColor: string;
}

export interface P2PTradeOffer {
  id: string;
  fromPlayerId: string;
  fromPlayerName: string;
  toPlayerId: string;
  itemId: ItemId;
  quantity: number;
  priceGold: number;
  createdAt: number;
}

export interface WorldSnapshot {
  self: PlayerState;
  players: RemotePlayerSnapshot[];
  nodes: ResourceNode[];
  farmPlots: FarmPlot[];
  sponsorCaves: SponsorCave[];
  recentPayments: FiberPaymentEvent[];
  fiberMode: 'live_fnn' | 'simulator';
  fnnNodeInfo?: {
    url: string;
    connected: boolean;
    nodeId?: string;
  };
}

export type ClientMessage =
  | { type: 'join'; name?: string }
  | { type: 'move'; x: number; y: number; dir: Direction }
  | { type: 'equip_tool'; tool: ToolType }
  | { type: 'swing_tool'; targetTx: number; targetTy: number }
  | { type: 'interact_npc'; npcId: 'mayor' | 'quartermaster' | 'supermarket' | 'market' | 'battlepass' }
  | { type: 'buy_shop_item'; itemId: string }
  | { type: 'sell_resource'; itemId: ItemId; quantity: number }
  | { type: 'sell_all_resources' }
  | { type: 'fish_catch'; nodeId: string; success: boolean; perfect: boolean }
  | { type: 'interact_farm'; plotId: string }
  | { type: 'use_stamina_berry' }
  | { type: 'unlock_battle_pass' }
  | { type: 'buy_skin'; skinId: SkinId }
  | { type: 'equip_skin'; skinId: SkinId }
  | { type: 'p2p_send_gold'; toPlayerId: string; amount: number; memo?: string }
  | { type: 'simulate_faint' };

export type ServerMessage =
  | { type: 'welcome'; snapshot: WorldSnapshot }
  | { type: 'player_joined'; player: RemotePlayerSnapshot }
  | { type: 'player_left'; playerId: string }
  | { type: 'player_moved'; playerId: string; x: number; y: number; dir: Direction; zone: ZoneId; equippedTool: ToolType; hasHoldLock: boolean; skin: SkinId; battlePassUnlocked: boolean }
  | { type: 'player_action'; playerId: string; tool: ToolType; targetX: number; targetY: number }
  | { type: 'self_update'; self: PlayerState }
  | { type: 'node_update'; node: ResourceNode }
  | { type: 'farm_update'; plot: FarmPlot }
  | { type: 'fiber_payment'; payment: FiberPaymentEvent }
  | { type: 'sponsor_caves_update'; caves: SponsorCave[] }
  | { type: 'floating_text'; feedback: FloatingFeedback }
  | { type: 'toast'; level: 'info' | 'success' | 'warning' | 'error'; message: string }
  | { type: 'quest_dialog'; npcName: string; title: string; body: string; rewardText?: string };
