import { fetchTokenDetail } from "@/lib/coingecko";
import { sampleTokenDetail } from "@/lib/fixtures";
import { respondWithFallback } from "@/lib/respond";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ address: string }> },
) {
  const { address } = await params;
  return respondWithFallback(
    () => fetchTokenDetail(address),
    () => sampleTokenDetail(address),
  );
}
