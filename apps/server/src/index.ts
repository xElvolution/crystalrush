import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { LedgerClient } from './ledgerClient.js';
import { WorldEngine } from './worldEngine.js';

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';

async function main() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true });
  await app.register(websocket);

  const ledger = new LedgerClient();
  const isLive = await ledger.probeNode();
  app.log.info(
    isLive
      ? 'CrystalRush ledger ready'
      : 'CrystalRush ledger running in local mode'
  );

  const world = new WorldEngine(ledger);

  app.get('/api/health', async () => ({
    ok: true,
    ledgerMode: ledger.mode,
    ledgerNode: ledger.getNodeSummary(),
    timestamp: Date.now(),
  }));

  app.get('/api/sponsors', async () => ({
    caves: world.getSponsorCaves(),
    ledgerMode: ledger.mode,
  }));

  app.post<{
    Body: {
      brandName: string;
      bannerMessage: string;
      accentColor: string;
      asset: 'GEMS' | 'RUSH';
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
      asset: body.asset === 'GEMS' ? 'GEMS' : 'RUSH',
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
