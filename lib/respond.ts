import { NextResponse } from "next/server";
import { hasApiKey } from "./coingecko";
import { ATTRIBUTION, type ApiEnvelope } from "./types";

/**
 * Run a live CoinGecko fetch when a key is configured; otherwise (or on
 * upstream failure) return clearly-labeled sample data so the dashboard
 * always renders. The `source` field tells the UI which one it got.
 */
export async function respondWithFallback<T>(
  live: () => Promise<T>,
  sample: () => T,
): Promise<NextResponse> {
  const base = { attribution: ATTRIBUTION, fetchedAt: new Date().toISOString() };
  if (!hasApiKey()) {
    const body: ApiEnvelope<T> = { ...base, source: "sample", data: sample() };
    return NextResponse.json(body);
  }
  try {
    const data = await live();
    const body: ApiEnvelope<T> = { ...base, source: "live", data };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiEnvelope<T> = {
      ...base,
      source: "sample",
      warning: `Live CoinGecko data unavailable (${err instanceof Error ? err.message : "unknown error"}). Showing sample data.`,
      data: sample(),
    };
    return NextResponse.json(body);
  }
}
