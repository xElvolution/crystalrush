import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { FiberClient } from './fiberClient.js';
import { WorldEngine } from './worldEngine.js';

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';

async function main() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true });
  await app.register(websocket);

  const fiber = new FiberClient();
  const isLive = await fiber.probeNode();
  app.log.info(
    isLive
      ? `Connected to live Nervos Fiber node (fnn) at ${fiber.getNodeSummary().url}`
      : `Nervos Fiber node (fnn) not detected — running in high-fidelity Fiber Simulator mode (set FNN_RPC_URL to switch to live testnet)`
  );

  const world = new WorldEngine(fiber);

  app.get('/api/health', async () => ({
    ok: true,
    fiberMode: fiber.mode,
    fnnNode: fiber.getNodeSummary(),
    timestamp: Date.now(),
  }));

  app.get('/api/sponsors', async () => ({
    caves: world.getSponsorCaves(),
    fiberMode: fiber.mode,
  }));

  app.post<{
    Body: {
      brandName: string;
      bannerMessage: string;
      accentColor: string;
      asset: 'CKB' | 'RUSD';
      totalBudget: number;
      rewardPerCrystal?: number;
      durationMinutes?: number;
    };
  }>('/api/sponsors', async (req, reply) => {
    const body = req.body;
    if (!body || !body.brandName || !body.totalBudget || Number(body.totalBudget) <= 0) {
      return reply.status(400).send({ error: 'brandName and positive totalBudget are required.' });
    }
    const cave = await world.createSponsorCave({
      brandName: body.brandName,
      bannerMessage: body.bannerMessage || 'MINE BRANDED CRYSTALS',
      accentColor: body.accentColor || '#10b981',
      asset: body.asset === 'CKB' ? 'CKB' : 'RUSD',
      totalBudget: Number(body.totalBudget),
      rewardPerCrystal: body.rewardPerCrystal ? Number(body.rewardPerCrystal) : undefined,
      durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : 60,
    });
    return reply.status(201).send({ cave });
  });

  app.post<{ Params: { id: string } }>('/api/sponsors/:id/reclaim', async (req, reply) => {
    const result = await world.reclaimSponsorCave(req.params.id);
    if (!result) {
      return reply.status(404).send({ error: 'Sponsor cave not found.' });
    }
    return reply.send(result);
  });

  app.get('/api/payments', async () => ({
    payments: world.getRecentPayments(),
  }));

  app.get('/ws', { websocket: true }, (socket) => {
    void world.handleConnect(socket);
  });

  await app.listen({ port: PORT, host: HOST });
  app.log.info(`CrystalRush Realtime World Server listening on http://${HOST}:${PORT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
