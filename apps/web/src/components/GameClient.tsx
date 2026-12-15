'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Pickaxe,
  Fish,
  Sprout,
  Volume2,
  VolumeX,
  Lock,
  Megaphone,
  Send,
  Zap,
  AlertTriangle,
  Backpack,
  ScrollText,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Wallet,
} from 'lucide-react';
import {
  generateWorldTiles,
  getZoneAt,
  MAP_HEIGHT,
  MAP_WIDTH,
  NPC_LOCATIONS,
  SOLID_TILES,
  TILE_SIZE,
  type ClientMessage,
  type Direction,
  type FarmPlot,
  type FiberPaymentEvent,
  type FloatingFeedback,
  type ItemId,
  type PlayerState,
  type RemotePlayerSnapshot,
  type ResourceNode,
  type ServerMessage,
  type SkinId,
  type SponsorCave,
  type ToolType,
  type ZoneId,
} from '@crystalrush/shared';
import { preloadSprites } from '@/lib/sprites';
import { renderWorld, WORLD_SCALE, type InteractionPrompt, type Particle } from '@/lib/renderer';
import { retroAudio } from '@/lib/sound';
import { LiveFiberFeed } from './LiveFiberFeed';
import { FishingMiniGame } from './FishingMiniGame';
import { CityModals, type ActiveModal } from './CityModals';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://127.0.0.1:4000/ws';

const ZONE_NAMES: Record<ZoneId, string> = {
  city: 'Crystal City',
  mine: 'Crystal Mine',
  lake: 'River Lake',
  farm: 'Farm Patch',
};

