import "server-only";
import type { PoolSummary, TokenDetail } from "./types";

/**
 * CoinGecko Onchain API client (server-side only).
 *
 * Analyst plan and above:
 *   Base URL : https://pro-api.coingecko.com/api/v3
 *   Auth     : `x-cg-pro-api-key` request header
 *   Network  : Solana network id is "solana"
 *
 * The key is read from COINGECKO_API_KEY and never sent to the browser.
 * Verified against docs.coingecko.com (Token Info, Onchain New & Trending
 * Pools, Megafilter, Querying Onchain Data) on 2026-12-11.
 */

const BASE_URL = "https://pro-api.coingecko.com/api/v3";
const NETWORK = "solana";

export function hasApiKey(): boolean {
  return Boolean(process.env.COINGECKO_API_KEY?.trim());
}

async function cgGet(path: string): Promise<unknown> {
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) throw new Error("COINGECKO_API_KEY is not set");
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "x-cg-pro-api-key": key, accept: "application/json" },
    // Pool data updates roughly every minute; cache briefly to save credits.
    next: { revalidate: 60 },
  });
  if (!res.ok) {
    throw new Error(`CoinGecko API ${res.status} for ${path.split("?")[0]}`);
  }
  return res.json();
}

// ---------- JSON:API parsing helpers ----------

type Json = Record<string, unknown>;

