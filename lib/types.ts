export interface PoolSummary {
  poolAddress: string;
  poolName: string;
  dex: string | null;
  baseToken: {
    address: string;
    name: string;
    symbol: string;
    imageUrl: string | null;
  };
  quoteSymbol: string | null;
  priceUsd: number | null;
  liquidityUsd: number | null; // reserve_in_usd
  fdvUsd: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  priceChange24hPct: number | null;
  priceChange1hPct: number | null;
  buys24h: number | null;
  sells24h: number | null;
  buyers24h: number | null;
  sellers24h: number | null;
  poolCreatedAt: string | null; // ISO timestamp
}

export interface TokenDetail {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  description: string | null;
  priceUsd: number | null;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  totalReserveUsd: number | null;
  volume24hUsd: number | null;
  // From Token Info endpoint (security / holders)
  gtScore: number | null;
  gtVerified: boolean | null;
  holdersCount: number | null;
  top10HolderPct: number | null;
  mintAuthority: string | null; // "yes" | "no" | "unknown"
  freezeAuthority: string | null;
  isHoneypot: string | null; // "yes" | "no" | "unknown"
  developerHoldingPct: number | null;
  launchpadGraduationPct: number | null;
  topPool: PoolSummary | null;
}

export type DataSource = "live" | "sample";

export interface ApiEnvelope<T> {
  source: DataSource;
  /** Present when live data was requested but unavailable and sample data was substituted. */
  warning?: string;
  attribution: string;
  fetchedAt: string;
  data: T;
}

export const ATTRIBUTION = "Data by CoinGecko";
