# Solana Token Radar

Spot newly launched Solana tokens and judge rug risk at a glance — with a
transparent risk score that explains every point, instead of a black-box number.

Built for the **CoinGecko × Superteam "Long Tail Analytics"** hackathon track.

![Solana Token Radar dashboard — new pools feed with insight strip and risk badges](docs/screenshots/dashboard-new-pools.png)

*New pools feed: live insight strip (share high/extreme risk, pools under an
hour old, median liquidity, zero-sell pools) over the freshest Solana pools,
each with an explained 0–100 risk score. Data by CoinGecko.*

![Screened feed — CoinGecko Analyst Megafilter](docs/screenshots/dashboard-screened.png)

*Screened feed: Analyst Megafilter slice (≥$10K liquidity, ≥$5K 24h volume)
— the part of the long tail that survived first contact.*

![Token detail — holders, authorities, honeypot check](docs/screenshots/token-detail.png)

*Token detail: price, liquidity, holders and top-10 concentration, mint/freeze
authority, honeypot flag, GT Score.*

![Risk score breakdown — every point explained](docs/screenshots/token-risk-breakdown.png)

*Why this score? Every point of the risk score, explained — disagree with a
weight and still use the facts underneath.*

## Features

- **New pools feed** — freshest Solana DEX pools (past 48h): token, pool age,
  liquidity, FDV/market cap, 24h volume, price change, buy/sell counts.
- **Trending pools** — Solana pools with the most 24h momentum.
- **Screened feed (Megafilter)** — Analyst-plan screening for Solana pools with
  at least $10K liquidity and $5K 24h volume, sorted by 6h trending: the slice
  of the long tail that survived first contact.
- **Feed insights, not just rows** — how much of the feed is high-risk, how
  much is under an hour old, median liquidity, and zero-sell (honeypot-pattern)
  pools, computed live from the feed.
- **Per-token detail** — holders count, top-10 holder concentration, liquidity,
  pool age, buy/sell counts, mint/freeze authority, honeypot flag, developer
  holding, launchpad graduation, and GT Score.
- **Transparent risk score (0–100)** — rule-based and fully explained: thin
  liquidity, very young pool, FDV/liquidity extremes, one-sided flow,
  volume churn, holder concentration, active authorities, and more. Every
  point shows its reason, so you can disagree with a weight and still use the
  underlying facts.
- **CoinGecko attribution** on every data view ("Data by CoinGecko").
- **Runs without a key** — with no API key configured, the app renders clearly
  labeled fictional sample data so anyone can clone and run it. Add a key and
  the same views switch to live data.

## Setup

Requirements: Node.js 18.18+ (developed on Node 24).

```bash
npm install
cp .env.example .env.local   # then paste your CoinGecko Analyst API key
npm run dev                  # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

Deploys cleanly to Vercel: import the repo, set `COINGECKO_API_KEY` in the
project's environment variables, deploy. No other configuration needed.

### Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `COINGECKO_API_KEY` | For live data | CoinGecko **Analyst plan or above** key. Server-side only — it is read in API routes and never sent to the browser. Never prefix it with `NEXT_PUBLIC_`, never commit a real key. Without it, the app shows labeled sample data. |

See `.env.example` (variable name only, no value).

## How CoinGecko API is used

All data comes from the **CoinGecko Onchain API** (Analyst plan):
base URL `https://pro-api.coingecko.com/api/v3`, authenticated with the
`x-cg-pro-api-key` header, Solana network id `solana`. Calls are made
server-side from Next.js API routes (`app/api/*`) via `lib/coingecko.ts`, so
the key never reaches the browser or the repo. Responses are cached for 60s
(pool data updates roughly every minute) to conserve credits.

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/networks/solana/new_pools?include=base_token,quote_token,dex` | New pools feed: freshest Solana pools with liquidity (`reserve_in_usd`), FDV, volume, price change, buy/sell counts, pool creation time |
| `GET /onchain/networks/solana/trending_pools?include=base_token,quote_token,dex&duration=24h` | Trending pools feed |
| `GET /onchain/pools/megafilter?networks=solana&include=base_token,quote_token,dex&sort=h6_trending&reserve_in_usd_min=10000&h24_volume_usd_min=5000` | Screened feed (Analyst-plan Megafilter): liquidity/volume floors + trending sort |
| `GET /onchain/networks/solana/tokens/{address}?include=top_pools` | Token market data: price, FDV, market cap, total reserve across pools, 24h volume, top pool |
| `GET /onchain/networks/solana/tokens/{address}/info` | Token security & holders: `gt_score`, `gt_verified`, `holders.count`, holder distribution (`top_10`, …), `mint_authority`, `freeze_authority`, `is_honeypot`, `developer_holding_percentage`, launchpad graduation |

The risk model (`lib/risk.ts`) is our own transparent layer on top of these
fields; CoinGecko supplies the facts, the score explains itself.

Attribution: "Data by CoinGecko" (linking to coingecko.com/en/api) appears in
the header, on every data panel, and in the footer.

## How Solana is used

Solana is the core of the product, not an add-on:

- Every feed is **Solana-only** (`networks=solana` / `/networks/solana/...`):
  newly created pools across Solana DEXes (Raydium, Orca, Meteora, Pump.fun
  launchpad pools, …) as they appear on-chain.
- Token detail is keyed by **Solana mint address** and surfaces Solana-native
  safety signals that decide whether a long-tail token is tradable: mint
  authority and freeze authority status, holder count and top-10 concentration,
  developer-wallet holding, and launchpad (bonding curve) graduation progress.
- The risk model is tuned for Solana long-tail dynamics: pools that are minutes
  old, thin SOL-quoted liquidity, FDV far above reserve depth, and one-sided
  buy flow with zero sells.

## Project structure

```
app/
  page.tsx                 Dashboard (tabs, insights, pool table)
  token/[address]/page.tsx Token detail + explained risk score
  api/                     Server routes proxying CoinGecko (key stays server-side)
lib/
  coingecko.ts             CoinGecko Onchain API client + response parsing
  risk.ts                  Transparent risk model (every point explained)
  fixtures.ts              Clearly-labeled sample data for keyless runs
  format.ts / types.ts     Formatting helpers and shared types
components/                Attribution, source banner, risk badge
```

## Disclaimer

Risk scores are a screening aid based on public onchain data, not financial
advice. Holder data is in beta on CoinGecko's side and distribution percentages
include all wallet types (CEX, treasury, etc.). Always verify the mint address
before trading.

Data by [CoinGecko](https://www.coingecko.com/en/api).