export function GameClient() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const tiles = useMemo(() => generateWorldTiles(), []);

  // Mutable 60fps simulation refs
  const selfRef = useRef<PlayerState | null>(null);
  const remotePlayersRef = useRef<Map<string, RemotePlayerSnapshot>>(new Map());
  const nodesRef = useRef<Map<string, ResourceNode>>(new Map());
  const farmPlotsRef = useRef<Map<string, FarmPlot>>(new Map());
  const sponsorCavesRef = useRef<SponsorCave[]>([]);
  const floatingTextsRef = useRef<Array<FloatingFeedback & { createdAt: number }>>([]);
  const particlesRef = useRef<Particle[]>([]);
  const shakeUntilRef = useRef<number>(0);
  const keysRef = useRef<Set<string>>(new Set());
  const lastMoveSentRef = useRef<number>(0);
  const camRef = useRef<{ x: number; y: number; initialized: boolean }>({ x: 0, y: 0, initialized: false });
  const clickTargetRef = useRef<{ x: number; y: number } | null>(null);

  // Walkable Spellborne Greater-Market Supermarket Interior state!
  const interiorRef = useRef<'none' | 'supermarket'>('none');
  const interiorPosRef = useRef<{ x: number; y: number; dir: Direction }>({
    x: 7 * TILE_SIZE,
    y: 9.2 * TILE_SIZE,
    dir: 'up',
  });

  // React UI state
  const [connected, setConnected] = useState(false);
  const [self, setSelf] = useState<PlayerState | null>(null);
  const [remoteList, setRemoteList] = useState<RemotePlayerSnapshot[]>([]);
  const [payments, setPayments] = useState<FiberPaymentEvent[]>([]);
  const [fiberMode, setFiberMode] = useState<'live_fnn' | 'simulator'>('simulator');
  const [interior, setInterior] = useState<'none' | 'supermarket'>('none');
  const [feedOpen, setFeedOpen] = useState(false);
  const [objectivesOpen, setObjectivesOpen] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [fishingNodeId, setFishingNodeId] = useState<string | null>(null);
  const [questDialog, setQuestDialog] = useState<{
    npcName: string;
    spriteUrl: string;
    title: string;
    body: string;
    rewardText?: string;
  } | null>(null);
  const [toast, setToast] = useState<{ level: string; message: string } | null>(null);
  const [latestPaymentFlash, setLatestPaymentFlash] = useState<FiberPaymentEvent | null>(null);
  const [muted, setMuted] = useState(false);
  const [clockTick, setClockTick] = useState(0);

  const sendMsg = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 10) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 25 + Math.random() * 65;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 2 + Math.floor(Math.random() * 3),
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }, []);

  useEffect(() => {
    preloadSprites();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setClockTick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Connect WebSocket immediately on mount (Zero-Onboarding Judge Flow)
  useEffect(() => {
    let closed = false;
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!closed) setConnected(true);
    };
    ws.onclose = () => {
      if (!closed) setConnected(false);
    };

    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data) as ServerMessage;
      switch (msg.type) {
        case 'welcome': {
          selfRef.current = msg.snapshot.self;
          setSelf(msg.snapshot.self);
          remotePlayersRef.current = new Map(msg.snapshot.players.map((p) => [p.id, p]));
          setRemoteList(msg.snapshot.players);
          nodesRef.current = new Map(msg.snapshot.nodes.map((n) => [n.id, n]));
          farmPlotsRef.current = new Map(msg.snapshot.farmPlots.map((f) => [f.id, f]));
          sponsorCavesRef.current = msg.snapshot.sponsorCaves;
          setPayments(msg.snapshot.recentPayments);
          setFiberMode(msg.snapshot.fiberMode);
          break;
        }
        case 'self_update': {
          const cur = selfRef.current;
          const next = msg.self;
          if (cur && Math.hypot(cur.x - next.x, cur.y - next.y) < 96) {
            next.x = cur.x;
            next.y = cur.y;
            next.dir = cur.dir;
            next.zone = cur.zone;
          }
          selfRef.current = next;
          setSelf({ ...next });
          break;
        }
        case 'player_joined': {
          remotePlayersRef.current.set(msg.player.id, msg.player);
          setRemoteList(Array.from(remotePlayersRef.current.values()));
          break;
        }
        case 'player_left': {
          remotePlayersRef.current.delete(msg.playerId);
          setRemoteList(Array.from(remotePlayersRef.current.values()));
          break;
        }
        case 'player_moved': {
          const existing = remotePlayersRef.current.get(msg.playerId);
          if (existing) {
            existing.x = msg.x;
            existing.y = msg.y;
            existing.dir = msg.dir;
            existing.zone = msg.zone;
            existing.equippedTool = msg.equippedTool;
            existing.hasHoldLock = msg.hasHoldLock;
            existing.skin = msg.skin;
            existing.battlePassUnlocked = msg.battlePassUnlocked;
          }
          break;
        }
        case 'player_action': {
          if (selfRef.current && msg.playerId === selfRef.current.id) {
            selfRef.current.activeAction = {
              tool: msg.tool,
              startedAt: performance.now(),
              targetX: msg.targetX,
              targetY: msg.targetY,
            };
          } else {
            const rp = remotePlayersRef.current.get(msg.playerId);
            if (rp) {
              rp.activeAction = {
                tool: msg.tool,
                startedAt: performance.now(),
                targetX: msg.targetX,
                targetY: msg.targetY,
              };
            }
          }
          break;
        }
        case 'node_update': {
          const prev = nodesRef.current.get(msg.node.id);
          nodesRef.current.set(msg.node.id, msg.node);
          if (prev && prev.depletedUntil === 0 && msg.node.depletedUntil > 0) {
            const cx = msg.node.tx * TILE_SIZE + 16;
            const cy = msg.node.ty * TILE_SIZE + 16;
            const col =
              msg.node.kind === 'void_geode'
                ? '#c084fc'
                : msg.node.kind === 'sponsored_crystal'
                  ? msg.node.accentColor || '#10b981'
                  : '#fbbf24';
            spawnBurst(cx, cy, col, 16);
            shakeUntilRef.current = performance.now() + 140;
            retroAudio.playCrystalShatter();
          }
          break;
        }
        case 'farm_update': {
          farmPlotsRef.current.set(msg.plot.id, msg.plot);
          spawnBurst(msg.plot.tx * TILE_SIZE + 16, msg.plot.ty * TILE_SIZE + 16, '#4ade80', 10);
          retroAudio.playCropHarvest();
          break;
        }
        case 'sponsor_caves_update': {
          sponsorCavesRef.current = msg.caves;
          break;
        }
        case 'fiber_payment': {
          setPayments((prev) => [msg.payment, ...prev].slice(0, 40));
          setLatestPaymentFlash(msg.payment);
          if (msg.payment.kind === 'hold_settle') {
            retroAudio.playFiberSettleFanfare();
          } else if (msg.payment.kind === 'hold_lock') {
            retroAudio.playHoldLock();
          } else if (msg.payment.kind === 'hold_cancel') {
            retroAudio.playErrorBuzz();
          } else {
            retroAudio.playCoinChime();
          }
          break;
        }
        case 'floating_text': {
          floatingTextsRef.current.push({ ...msg.feedback, createdAt: performance.now() });
          break;
        }
        case 'toast': {
          setToast({ level: msg.level, message: msg.message });
          if (msg.level === 'error') retroAudio.playErrorBuzz();
          break;
        }
        case 'quest_dialog': {
          const spriteUrl = msg.npcName.includes('Mayor')
            ? '/sprites/npc_mayor.png'
            : '/sprites/npc_quartermaster.png';
          setQuestDialog({
            npcName: msg.npcName,
            spriteUrl,
            title: msg.title,
            body: msg.body,
            rewardText: msg.rewardText,
          });
          retroAudio.playCoinChime();
          break;
        }
      }
    };

    return () => {
      closed = true;
      ws.close();
    };
  }, [spawnBurst]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!latestPaymentFlash) return;
    const t = setTimeout(() => setLatestPaymentFlash(null), 3400);
    return () => clearTimeout(t);
  }, [latestPaymentFlash]);

  const enterSupermarket = useCallback(() => {
    interiorRef.current = 'supermarket';
    interiorPosRef.current = { x: 7 * TILE_SIZE, y: 9.1 * TILE_SIZE, dir: 'up' };
    setInterior('supermarket');
    retroAudio.playCoinChime();
  }, []);

  const exitSupermarket = useCallback(() => {
    interiorRef.current = 'none';
    setInterior('none');
    if (selfRef.current) {
      selfRef.current.x = 25.5 * TILE_SIZE;
      selfRef.current.y = 15.6 * TILE_SIZE;
      selfRef.current.dir = 'down';
    }
  }, []);

  // Compute nearest interactable for crisp floating "[E] Talk" / "[SPACE] Mine" prompt bubble
  const findNearestPrompt = useCallback((): InteractionPrompt | null => {
    const p = selfRef.current;
    if (!p) return null;

    if (interiorRef.current === 'supermarket') {
      const ip = interiorPosRef.current;
      if (Math.hypot(ip.x - 6.25 * TILE_SIZE, ip.y - 3.6 * TILE_SIZE) < 64) {
        return { x: 6.25 * TILE_SIZE, y: 2.7 * TILE_SIZE, keyLabel: 'E', label: 'Shop Supermarket' };
      }
      if (ip.y > 9.4 * TILE_SIZE && Math.abs(ip.x - 7 * TILE_SIZE) < 42) {
        return { x: 7 * TILE_SIZE, y: 10 * TILE_SIZE, keyLabel: 'E', label: 'Exit to Crystal City' };
      }
      return null;
    }

    const ptx = p.x / TILE_SIZE;
    const pty = p.y / TILE_SIZE;

    for (const npc of NPC_LOCATIONS) {
      if (Math.hypot(ptx - (npc.tx + 0.5), pty - (npc.ty + 0.5)) <= 2.4) {
        return {
          x: npc.tx * TILE_SIZE + 16,
          y: npc.ty * TILE_SIZE + 16,
          keyLabel: 'E',
          label:
            npc.id === 'supermarket'
              ? 'Enter Supermarket'
              : npc.id === 'market'
                ? 'Sell Resources'
                : npc.id === 'battlepass'
                  ? 'Battle Pass & Skins'
                  : `Talk to ${npc.name}`,
        };
      }
    }

    for (const node of nodesRef.current.values()) {
      if (node.depletedUntil > 0) continue;
      if (Math.hypot(ptx - (node.tx + 0.5), pty - (node.ty + 0.5)) <= 2.4) {
        return {
          x: node.tx * TILE_SIZE + 16,
          y: node.ty * TILE_SIZE + 16,
          keyLabel: 'SPACE',
          label:
            node.kind === 'fishing_spot'
              ? 'Cast Fishing Rod'
              : node.kind === 'void_geode'
                ? 'Mine Void Geode'
                : node.kind === 'sponsored_crystal'
                  ? 'Mine Sponsor Crystal'
                  : 'Mine Ore',
        };
      }
    }

    for (const plot of farmPlotsRef.current.values()) {
      if (Math.hypot(ptx - (plot.tx + 0.5), pty - (plot.ty + 0.5)) <= 1.8) {
        return {
          x: plot.tx * TILE_SIZE + 16,
          y: plot.ty * TILE_SIZE + 16,
          keyLabel: 'SPACE',
          label: plot.stage === 'empty' ? 'Plant Seed' : plot.stage === 'ready' ? 'Harvest Crop' : 'Growing...',
        };
      }
    }

    return null;
  }, []);

  // Contextual Action (Space / E / Click)
  const triggerAction = useCallback(() => {
    const p = selfRef.current;
    if (!p || activeModal || fishingNodeId) return;

    if (interiorRef.current === 'supermarket') {
      const ip = interiorPosRef.current;
      if (ip.y > 9.3 * TILE_SIZE && Math.abs(ip.x - 7 * TILE_SIZE) < 48) {
        exitSupermarket();
        return;
      }
      // Anywhere near the checkout counter or aisles opens Supermarket catalog!
      if (Math.hypot(ip.x - 6.25 * TILE_SIZE, ip.y - 3.6 * TILE_SIZE) < 88 || ip.y < 6 * TILE_SIZE) {
        setActiveModal('supermarket');
        return;
      }
      setToast({ level: 'info', message: 'Walk up to Clerk Mina at the checkout counter and press [E] to shop!' });
      return;
    }

    const ptx = p.x / TILE_SIZE;
    const pty = p.y / TILE_SIZE;

    // 1. Nearby NPCs / Buildings
    for (const npc of NPC_LOCATIONS) {
      if (Math.hypot(ptx - (npc.tx + 0.5), pty - (npc.ty + 0.5)) <= 2.4) {
        if (npc.id === 'supermarket') {
          enterSupermarket();
          return;
        }
        if (npc.id === 'market') {
          setActiveModal('market');
          return;
        }
        if (npc.id === 'battlepass') {
          setActiveModal('battlepass');
          return;
        }
        sendMsg({ type: 'interact_npc', npcId: npc.id });
        return;
      }
    }

    // 2. Nearby Fishing Spots
    for (const node of nodesRef.current.values()) {
      if (node.kind === 'fishing_spot' && Math.hypot(ptx - (node.tx + 0.5), pty - (node.ty + 0.5)) <= 2.6) {
        if (!p.tools.rod || p.tools.rod.durability <= 0) {
          setToast({
            level: 'warning',
            message: 'Need a working Fishing Rod! Claim starter tools from Quartermaster Briggs or visit Supermarket.',
          });
          retroAudio.playErrorBuzz();
          return;
        }
        if (p.equippedTool !== 'rod') {
          p.equippedTool = 'rod';
          sendMsg({ type: 'equip_tool', tool: 'rod' });
        }
        retroAudio.playWaterSplash();
        setFishingNodeId(node.id);
        return;
      }
    }

    // 3. Nearby Farm Plots
    for (const plot of farmPlotsRef.current.values()) {
      if (Math.hypot(ptx - (plot.tx + 0.5), pty - (plot.ty + 0.5)) <= 1.8) {
        if (p.equippedTool !== 'rake') {
          p.equippedTool = 'rake';
          sendMsg({ type: 'equip_tool', tool: 'rake' });
        }
        sendMsg({ type: 'interact_farm', plotId: plot.id });
        return;
      }
    }

    // 4. Mine rock / crystal node
    let targetTx = Math.floor(ptx);
    let targetTy = Math.floor(pty);
    if (p.dir === 'right') targetTx += 1;
    if (p.dir === 'left') targetTx -= 1;
    if (p.dir === 'down') targetTy += 1;
    if (p.dir === 'up') targetTy -= 1;

    let closestNode: ResourceNode | null = null;
    let bestDist = 2.4;
    for (const node of nodesRef.current.values()) {
      if (node.depletedUntil > 0 || node.kind === 'fishing_spot') continue;
      const d = Math.hypot(ptx - (node.tx + 0.5), pty - (node.ty + 0.5));
      if (d < bestDist) {
        bestDist = d;
        closestNode = node;
      }
    }

    if (closestNode) {
      targetTx = closestNode.tx;
      targetTy = closestNode.ty;
      if (p.equippedTool !== 'pickaxe') {
        p.equippedTool = 'pickaxe';
        sendMsg({ type: 'equip_tool', tool: 'pickaxe' });
      }
      spawnBurst(closestNode.tx * TILE_SIZE + 16, closestNode.ty * TILE_SIZE + 16, '#fbbf24', 6);
    }

    retroAudio.playPickaxeClink();
    sendMsg({ type: 'swing_tool', targetTx, targetTy });
  }, [activeModal, enterSupermarket, exitSupermarket, fishingNodeId, sendMsg, spawnBurst]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Escape') {
        setActiveModal(null);
        setQuestDialog(null);
        setFishingNodeId(null);
        setFeedOpen(false);
        return;
      }
      if (e.code === 'Digit1') sendMsg({ type: 'equip_tool', tool: 'pickaxe' });
      if (e.code === 'Digit2') sendMsg({ type: 'equip_tool', tool: 'rod' });
      if (e.code === 'Digit3') sendMsg({ type: 'equip_tool', tool: 'rake' });
      if (e.code === 'Digit4') sendMsg({ type: 'use_stamina_berry' });
      if (e.code === 'KeyB') setActiveModal((m) => (m === 'backpack' ? null : 'backpack'));
      if (e.code === 'KeyF') setFeedOpen((o) => !o);

      if (e.code === 'Space' || e.code === 'KeyE') {
        if (questDialog) {
          setQuestDialog(null);
        } else {
          triggerAction();
        }
        return;
      }
      keysRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [questDialog, sendMsg, triggerAction]);

  // Main 60fps Game Loop + Live Minimap Renderer
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const isWalkable = (px: number, py: number) => {
      const tx = Math.floor(px / TILE_SIZE);
      const ty = Math.floor(py / TILE_SIZE);
      if (tx < 1 || ty < 1 || tx >= MAP_WIDTH - 1 || ty >= MAP_HEIGHT - 1) return false;
      // Fountain sits north of spawn at (33.5, 16.0)
      if (Math.hypot(px - 33.5 * TILE_SIZE, py - 16.0 * TILE_SIZE) < 22) return false;
      return !SOLID_TILES.has(tiles[ty][tx]);
    };

    const isWalkableInterior = (ix: number, iy: number) => {
      if (ix < 20 || ix > 14 * TILE_SIZE - 20 || iy < 4.1 * TILE_SIZE || iy > 10.6 * TILE_SIZE) return false;
      // 4 market aisles collision
      const aisles = [
        { x: 2.2 * TILE_SIZE, y: 5.2 * TILE_SIZE, w: 96, h: 42 },
        { x: 8.6 * TILE_SIZE, y: 5.2 * TILE_SIZE, w: 96, h: 42 },
        { x: 2.2 * TILE_SIZE, y: 7.8 * TILE_SIZE, w: 96, h: 42 },
        { x: 8.6 * TILE_SIZE, y: 7.8 * TILE_SIZE, w: 96, h: 42 },
      ];
      for (const a of aisles) {
        if (ix > a.x - 8 && ix < a.x + a.w + 8 && iy > a.y - 6 && iy < a.y + a.h + 10) return false;
      }
      return true;
    };

    const drawMinimap = (p: PlayerState) => {
      const mm = minimapRef.current;
      if (!mm) return;
      const mctx = mm.getContext('2d');
      if (!mctx) return;
      const mw = mm.width;
      const mh = mm.height;
      const sx = mw / MAP_WIDTH;
      const sy = mh / MAP_HEIGHT;

      mctx.fillStyle = '#0a0a0c';
      mctx.fillRect(0, 0, mw, mh);

      for (let ty = 0; ty < MAP_HEIGHT; ty += 2) {
        for (let tx = 0; tx < MAP_WIDTH; tx += 2) {
          const t = tiles[ty][tx];
          let c = '#4e7d3a';
          if (t === 'water' || t === 'water_deep') c = '#2563eb';
          else if (t === 'cobble' || t === 'cobble_plaza') c = '#b58a5f';
          else if (t === 'mine_floor' || t === 'mine_deep') c = '#35304a';
          else if (t === 'mine_wall') c = '#171424';
          else if (t === 'farm_soil') c = '#784824';
          else if (t.startsWith('building_')) c = '#e2e8f0';
          else if (t === 'gate_city') c = '#facc15';
          mctx.fillStyle = c;
          mctx.fillRect(tx * sx, ty * sy, sx * 2 + 0.5, sy * 2 + 0.5);
        }
      }

      // Remote players (cyan dots)
      mctx.fillStyle = '#38bdf8';
      for (const rp of remotePlayersRef.current.values()) {
        mctx.fillRect((rp.x / TILE_SIZE) * sx - 1.5, (rp.y / TILE_SIZE) * sy - 1.5, 3, 3);
      }

      // Self player (bright pulsing yellow dot)
      mctx.fillStyle = '#fde047';
      mctx.fillRect((p.x / TILE_SIZE) * sx - 2.5, (p.y / TILE_SIZE) * sy - 2.5, 5, 5);
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const canvas = canvasRef.current;
      const p = selfRef.current;

      if (canvas && p) {
        const rect = canvas.getBoundingClientRect();
        if (canvas.width !== Math.floor(rect.width) || canvas.height !== Math.floor(rect.height)) {
          canvas.width = Math.floor(rect.width);
          canvas.height = Math.floor(rect.height);
        }

        let movedThisFrame = false;
        // Movement handling
        if (!activeModal && !fishingNodeId) {
          let dx = 0;
          let dy = 0;
          const keys = keysRef.current;
          if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;

          // Keyboard overrides click-to-walk; otherwise steer smoothly toward clicked point
          if (dx !== 0 || dy !== 0) {
            clickTargetRef.current = null;
          } else if (clickTargetRef.current && interiorRef.current === 'none') {
            const tx = clickTargetRef.current.x - p.x;
            const ty = clickTargetRef.current.y - p.y;
            if (Math.hypot(tx, ty) > 6) {
              dx = tx;
              dy = ty;
            } else {
              clickTargetRef.current = null;
            }
          }

          if (dx !== 0 || dy !== 0) {
            movedThisFrame = true;
            const len = Math.hypot(dx, dy);
            const speed = 148;
            let dir: Direction = p.dir;
            if (Math.abs(dx) >= Math.abs(dy)) dir = dx > 0 ? 'right' : 'left';
            else dir = dy > 0 ? 'down' : 'up';

            if (interiorRef.current === 'supermarket') {
              const ip = interiorPosRef.current;
              ip.dir = dir;
              const nix = ip.x + (dx / len) * speed * dt;
              const niy = ip.y + (dy / len) * speed * dt;
              if (isWalkableInterior(nix, ip.y)) ip.x = nix;
              if (isWalkableInterior(ip.x, niy)) ip.y = niy;
              if (ip.y > 10.2 * TILE_SIZE && Math.abs(ip.x - 7 * TILE_SIZE) < 34) {
                exitSupermarket();
              }
            } else {
              p.dir = dir;
              const nx = p.x + (dx / len) * speed * dt;
              const ny = p.y + (dy / len) * speed * dt;
              const stuckNow = !isWalkable(p.x, p.y);
              if (stuckNow || isWalkable(nx, p.y)) p.x = nx;
              if (stuckNow || isWalkable(p.x, ny)) p.y = ny;

              const newZone = getZoneAt(Math.floor(p.x / TILE_SIZE), Math.floor(p.y / TILE_SIZE));
              if (newZone !== p.zone) {
                p.zone = newZone;
                setSelf({ ...p });
              }

              if (now - lastMoveSentRef.current > 50) {
                lastMoveSentRef.current = now;
                sendMsg({ type: 'move', x: Math.round(p.x), y: Math.round(p.y), dir: p.dir });
              }
            }
          }
        }

        // Smooth lerp camera follow
        const viewW = canvas.width / WORLD_SCALE;
        const viewH = canvas.height / WORLD_SCALE;
        const worldW = MAP_WIDTH * TILE_SIZE;
        const worldH = MAP_HEIGHT * TILE_SIZE;
        const targetCamX = Math.max(0, Math.min(worldW - viewW, p.x - viewW / 2));
        const targetCamY = Math.max(0, Math.min(worldH - viewH, p.y - viewH / 2));

        if (!camRef.current.initialized) {
          camRef.current.x = targetCamX;
          camRef.current.y = targetCamY;
          camRef.current.initialized = true;
        } else {
          const lerp = Math.min(1, dt * 10);
          camRef.current.x += (targetCamX - camRef.current.x) * lerp;
          camRef.current.y += (targetCamY - camRef.current.y) * lerp;
        }

        // Update particles & floating texts
        particlesRef.current = particlesRef.current.filter((pt) => {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          return pt.life > 0;
        });
        floatingTextsRef.current = floatingTextsRef.current.filter((ft) => now - ft.createdAt < 1400);

        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderWorld(ctx, canvas.width, canvas.height, {
            tiles,
            self: p,
            remotePlayers: Array.from(remotePlayersRef.current.values()),
            nodes: Array.from(nodesRef.current.values()),
            farmPlots: Array.from(farmPlotsRef.current.values()),
            sponsorCaves: sponsorCavesRef.current,
            floatingTexts: floatingTextsRef.current,
            particles: particlesRef.current,
            shakeUntil: shakeUntilRef.current,
            now,
            camX: camRef.current.x,
            camY: camRef.current.y,
            interior: interiorRef.current,
            interiorPos: interiorPosRef.current,
            isMoving: movedThisFrame,
            nearestPrompt: findNearestPrompt(),
          });
        }

        drawMinimap(p);
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [activeModal, exitSupermarket, findNearestPrompt, fishingNodeId, sendMsg, tiles]);

  const fastTravel = (tx: number, ty: number) => {
    if (interiorRef.current !== 'none') exitSupermarket();
    const p = selfRef.current;
    if (!p) return;
    p.x = tx * TILE_SIZE + 16;
    p.y = ty * TILE_SIZE + 16;
    p.zone = getZoneAt(tx, ty);
    setSelf({ ...p });
    sendMsg({ type: 'move', x: Math.round(p.x), y: Math.round(p.y), dir: 'down' });
  };

  const handleMinimapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    if (fx < 0.28) fastTravel(13, 20); // Lake Pier
    else if (fx > 0.7) fastTravel(51, 20); // Crystal Mine
    else if (fy > 0.62) fastTravel(33, 36); // Farm Patch
    else fastTravel(33, 22); // Crystal City
  };

  const lockedHolds = self?.activeHolds.filter((h) => h.status === 'locked') || [];
  const totalHoldRusd = lockedHolds.filter((h) => h.asset === 'RUSD').reduce((s, h) => s + h.amount, 0);
  const totalHoldCkb = lockedHolds.filter((h) => h.asset === 'CKB').reduce((s, h) => s + h.amount, 0);
  const earliestExpiry = lockedHolds.length > 0 ? Math.min(...lockedHolds.map((h) => h.expiresAt)) : 0;
  const secsLeft = earliestExpiry > 0 ? Math.max(0, Math.ceil((earliestExpiry - Date.now()) / 1000)) : 0;
  void clockTick;

  const locationLabel = interior === 'supermarket' ? 'Greater Market' : self ? ZONE_NAMES[self.zone] : 'Crystal City';
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#08080a] select-none">
      {/* FULL-BLEED 16-BIT SPELLBORNE CANVAS */}
      <canvas
        ref={canvasRef}
        onClick={(e) => {
          if (interiorRef.current === 'supermarket') {
            triggerAction();
            return;
          }
          const rect = e.currentTarget.getBoundingClientRect();
          const worldX = camRef.current.x + (e.clientX - rect.left) / WORLD_SCALE;
          const worldY = camRef.current.y + (e.clientY - rect.top) / WORLD_SCALE;
          const p = selfRef.current;
          // If clicking right near the player or an interactable in range, interact; otherwise walk there!
          if (p && Math.hypot(worldX - p.x, worldY - p.y) < 42) {
            triggerAction();
          } else {
            clickTargetRef.current = { x: worldX, y: worldY };
          }
        }}
        className="w-full h-full block pixelated cursor-pointer"
      />

      {/* TOP-LEFT: SPELLBORNE PLAYER CARD + OBJECTIVES */}
      <div className="fixed top-3 left-3 z-30 w-56 space-y-2 pointer-events-auto">
        {self && (
          <div className="sb-panel rounded-lg p-2 flex items-center gap-2.5">
            <img
              src={`/sprites/${self.skin}.png`}
              alt={self.name}
              className="w-11 h-11 rounded-md border border-zinc-700 object-contain p-0.5 pixelated bg-zinc-900 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] text-zinc-400 truncate leading-tight">{self.name}</div>
              <div className="text-sm font-bold text-white truncate leading-snug">{locationLabel}</div>
              <div className="text-[10px] font-mono text-zinc-400 flex items-center gap-1.5 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                <span>{timeStr}</span>
                <span className="text-amber-400">· Autumn</span>
              </div>
            </div>
          </div>
        )}

        {/* Objectives Card (Exact Spellborne Style) */}
        <div className="sb-panel rounded-lg overflow-hidden">
          <button
            onClick={() => setObjectivesOpen((v) => !v)}
            className="w-full px-3 py-1.5 flex items-center justify-between text-xs font-semibold text-zinc-200 hover:bg-zinc-900/80"
          >
            <span>Objectives</span>
            {objectivesOpen ? <ChevronUp className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
          </button>
          {objectivesOpen && self && (
            <ul className="px-3 pb-2.5 pt-1 space-y-1.5 text-[11px] text-zinc-300 border-t border-zinc-800/80">
              <li className={self.questStage === 'talk_mayor' ? 'text-amber-300 font-medium' : 'text-zinc-500 line-through'}>
                ▸ Talk to Mayor Kai in Crystal City
              </li>
              <li
                className={
                  self.questStage === 'talk_quartermaster'
                    ? 'text-amber-300 font-medium'
                    : self.questStage === 'talk_mayor'
                      ? 'text-zinc-400'
                      : 'text-zinc-500 line-through'
                }
              >
                ▸ Claim 3 Tools + 50 GOLD from Quartermaster Briggs
              </li>
              <li className={self.questStage === 'gather_first' ? 'text-amber-300 font-medium' : 'text-zinc-300'}>
                ▸ Mine Void Geodes in East Mine &amp; cross City Gate to settle
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* TOP-RIGHT: SPELLBORNE CURRENCY + FIBER WALLET + RIGHT ICON DOCK */}
      <div className="fixed top-3 right-3 z-30 flex flex-col items-end gap-2.5 pointer-events-auto">
        {self && (
          <div className="flex items-center gap-2">
            {/* Gold Coin Pill */}
            <button
              onClick={() => setActiveModal('market')}
              className="sb-panel rounded-full px-3 py-1.5 flex items-center gap-1.5 hover:border-amber-500/60 transition"
              title="GOLD UDT Channel Balance"
            >
              <span className="w-4 h-4 rounded-full bg-amber-400 text-black text-[10px] font-black flex items-center justify-center">
                G
              </span>
              <span className="text-xs font-mono font-bold text-amber-300">{self.channel.goldBalance}</span>
            </button>

            {/* Fiber Wallet Pill (Opens Live Fiber Feed) */}
            <button
              onClick={() => setFeedOpen((o) => !o)}
              className="sb-panel rounded-full px-3 py-1.5 flex items-center gap-2 hover:border-emerald-400/60 transition"
              title="Toggle Live Fiber Feed [F]"
            >
              <Wallet className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-xs font-semibold text-emerald-400">
                {self.channel.rusdBalance.toFixed(2)} RUSD
              </span>
              <span className="text-[10px] font-mono text-zinc-400">· Fiber Feed</span>
            </button>
          </div>
        )}

        {/* Right Vertical Icon Stack (Spellborne Style) */}
        <div className="flex flex-col gap-2 mt-1">
          <button
            onClick={() => setFeedOpen((o) => !o)}
            className="relative w-10 h-10 rounded-lg sb-btn-icon flex items-center justify-center text-emerald-400"
            title="Live Fiber Feed [F]"
          >
            <Zap className="w-4 h-4" />
            <span className="absolute -bottom-1 -right-1 px-1 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-mono text-zinc-300">
              F
            </span>
          </button>

          <button
            onClick={() => setActiveModal('backpack')}
            className="relative w-10 h-10 rounded-lg sb-btn-icon flex items-center justify-center text-amber-300"
            title="Backpack & Tools [B]"
          >
            <Backpack className="w-4 h-4" />
            <span className="absolute -bottom-1 -right-1 px-1 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-mono text-zinc-300">
              B
            </span>
          </button>

          <Link
            href="/sponsor"
            className="relative w-10 h-10 rounded-lg sb-btn-icon flex items-center justify-center text-purple-300"
            title="Sponsored Caves Portal (/sponsor)"
          >
            <Megaphone className="w-4 h-4" />
            <span className="absolute -bottom-1 -right-1 px-1 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-mono text-zinc-300">
              S
            </span>
          </Link>

          <button
            onClick={() => setActiveModal('battlepass')}
            className="relative w-10 h-10 rounded-lg sb-btn-icon flex items-center justify-center text-cyan-300"
            title="Battle Pass & Outfits"
          >
            <ScrollText className="w-4 h-4" />
            <span className="absolute -bottom-1 -right-1 px-1 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-mono text-zinc-300">
              P
            </span>
          </button>
        </div>
      </div>

      {/* COMPACT LIVE FIBER SETTLEMENT TICKER FLASH (When drawer is closed) */}
      {!feedOpen && latestPaymentFlash && (
        <button
          onClick={() => setFeedOpen(true)}
          className="fixed top-14 right-16 z-30 sb-panel rounded-lg px-3 py-1.5 flex items-center gap-2 text-[11px] font-mono border-emerald-500/40 hover:border-emerald-400"
        >
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-zinc-200 max-w-[180px] truncate">{latestPaymentFlash.label}</span>
          <span className="text-amber-300 font-bold">
            {latestPaymentFlash.amount} {latestPaymentFlash.asset}
          </span>
          <span className="text-emerald-400">{latestPaymentFlash.latencyMs}ms</span>
        </button>
      )}

      {/* PULSING HOLD-INVOICE BANNER */}
      {lockedHolds.length > 0 && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40">
          <div className="px-4 py-2 rounded-xl bg-[#160b24]/95 border border-purple-400 shadow-[0_0_24px_rgba(168,85,247,0.55)] flex items-center gap-3 animate-pulse-fast">
            <Lock className="w-4 h-4 text-purple-300 shrink-0" />
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-purple-100">
                HOLD LOCKED — RETURN TO CITY TO SETTLE
              </div>
              <div className="text-[10px] font-mono text-purple-300">
                {totalHoldRusd > 0 ? `${totalHoldRusd.toFixed(2)} RUSD ` : ''}
                {totalHoldCkb > 0 ? `${totalHoldCkb} CKB ` : ''}· {secsLeft}s left
              </div>
            </div>
            <button
              onClick={() => sendMsg({ type: 'simulate_faint' })}
              className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/40 border border-rose-400/50 text-[10px] font-mono text-rose-200 flex items-center gap-1"
            >
              <AlertTriangle className="w-3 h-3" /> Faint
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT: SPELLBORNE VERTICAL ACTION & TOOL DOCK */}
      {self && (
        <div className="fixed bottom-3 left-3 z-30 flex flex-col gap-1.5 pointer-events-auto">
          {(
            [
              { key: 'pickaxe', num: '1', icon: Pickaxe, title: 'Pickaxe [1]' },
              { key: 'rod', num: '2', icon: Fish, title: 'Fishing Rod [2]' },
              { key: 'rake', num: '3', icon: Sprout, title: 'Farming Rake [3]' },
            ] as const
          ).map(({ key, num, icon: Icon, title }) => {
            const tool = self.tools[key];
            const equipped = self.equippedTool === key;
            const broken = tool && tool.durability <= 0;
            return (
              <button
                key={key}
                onClick={() => sendMsg({ type: 'equip_tool', tool: key as ToolType })}
                title={tool ? `${tool.name} (${tool.durability}/${tool.maxDurability})` : `${title} — Visit Briggs`}
                className={`relative w-9 h-9 rounded-lg flex items-center justify-center border transition ${
                  equipped
                    ? 'bg-zinc-900 border-amber-400 text-amber-300'
                    : 'sb-btn-icon text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${broken ? 'text-rose-400' : ''}`} />
                <span className="absolute -bottom-1 -right-1 px-1 rounded bg-black border border-zinc-700 text-[8px] font-mono text-zinc-300">
                  {num}
                </span>
                {tool && (
                  <span
                    className={`absolute top-0.5 left-0.5 w-1.5 h-1.5 rounded-full ${
                      broken ? 'bg-rose-500' : tool.durability <= 4 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                  />
                )}
              </button>
            );
          })}

          <button
            onClick={() => setActiveModal('p2p')}
            className="relative w-9 h-9 rounded-lg sb-btn-icon flex items-center justify-center text-cyan-300"
            title={`P2P Fiber Transfer (${remoteList.length + 1} online)`}
          >
            <Send className="w-4 h-4" />
            <span className="absolute -bottom-1 -right-1 px-1 rounded bg-black border border-zinc-700 text-[8px] font-mono text-zinc-300">
              {remoteList.length + 1}
            </span>
          </button>

          <button
            onClick={() => {
              retroAudio.muted = !muted;
              setMuted(!muted);
            }}
            className="w-9 h-9 rounded-lg sb-btn-icon flex items-center justify-center text-zinc-400 hover:text-white"
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() =>
              setToast({
                level: 'info',
                message: 'Move: WASD/Arrows · Interact/Mine/Fish/Farm: SPACE or E · Click Minimap to fast-travel!',
              })
            }
            className="w-9 h-9 rounded-lg sb-btn-icon flex items-center justify-center text-zinc-400 hover:text-white"
            title="Controls Help"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BOTTOM-RIGHT: SPELLBORNE LIVE PIXEL MINIMAP (Click to fast-travel!) */}
      <div className="fixed bottom-3 right-3 z-30 sb-panel rounded-lg p-1.5 pointer-events-auto">
        <canvas
          ref={minimapRef}
          width={148}
          height={102}
          onClick={handleMinimapClick}
          className="block rounded pixelated cursor-pointer"
          title="Click a zone on the minimap to fast-travel (Lake / City / Mine / Farm)"
        />
        <div className="mt-1 flex items-center justify-between px-0.5 text-[9px] font-mono text-zinc-400">
          <button onClick={() => fastTravel(13, 20)} className="hover:text-cyan-300">Lake</button>
          <button onClick={() => fastTravel(33, 22)} className="hover:text-amber-300">City</button>
          <button onClick={() => fastTravel(51, 20)} className="hover:text-purple-300">Mine</button>
          <button onClick={() => fastTravel(33, 36)} className="hover:text-emerald-300">Farm</button>
        </div>
      </div>

      {/* SLIDE-OUT LIVE FIBER FEED DRAWER */}
      <LiveFiberFeed
        open={feedOpen}
        onClose={() => setFeedOpen(false)}
        payments={payments}
        fiberMode={fiberMode}
        channelId={self?.channel.channelId}
      />

      {/* SPELLBORNE PORTRAIT DIALOGUE BOX */}
      {questDialog && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4">
          <div className="sb-modal rounded-xl p-4 flex items-start gap-4">
            <img
              src={questDialog.spriteUrl}
              alt={questDialog.npcName}
              className="w-20 h-20 rounded-lg border border-zinc-700 object-cover pixelated bg-zinc-900 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-amber-400">{questDialog.npcName}</span>
                <span className="text-[10px] font-mono text-zinc-500">{questDialog.title}</span>
              </div>
              <p className="text-sm text-zinc-100 leading-relaxed">{questDialog.body}</p>
              <div className="mt-3 flex items-center justify-between gap-2">
                {questDialog.rewardText ? (
                  <span className="px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/35 text-[11px] font-mono text-amber-300">
                    ★ {questDialog.rewardText}
                  </span>
                ) : (
                  <span />
                )}
                <button
                  onClick={() => setQuestDialog(null)}
                  className="px-3.5 py-1 rounded-md bg-white hover:bg-zinc-200 text-black text-xs font-semibold flex items-center gap-1.5"
                >
                  <span className="px-1 rounded bg-zinc-800 text-white text-[9px] font-mono">Space</span>
                  Continue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTLE TOAST */}
      {toast && (
        <div className="fixed bottom-5 left-16 z-40 max-w-md">
          <div className="sb-panel rounded-lg px-3.5 py-2 text-xs text-zinc-100 border-zinc-700">
            {toast.message}
          </div>
        </div>
      )}

      {/* FISHING MINI-GAME */}
      {fishingNodeId && self && (
        <FishingMiniGame
          nodeId={fishingNodeId}
          rodTier={self.tools.rod?.tier || 1}
          onComplete={(success, perfect) => {
            sendMsg({ type: 'fish_catch', nodeId: fishingNodeId, success, perfect });
            setFishingNodeId(null);
          }}
          onCancel={() => setFishingNodeId(null)}
        />
      )}

      {/* CITY MODALS */}
      {self && (
        <CityModals
          modal={activeModal}
          self={self}
          remotePlayers={remoteList}
          onClose={() => setActiveModal(null)}
          onBuyShopItem={(itemId) => sendMsg({ type: 'buy_shop_item', itemId })}
          onSellResource={(itemId: ItemId, qty: number) => sendMsg({ type: 'sell_resource', itemId, quantity: qty })}
          onSellAll={() => sendMsg({ type: 'sell_all_resources' })}
          onUnlockBattlePass={() => sendMsg({ type: 'unlock_battle_pass' })}
          onBuySkin={(skinId: SkinId) => sendMsg({ type: 'buy_skin', skinId })}
          onSendP2PGold={(toPlayerId, amount, memo) => sendMsg({ type: 'p2p_send_gold', toPlayerId, amount, memo })}
          onUseBerry={() => sendMsg({ type: 'use_stamina_berry' })}
        />
      )}
    </div>
  );
}
