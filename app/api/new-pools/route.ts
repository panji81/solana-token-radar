import { fetchNewPools } from "@/lib/coingecko";
import { sampleNewPools } from "@/lib/fixtures";
import { respondWithFallback } from "@/lib/respond";

export const dynamic = "force-dynamic";

export async function GET() {
  return respondWithFallback(() => fetchNewPools(1), sampleNewPools);
}