function asRecord(v: unknown): Json {
  return v && typeof v === "object" ? (v as Json) : {};
}
function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
function num(v: unknown): number | null {
  if (v == null) return null;
  const n = typeof v === "number" ? v : Number.parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
}
const HTML_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'",
};
/** CoinGecko sometimes returns HTML-escaped names (e.g. "Romeo &amp; juliet"). */
function decodeEntities(s: string): string {
  return s.replace(/&(#\d+|[a-zA-Z]+);/g, (m, code: string) => {
    if (HTML_ENTITIES[code]) return HTML_ENTITIES[code];
    if (code.startsWith("#")) {
      const n = Number(code.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return m;
  });
}
function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? decodeEntities(v) : null;
}

/** Relationship ids look like "solana_<address>"; strip the network prefix. */
function relAddress(rel: unknown): string | null {
  const id = str(asRecord(asRecord(rel).data).id);
  if (!id) return null;
  return id.startsWith(`${NETWORK}_`) ? id.slice(NETWORK.length + 1) : id;
}

function parsePools(payload: unknown): PoolSummary[] {
  const root = asRecord(payload);
  const included = new Map<string, Json>();
  for (const item of asArray(root.included)) {
    const rec = asRecord(item);
    const id = str(rec.id);
    if (id) included.set(id, asRecord(rec.attributes));
  }

  return asArray(root.data).map((item) => {
    const rec = asRecord(item);
    const a = asRecord(rec.attributes);
    const rel = asRecord(rec.relationships);

    const baseId = str(asRecord(asRecord(rel.base_token).data).id);
    const quoteId = str(asRecord(asRecord(rel.quote_token).data).id);
    const dexId = str(asRecord(asRecord(rel.dex).data).id);
    const base = baseId ? included.get(baseId) ?? {} : {};
    const quote = quoteId ? included.get(quoteId) ?? {} : {};
    const dex = dexId ? included.get(dexId) ?? {} : {};

    const volume = asRecord(a.volume_usd);
    const change = asRecord(a.price_change_percentage);
    const tx24 = asRecord(asRecord(a.transactions).h24);

    const poolName = str(a.name) ?? "Unknown pool";
    return {
      poolAddress: str(a.address) ?? "",
      poolName,
      dex: str(dex.name) ?? (dexId ? dexId.replace(/^solana_/, "") : null),
      baseToken: {
        address: str(base.address) ?? relAddress(rel.base_token) ?? "",
        name: str(base.name) ?? poolName.split("/")[0]?.trim() ?? "Unknown",
        symbol: str(base.symbol) ?? poolName.split("/")[0]?.trim() ?? "?",
        imageUrl: str(base.image_url),
      },
      quoteSymbol: str(quote.symbol),
      priceUsd: num(a.base_token_price_usd),
      liquidityUsd: num(a.reserve_in_usd),
      fdvUsd: num(a.fdv_usd),
      marketCapUsd: num(a.market_cap_usd),
      volume24hUsd: num(volume.h24),
      priceChange24hPct: num(change.h24),
      priceChange1hPct: num(change.h1),
      buys24h: num(tx24.buys),
      sells24h: num(tx24.sells),
      buyers24h: num(tx24.buyers),
      sellers24h: num(tx24.sellers),
      poolCreatedAt: str(a.pool_created_at),
    } satisfies PoolSummary;
  });
}

// ---------- Endpoints ----------

/** GET /onchain/networks/solana/new_pools — freshest Solana pools (past 48h). */
export async function fetchNewPools(page = 1): Promise<PoolSummary[]> {
  const payload = await cgGet(
    `/onchain/networks/${NETWORK}/new_pools?include=base_token,quote_token,dex&page=${page}`,
  );
  return parsePools(payload);
}

/** GET /onchain/networks/solana/trending_pools — trending Solana pools. */
export async function fetchTrendingPools(duration: "5m" | "1h" | "6h" | "24h" = "24h"): Promise<PoolSummary[]> {
  const payload = await cgGet(
    `/onchain/networks/${NETWORK}/trending_pools?include=base_token,quote_token,dex&duration=${duration}`,
  );
  return parsePools(payload);
}

/**
 * GET /onchain/pools/megafilter — Analyst-plan pool screening.
 * Solana pools with real liquidity and volume, sorted by 6h trending.
 */
export async function fetchScreenedPools(opts?: {
  minLiquidityUsd?: number;
  minVolume24hUsd?: number;
}): Promise<PoolSummary[]> {
  const params = new URLSearchParams({
    page: "1",
    networks: NETWORK,
    include: "base_token,quote_token,dex",
    sort: "h6_trending",
    reserve_in_usd_min: String(opts?.minLiquidityUsd ?? 10_000),
    h24_volume_usd_min: String(opts?.minVolume24hUsd ?? 5_000),
  });
  const payload = await cgGet(`/onchain/pools/megafilter?${params.toString()}`);
  return parsePools(payload);
}

/**
 * Token detail = Token Data (market) + Token Info (security/holders).
 *   GET /onchain/networks/solana/tokens/{address}?include=top_pools
 *   GET /onchain/networks/solana/tokens/{address}/info
 */
export async function fetchTokenDetail(address: string): Promise<TokenDetail> {
  const [tokenPayload, infoPayload] = await Promise.all([
    cgGet(`/onchain/networks/${NETWORK}/tokens/${encodeURIComponent(address)}?include=top_pools`),
    cgGet(`/onchain/networks/${NETWORK}/tokens/${encodeURIComponent(address)}/info`).catch(() => null),
  ]);

  const root = asRecord(tokenPayload);
  const a = asRecord(asRecord(root.data).attributes);
  const volume = asRecord(a.volume_usd);

  // included[] carries the top pools when include=top_pools.
  const topPools = parsePools({ data: asArray(root.included).filter((i) => asRecord(i).type === "pool"), included: [] });
  const topPool = topPools[0] ?? null;

  const info = asRecord(asRecord(infoPayload).data);
  const ia = asRecord(info.attributes);
  const holders = asRecord(ia.holders);
  const distribution = asRecord(holders.distribution_percentage);
  const launchpad = asRecord(ia.launchpad_details);

  return {
    address,
    name: str(a.name) ?? str(ia.name) ?? "Unknown token",
    symbol: str(a.symbol) ?? str(ia.symbol) ?? "?",
    imageUrl: str(a.image_url) ?? str(ia.image_url),
    description: str(ia.description),
    priceUsd: num(a.price_usd),
    fdvUsd: num(a.fdv_usd),
    marketCapUsd: num(a.market_cap_usd),
    totalReserveUsd: num(a.total_reserve_in_usd),
    volume24hUsd: num(volume.h24),
    gtScore: num(ia.gt_score),
    gtVerified: typeof ia.gt_verified === "boolean" ? ia.gt_verified : null,
    holdersCount: num(holders.count),
    top10HolderPct: num(distribution.top_10),
    mintAuthority: str(ia.mint_authority),
    freezeAuthority: str(ia.freeze_authority),
    isHoneypot: str(ia.is_honeypot),
    developerHoldingPct: num(ia.developer_holding_percentage),
    launchpadGraduationPct: num(launchpad.graduation_percentage),
    topPool,
  };
}
