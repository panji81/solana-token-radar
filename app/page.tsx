"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Attribution, SourceBanner } from "@/components/Attribution";
import { RiskBadge } from "@/components/RiskBadge";
import { ageLabel, pct, priceUsd, shortAddress, usd } from "@/lib/format";
import { assessPoolRisk } from "@/lib/risk";
import type { ApiEnvelope, PoolSummary } from "@/lib/types";

type Tab = "new" | "trending" | "screened";

const TABS: { id: Tab; label: string; endpoint: string; blurb: string }[] = [
  {
    id: "new",
    label: "New pools",
    endpoint: "/api/new-pools",
    blurb: "Freshest Solana pools from the last 48 hours — where launches (and rugs) happen first.",
  },
  {
    id: "trending",
    label: "Trending",
    endpoint: "/api/trending",
    blurb: "Solana pools with the most momentum over the last 24 hours.",
  },
  {
    id: "screened",
    label: "Screened (Megafilter)",
    endpoint: "/api/megafilter",
    blurb:
      "Analyst Megafilter screen: Solana pools with at least $10K liquidity and $5K 24h volume — the slice that survived first contact.",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("new");
  const [envelope, setEnvelope] = useState<ApiEnvelope<PoolSummary[]> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const endpoint = TABS.find((t) => t.id === tab)!.endpoint;
    fetch(endpoint)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return (await res.json()) as ApiEnvelope<PoolSummary[]>;
      })
      .then((data) => {
        if (!cancelled) setEnvelope(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load pools");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const pools = envelope?.data ?? [];
  const scored = useMemo(
    () => pools.map((pool) => ({ pool, risk: assessPoolRisk(pool) })),
    [pools],
  );

  const insights = useMemo(() => {
    if (scored.length === 0) return null;
    const highRisk = scored.filter((s) => s.risk.score >= 55).length;
    const under1h = scored.filter(
      (s) => s.pool.poolCreatedAt && Date.now() - new Date(s.pool.poolCreatedAt).getTime() < 3_600_000,
    ).length;
    const liqs = scored
      .map((s) => s.pool.liquidityUsd)
      .filter((v): v is number => v != null)
      .sort((a, b) => a - b);
    const medianLiq = liqs.length ? liqs[Math.floor(liqs.length / 2)] : null;
    const zeroSells = scored.filter((s) => (s.pool.buys24h ?? 0) > 0 && (s.pool.sells24h ?? 0) === 0).length;
    return { highRisk, under1h, medianLiq, zeroSells, total: scored.length };
  }, [scored]);

  const activeTab = TABS.find((t) => t.id === tab)!;

  return (
    <>
      <section className="hero">
        <h1>New Solana tokens, rug risk at a glance</h1>
        <p>
          Solana Token Radar watches fresh DEX pools on Solana and scores each one with a
          transparent risk model — every point is explained, so you see <em>why</em> a token
          looks dangerous, not just a number. Click any token for holder, authority, and
          honeypot checks.
        </p>
      </section>

      {envelope && <SourceBanner source={envelope.source} warning={envelope.warning} />}

      <nav className="tabs" aria-label="Pool feeds">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <p className="muted" style={{ marginTop: 0 }}>{activeTab.blurb}</p>

      {insights && (
        <section className="insight-grid" aria-label="Feed insights">
          <div className="insight">
            <div className="label">High / extreme risk</div>
            <div className="value">{insights.highRisk} / {insights.total}</div>
            <div className="note">pools scoring 55+ on the risk model</div>
          </div>
          <div className="insight">
            <div className="label">Under 1 hour old</div>
            <div className="value">{insights.under1h}</div>
            <div className="note">no track record yet — highest-risk window</div>
          </div>
          <div className="insight">
            <div className="label">Median liquidity</div>
            <div className="value">{usd(insights.medianLiq)}</div>
            <div className="note">half the feed is thinner than this</div>
          </div>
          <div className="insight">
            <div className="label">Zero-sell pools</div>
            <div className="value">{insights.zeroSells}</div>
            <div className="note">buys but no sells in 24h — honeypot pattern</div>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>{activeTab.label} on Solana</h2>
          <Attribution />
        </div>
        {loading ? (
          <div className="loading">Scanning Solana pools…</div>
        ) : error ? (
          <div className="error-box">{error}</div>
        ) : scored.length === 0 ? (
          <div className="loading">No pools returned for this feed right now.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Age</th>
                  <th>Price</th>
                  <th>24h %</th>
                  <th>Liquidity</th>
                  <th>FDV</th>
                  <th className="hide-mobile">24h volume</th>
                  <th className="hide-mobile">Buys / Sells 24h</th>
                  <th>Risk score</th>
                </tr>
              </thead>
              <tbody>
                {scored.map(({ pool, risk }) => (
                  <tr
                    key={pool.poolAddress + pool.baseToken.address}
                    onClick={() => router.push(`/token/${pool.baseToken.address}`)}
                    title={risk.reasons[0]?.label}
                  >
                    <td>
                      <div className="token-cell">
                        {pool.baseToken.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={pool.baseToken.imageUrl} alt="" width={28} height={28} />
                        ) : (
                          <span className="token-fallback">{pool.baseToken.symbol.slice(0, 2)}</span>
                        )}
                        <span>
                          <Link
                            href={`/token/${pool.baseToken.address}`}
                            className="token-name"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {pool.baseToken.symbol}
                          </Link>{" "}
                          <span className="muted">{pool.baseToken.name}</span>
                          <div className="token-sub">
                            {pool.dex ?? "DEX"} · {shortAddress(pool.baseToken.address)}
                          </div>
                        </span>
                      </div>
                    </td>
                    <td>{ageLabel(pool.poolCreatedAt)}</td>
                    <td>{priceUsd(pool.priceUsd)}</td>
                    <td className={(pool.priceChange24hPct ?? 0) >= 0 ? "pos" : "neg"}>
                      {pct(pool.priceChange24hPct)}
                    </td>
                    <td>{usd(pool.liquidityUsd)}</td>
                    <td>{usd(pool.fdvUsd)}</td>
                    <td className="hide-mobile">{usd(pool.volume24hUsd)}</td>
                    <td className="hide-mobile">
                      {pool.buys24h ?? "—"} / {pool.sells24h ?? "—"}
                    </td>
                    <td>
                      <RiskBadge risk={risk} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="muted" style={{ fontSize: "0.88rem" }}>
        Risk score 0–100 (higher = riskier) from liquidity, pool age, FDV/liquidity,
        buy/sell flow, and volume churn. Hover a score for its biggest driver, or open a
        token for the full breakdown including holders and mint/freeze authority.{" "}
        <Attribution />
      </p>
    </>
  );
}
