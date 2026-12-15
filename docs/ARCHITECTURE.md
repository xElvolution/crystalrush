# CrystalRush — Architecture, Setup & Demo Walkthrough

> **Nervos "Show Me the Use Case" Fiber Network Product Hackathon**
> Multiplayer 16-Bit Shared-City Resource RPG Powered by Instant Fiber Micropayments, Dual Assets (`GOLD` UDT + `CKB`/`RUSD`), Hold-Invoice Geode Extraction, and Sponsored Caves.

---

## 1. System Architecture

```mermaid
flowchart TD
    Client["Browser Client\nNext.js 15 + TypeScript + 16-Bit HTML5 Canvas\nNano Banana Sprites + WebAudio SFX + /sponsor UI"]
    Server["Realtime Game & Economy Server\nNode.js / Fastify + WebSockets"]
    FNN["Nervos Fiber Network Node (fnn)\nTestnet CKB/RUSD + GOLD UDT Channels"]

    Client <-->|"WebSockets (60fps sync, tool swings, quest/shop, Live Fiber Feed)"| Server
    Client <-->|"REST (/api/sponsors, /api/health, /api/payments)"| Server
    Server <-->|"JSON-RPC (open_channel, new_invoice, send_payment, settle_invoice, cancel_invoice)"| FNN
```

### Repository Structure
```text
crystalrush/
├── apps/
│   ├── web/         # Next.js 15 + HTML5 16-bit Canvas engine + Nano Banana sprites + WebAudio + /sponsor UI
│   └── server/      # Fastify WebSocket world server + Nervos Fiber RPC coordinator
├── packages/
│   └── shared/      # Shared 68x52 tilemap, item/durability tables, WS event types, Fiber types
└── docs/
    └── ARCHITECTURE.md
```

---

## 2. Dual-Asset Fiber Economy & Hold-Invoice Flow

| Asset | Technical Type | How Players Earn It | How Players Spend It |
| :--- | :--- | :--- | :--- |
| **Gold Bars (`GOLD`)** | Custom UDT token configured in `fnn` `udt_cfg_infos` | Starter Quest ("Town Rookie"), selling Copper/Quartz/Fish/Crops at City Market Stall, P2P transfers | City Supermarket tools (Iron Pickaxe, Carbon Rod, Steel Rake), All-Tool Repair Kits, seeds, stamina food, P2P trades |
| **`CKB` / `RUSD`** | Native CKB / RUSD testnet Fiber payment channel | Extracting **Volatile Void Geodes** & **Sponsored Cave Crystals** via Fiber Hold Invoices | Season 1 Battle Pass, Glowing Tool Auras, custom 16-bit Nano Banana skins, and `/sponsor` Cave funding |

### Hold-Invoice Geode Extraction Sequence

```mermaid
sequenceDiagram
    participant Player as Player (Crystal Mine)
    participant Server as World & Economy Server
    participant FNN as Nervos Fiber Node (fnn)

    Player->>Server: Mines Volatile Void Geode / Sponsored Crystal
    Server->>FNN: new_invoice(payment_hash) + send_payment (HTLC locked)
    FNN-->>Server: Hold Invoice LOCKED (preimage withheld)
    Server-->>Player: HUD badge: "HOLD LOCKED — RETURN TO CITY TO SETTLE"
    alt Walks across City Gate within 120s
        Player->>Server: Crosses City Gate threshold
        Server->>FNN: settle_invoice(payment_hash, payment_preimage)
        FNN-->>Server: Instant settlement (<30ms)
        Server-->>Player: +0.25 RUSD [SETTLED] + Fanfare SFX + Live Feed update
    else Faints, times out, or disconnects
        Server->>FNN: cancel_invoice(payment_hash)
        FNN-->>Server: HTLC cancelled, funds returned to Mine/Sponsor vault
    end
```

---

## 3. Quick Start (Local Development & Judge Demo)

### Prerequisites
- Node.js `>= 20` (tested on Node 24)
- npm `>= 10`

### 1. Install & Build
```bash
npm install
npm run build
```

### 2. Run Both Servers
```bash
npm run dev
```
- **Game Client:** http://127.0.0.1:3000
- **Sponsor Portal:** http://127.0.0.1:3000/sponsor
- **Realtime World & Fiber Server:** http://127.0.0.1:4000

### 3. Connecting a Live Nervos Fiber Testnet Node (`fnn`)
By default, if `FNN_RPC_URL` is not set, CrystalRush runs in **High-Fidelity Fiber Simulator Mode** (real SHA-256 preimage/paymentHash HTLCs, channel provisioning, and sub-50ms telemetry) so judges can test with zero setup.

To connect a live `fnn` testnet node, copy `.env.example` to `apps/server/.env` and set:
```bash
FNN_RPC_URL=http://127.0.0.1:8227
FNN_GOLD_UDT_SCRIPT='{"code_hash":"0x...","hash_type":"type","args":"0x..."}'
```
The HUD and Live Fiber Feed automatically switch from `FIBER SIMULATOR` to `LIVE FNN TESTNET` once `node_info` responds.

---

## 4. Two-Minute End-to-End Hackathon Demo Walkthrough

1. **Zero-Onboarding Spawn (0:00 – 0:15):** Open http://127.0.0.1:3000. Point out the auto-provisioned Fiber channel in the right-hand **Live Fiber Feed** (`25 GOLD`, `2.00 RUSD`, `250 CKB`).
2. **Starter Quest & Dual Assets (0:15 – 0:35):** Walk to **Mayor Kai** (`[E]`), then **Quartermaster Briggs** (`[E]`) to receive the 3 starter tools (`15/15` durability) + `+50 GOLD` UDT streamed instantly.
3. **Mine + Fiber Hold Invoice Extraction (0:35 – 1:05):** Walk East through the golden **City Gate** into the **Crystal Mine**. Mine a glowing **Volatile Void Geode** or a **Sponsored Cave Crystal** -> show the pulsing **`HOLD LOCKED — RETURN TO CITY TO SETTLE`** banner -> walk back across the City Gate to watch `+0.25 RUSD [SETTLED]` trigger in milliseconds!
4. **Lake, Farm, Durability & City Economy (1:05 – 1:30):** Catch a fish on the **River Lake** pier bobber mini-game or harvest a crop in the **Farm Patch**, sell resources at the **Market Stall** for `GOLD`, repair/upgrade at the **Supermarket**, and unlock a **Battle Pass** 16-bit skin in `RUSD`.
5. **Sponsored Caves B2B Loop (1:30 – 2:00):** Open `/sponsor`, fund a new branded cave with a custom banner & accent color, switch back to the Mine to see the live pixel-art banner & crystals appear immediately, then click **Reclaim Unmined** to demonstrate automatic remainder refunds.
