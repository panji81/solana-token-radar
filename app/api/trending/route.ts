import { fetchTrendingPools } from "@/lib/coingecko";
import { sampleTrendingPools } from "@/lib/fixtures";
import { respondWithFallback } from "@/lib/respond";

export const dynamic = "force-dynamic";

export async function GET() {
  return respondWithFallback(() => fetchTrendingPools("24h"), sampleTrendingPools);
}
