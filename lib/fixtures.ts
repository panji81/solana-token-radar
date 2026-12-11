import type { PoolSummary, TokenDetail } from "./types";

/**
 * SAMPLE DATA — fictional tokens, shown only when no COINGECKO_API_KEY is
 * configured (or the live API is unreachable). Every view that renders this
 * data is labeled "Sample data" in the UI. Addresses are illustrative
 * placeholders, not real mints.
 */

function minutesAgo(min: number): string {
  return new Date(Date.now() - min * 60_000).toISOString();
}

function pool(
  partial: Partial<PoolSummary> & Pick<PoolSummary, "poolName" | "baseToken">,
): PoolSummary {
  return {
    poolAddress: `SamplePool${partial.baseToken.symbol}1111111111111111111111`,
    dex: "raydium",
    quoteSymbol: "SOL",
    priceUsd: 0.00042,
    liquidityUsd: 12_000,
    fdvUsd: 420_000,
    marketCapUsd: 380_000,
    volume24hUsd: 85_000,
    priceChange24hPct: 42.5,
    priceChange1hPct: 6.2,
    buys24h: 320,
    sells24h: 210,
    buyers24h: 260,
    sellers24h: 170,
    poolCreatedAt: minutesAgo(180),
    ...partial,
  };
}

export function sampleNewPools(): PoolSummary[] {
  return [
    pool({
      poolName: "SAMPLE CAT / SOL",
      baseToken: { address: "Samp1eCatMint11111111111111111111111111pump", name: "Sample Cat", symbol: "SCAT", imageUrl: null },
      dex: "pumpfun",
      priceUsd: 0.000031,
      liquidityUsd: 4_200,
      fdvUsd: 31_000,
      marketCapUsd: null,
      volume24hUsd: 18_500,
      priceChange24hPct: 210.4,
      priceChange1hPct: 88.1,
      buys24h: 540,
      sells24h: 390,
      buyers24h: 410,
      sellers24h: 300,
      poolCreatedAt: minutesAgo(24),
    }),
    pool({
      poolName: "MOON SAMPLE / SOL",
      baseToken: { address: "MoonSamp1eMint1111111111111111111111111pump", name: "Moon Sample", symbol: "MSAMP", imageUrl: null },
      dex: "pumpfun",
      priceUsd: 0.0000087,
      liquidityUsd: 850,
      fdvUsd: 8_700,
      marketCapUsd: null,
      volume24hUsd: 2_300,
      priceChange24hPct: -64.2,
      priceChange1hPct: -31.0,
      buys24h: 95,
      sells24h: 140,
      buyers24h: 70,
      sellers24h: 110,
      poolCreatedAt: minutesAgo(57),
    }),
    pool({
      poolName: "RADAR SAMPLE / SOL",
      baseToken: { address: "RadarSamp1eMint11111111111111111111111111", name: "Radar Sample", symbol: "RADAR", imageUrl: null },
      dex: "raydium",
      priceUsd: 0.00124,
      liquidityUsd: 96_000,
      fdvUsd: 1_240_000,
      marketCapUsd: 1_100_000,
      volume24hUsd: 410_000,
      priceChange24hPct: 18.9,
      priceChange1hPct: 2.4,
      buys24h: 1_850,
      sells24h: 1_420,
      buyers24h: 1_300,
      sellers24h: 1_050,
      poolCreatedAt: minutesAgo(60 * 9),
    }),
    pool({
      poolName: "ZERO SELL SAMPLE / SOL",
      baseToken: { address: "ZeroSe11Samp1eMint11111111111111111111111", name: "Zero Sell Sample", symbol: "ZSELL", imageUrl: null },
      dex: "meteora",
      priceUsd: 0.00051,
      liquidityUsd: 7_800,
      fdvUsd: 510_000,
      marketCapUsd: null,
      volume24hUsd: 64_000,
      priceChange24hPct: 512.0,
      priceChange1hPct: 140.0,
      buys24h: 610,
      sells24h: 0,
      buyers24h: 480,
      sellers24h: 0,
      poolCreatedAt: minutesAgo(130),
    }),
    pool({
      poolName: "STEADY SAMPLE / USDC",
      baseToken: { address: "SteadySamp1eMint1111111111111111111111111", name: "Steady Sample", symbol: "STEADY", imageUrl: null },
      dex: "orca",
      quoteSymbol: "USDC",
      priceUsd: 0.842,
      liquidityUsd: 640_000,
      fdvUsd: 8_420_000,
      marketCapUsd: 7_900_000,
      volume24hUsd: 920_000,
      priceChange24hPct: 3.1,
      priceChange1hPct: 0.4,
      buys24h: 4_200,
      sells24h: 3_900,
      buyers24h: 2_800,
      sellers24h: 2_600,
      poolCreatedAt: minutesAgo(60 * 24 * 45),
    }),
  ];
}

