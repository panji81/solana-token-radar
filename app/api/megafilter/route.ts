import { fetchScreenedPools } from "@/lib/coingecko";
import { sampleScreenedPools } from "@/lib/fixtures";
import { respondWithFallback } from "@/lib/respond";

export const dynamic = "force-dynamic";

/**
 * Analyst-plan Megafilter screen: Solana pools with >= $10K liquidity and
 * >= $5K 24h volume, sorted by 6h trending — the "survived first contact"
 * slice of the long tail.
 */
export async function GET() {
  return respondWithFallback(
    () => fetchScreenedPools({ minLiquidityUsd: 10_000, minVolume24hUsd: 5_000 }),
    sampleScreenedPools,
  );
}
