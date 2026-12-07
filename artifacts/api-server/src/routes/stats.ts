import { Router, type IRouter } from "express";
import { count, desc, gte, sql } from "drizzle-orm";
import { db, sharesTable, workersTable, blocksTable } from "@workspace/db";
import { DIFF1_HASHES, getBlockchainInfo } from "../lib/rpc";

const router: IRouter = Router();

const SATOSHI = 100000000;
const DEV_FEE_PERCENT = Math.round(parseFloat(process.env["DEV_FEE"] ?? "0.05") * 100);

const POOL_NAME = process.env["MPS_POOL_NAME"] ?? "LegacyBTC Pool";
const POOL_URL = process.env["MPS_POOL_URL"] ?? "https://pool.lbtc.forkex.life";
const POOL_FEE = parseFloat(process.env["MPS_POOL_FEE"] ?? String(DEV_FEE_PERCENT));

// Публичный endpoint для агрегаторов (miningpoolstats.stream).
// Формат — плоский JSON с самыми распространёнными полями + recent_blocks.
// Кэш 60 секунд: агрегаторы опрашивают раз в несколько минут, а расчёты бьют по БД и RPC.

type StatsPayload = Record<string, unknown>;

let cached: { at: number; body: StatsPayload } | null = null;
const CACHE_TTL_MS = 60_000;

function toCoins(satoshis: number): number {
  return satoshis / SATOSHI;
}

async function hashrateForWindow(windowSec: number): Promise<{ hashrate: number; shares: number }> {
  const cutoff = new Date(Date.now() - windowSec * 1000);
  const [row] = await db
    .select({
      shares: sql<number>`count(*)::int`,
      totalDiff: sql<number>`coalesce(sum(difficulty), 0)`,
    })
    .from(sharesTable)
    .where(gte(sharesTable.createdAt, cutoff));
  const diffSum = Number(row?.totalDiff ?? 0);
  return {
    hashrate: (diffSum * DIFF1_HASHES) / windowSec,
    shares: Number(row?.shares ?? 0),
  };
}

// GET /stats  ->  /api/stats
router.get("/stats", async (req, res): Promise<void> => {
  try {
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      res.setHeader("Cache-Control", "public, max-age=60");
      res.json(cached.body);
      return;
    }

    const activeCutoff = new Date(Date.now() - 15 * 60 * 1000);

    const [workersRow, minersRow, h15, h1h, h24h, blockStats, lastBlockRow, blocks24Row] = await Promise.all([
      db
        .select({ c: count() })
        .from(workersTable)
        .where(gte(workersTable.lastSeen, activeCutoff))
        .then((r) => r[0]),
      db
        .select({ c: sql<number>`count(distinct address)::int` })
        .from(workersTable)
        .where(gte(workersTable.lastSeen, activeCutoff))
        .then((r) => r[0]),
      hashrateForWindow(15 * 60),
      hashrateForWindow(60 * 60),
      hashrateForWindow(24 * 60 * 60),
      db
        .select({
          total: sql<number>`count(distinct height)::int`,
          lastFound: sql<string | null>`max(found_at)`,
        })
        .from(blocksTable)
        .then((r) => r[0]),
      db
        .select({
          height: blocksTable.height,
          hash: blocksTable.hash,
          reward: blocksTable.reward,
          foundAt: blocksTable.foundAt,
          finderAddress: blocksTable.finderAddress,
          mode: blocksTable.mode,
        })
        .from(blocksTable)
        .orderBy(desc(blocksTable.foundAt))
        .limit(10),
      db
        .select({ c: sql<number>`count(distinct height)::int` })
        .from(blocksTable)
        .where(gte(blocksTable.foundAt, new Date(Date.now() - 24 * 60 * 60 * 1000)))
        .then((r) => r[0]),
    ]);

    // Данные сети — best-effort, узел может быть недоступен.
    let networkHashrate = 0;
    let networkDifficulty = 0;
    let blockHeight = 0;
    try {
      const info = await getBlockchainInfo();
      const nh = info.networkhashps;
      networkHashrate = typeof nh === "object" && nh !== null ? Number((nh as { hps?: number }).hps ?? 0) : Number(nh ?? 0);
      networkDifficulty = Number(info.difficulty ?? 0);
      blockHeight = Number(info.blocks ?? 0);
    } catch {
      // node offline — оставляем нули
    }

    const lastBlock = lastBlockRow[0];

    const body: StatsPayload = {
      // Identity
      pool_name: POOL_NAME,
      pool_url: POOL_URL,
      coin: "LegacyCoin",
      ticker: "LBTC",
      algorithm: "yespower",
      payout_system: "PPLNS/SOLO",
      fee: POOL_FEE,
      stratum: {
        host: process.env["STRATUM_HOST"] ?? "forkex.life",
        solo_port: Number(process.env["STRATUM_SOLO_PORT"] ?? 3331),
        pplns_port: Number(process.env["STRATUM_PPLNS_PORT"] ?? 3333),
      },

      // Pool hashrate, H/s
      hashrate: Math.round(h15.hashrate),
      hashrate_1h: Math.round(h1h.hashrate),
      hashrate_24h: Math.round(h24h.hashrate),
      hashrate_unit: "H/s",

      // Participants
      workers: Number(workersRow?.c ?? 0),
      miners: Number(minersRow?.c ?? 0),

      // Blocks
      blocks_total: Number(blockStats?.total ?? 0),
      blocks_24h: Number(blocks24Row?.c ?? 0),
      lastblock: lastBlock ? Number(lastBlock.height) : null,
      lastblocktime: lastBlock ? Math.floor(new Date(lastBlock.foundAt).getTime() / 1000) : null,
      lastblockhash: lastBlock ? lastBlock.hash : null,
      lastblockreward: lastBlock ? toCoins(Number(lastBlock.reward)) : null,

      // Network
      block_height: blockHeight,
      network_hashrate: Math.round(networkHashrate),
      network_difficulty: networkDifficulty,

      // Detail
      recent_blocks: lastBlockRow.map((b) => ({
        height: Number(b.height),
        hash: b.hash,
        reward: toCoins(Number(b.reward)),
        finder: b.finderAddress,
        mode: b.mode,
        time: Math.floor(new Date(b.foundAt).getTime() / 1000),
      })),

      updated: new Date().toISOString(),
      cache_ttl: 60,
    };

    cached = { at: Date.now(), body };
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(body);
  } catch (err) {
    req.log.error({ err }, "getPublicStats failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