export function sampleTrendingPools(): PoolSummary[] {
  const pools = sampleNewPools();
  // Reorder + tweak so the trending tab reads differently from "new".
  return [pools[4], pools[2], pools[0], pools[3], pools[1]];
}

export function sampleScreenedPools(): PoolSummary[] {
  // Megafilter sample: only pools passing liquidity/volume floors.
  return sampleNewPools().filter(
    (p) => (p.liquidityUsd ?? 0) >= 10_000 && (p.volume24hUsd ?? 0) >= 5_000,
  );
}

const SAMPLE_DETAILS: Record<string, Partial<TokenDetail>> = {
  Samp1eCatMint11111111111111111111111111pump: {
    description: "Fictional sample token used to demonstrate the detail view without an API key.",
    gtScore: 48.2,
    gtVerified: false,
    holdersCount: 612,
    top10HolderPct: 44.6,
    mintAuthority: "no",
    freezeAuthority: "no",
    isHoneypot: "unknown",
    developerHoldingPct: 6.4,
    launchpadGraduationPct: 72,
  },
  MoonSamp1eMint1111111111111111111111111pump: {
    description: "Fictional sample token with deliberately weak safety signals.",
    gtScore: 21.5,
    gtVerified: false,
    holdersCount: 84,
    top10HolderPct: 68.9,
    mintAuthority: "yes",
    freezeAuthority: "yes",
    isHoneypot: "unknown",
    developerHoldingPct: 22.1,
    launchpadGraduationPct: 18,
  },
  RadarSamp1eMint11111111111111111111111111: {
    description: "Fictional sample token with mid-range safety signals.",
    gtScore: 66.8,
    gtVerified: true,
    holdersCount: 3_480,
    top10HolderPct: 31.2,
    mintAuthority: "no",
    freezeAuthority: "no",
    isHoneypot: "no",
    developerHoldingPct: 2.1,
    launchpadGraduationPct: 100,
  },
  ZeroSe11Samp1eMint11111111111111111111111: {
    description: "Fictional sample token demonstrating the zero-sells honeypot warning.",
    gtScore: 18.0,
    gtVerified: false,
    holdersCount: 455,
    top10HolderPct: 57.3,
    mintAuthority: "no",
    freezeAuthority: "yes",
    isHoneypot: "yes",
    developerHoldingPct: 15.8,
    launchpadGraduationPct: null,
  },
  SteadySamp1eMint1111111111111111111111111: {
    description: "Fictional sample token with strong safety signals.",
    gtScore: 84.6,
    gtVerified: true,
    holdersCount: 21_900,
    top10HolderPct: 19.4,
    mintAuthority: "no",
    freezeAuthority: "no",
    isHoneypot: "no",
    developerHoldingPct: 0.8,
    launchpadGraduationPct: 100,
  },
};

export function sampleTokenDetail(address: string): TokenDetail {
  const pools = sampleNewPools();
  const topPool = pools.find((p) => p.baseToken.address === address) ?? pools[0];
  const extra = SAMPLE_DETAILS[address] ?? {};
  return {
    address,
    name: topPool.baseToken.name,
    symbol: topPool.baseToken.symbol,
    imageUrl: null,
    description: extra.description ?? "Sample token detail (no API key configured).",
    priceUsd: topPool.priceUsd,
    fdvUsd: topPool.fdvUsd,
    marketCapUsd: topPool.marketCapUsd,
    totalReserveUsd: topPool.liquidityUsd,
    volume24hUsd: topPool.volume24hUsd,
    gtScore: extra.gtScore ?? null,
    gtVerified: extra.gtVerified ?? null,
    holdersCount: extra.holdersCount ?? null,
    top10HolderPct: extra.top10HolderPct ?? null,
    mintAuthority: extra.mintAuthority ?? null,
    freezeAuthority: extra.freezeAuthority ?? null,
    isHoneypot: extra.isHoneypot ?? null,
    developerHoldingPct: extra.developerHoldingPct ?? null,
    launchpadGraduationPct: extra.launchpadGraduationPct ?? null,
    topPool,
  };
}
