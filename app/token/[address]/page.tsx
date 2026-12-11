"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Attribution, SourceBanner } from "@/components/Attribution";
import { RiskBadge } from "@/components/RiskBadge";
import { ageLabel, num, pct, priceUsd, usd } from "@/lib/format";
import { assessTokenRisk } from "@/lib/risk";
import type { ApiEnvelope, TokenDetail } from "@/lib/types";

function authorityLabel(v: string | null): { text: string; className: string } {
  if (v === "yes") return { text: "Still active ⚠", className: "neg" };
  if (v === "no") return { text: "Revoked ✓", className: "pos" };
  return { text: "Unknown", className: "muted" };
}

export default function TokenPage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = use(params);
  const [envelope, setEnvelope] = useState<ApiEnvelope<TokenDetail> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/token/${encodeURIComponent(address)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return (await res.json()) as ApiEnvelope<TokenDetail>;
      })
      .then((data) => {
        if (!cancelled) setEnvelope(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load token");
      });
    return () => {
      cancelled = true;
    };
  }, [address]);

  const token = envelope?.data ?? null;
  const risk = useMemo(() => (token ? assessTokenRisk(token) : null), [token]);

  return (
    <>
      <Link href="/" className="back-link">← Back to radar</Link>

      {envelope && <SourceBanner source={envelope.source} warning={envelope.warning} />}

      {error ? (
        <div className="error-box">{error}</div>
      ) : !token || !risk ? (
        <div className="loading">Loading token checks…</div>
      ) : (
        <>
          <section className="hero">
            <h1>
              {token.symbol} <span className="muted" style={{ fontSize: "0.55em" }}>{token.name}</span>
            </h1>
            <p className="mono">{token.address}</p>
            {token.description && <p>{token.description}</p>}
          </section>

          <section className="panel" style={{ padding: 16 }}>
            <div className="score-hero">
              <div className="score-ring">
                <div>
                  <div className="score">{risk.score}</div>
                  <div className="of">/ 100 risk</div>
                </div>
              </div>
              <div>
                <RiskBadge risk={risk} />
                <p className="muted" style={{ maxWidth: 640, marginBottom: 0 }}>
                  {risk.reasons[0]?.label}. Every point in this score is explained below —
                  disagree with a weight and you can still use the underlying facts.{" "}
                  <Attribution />
                </p>
              </div>
            </div>
          </section>

          <section className="detail-grid" aria-label="Market stats">
            <div className="stat">
              <div className="label">Price</div>
              <div className="value">{priceUsd(token.priceUsd)}</div>
              <div className="note">
                24h {pct(token.topPool?.priceChange24hPct)} · 1h {pct(token.topPool?.priceChange1hPct)}
              </div>
            </div>
            <div className="stat">
              <div className="label">Liquidity (all pools)</div>
              <div className="value">{usd(token.totalReserveUsd)}</div>
              <div className="note">top pool {usd(token.topPool?.liquidityUsd)} on {token.topPool?.dex ?? "—"}</div>
            </div>
            <div className="stat">
              <div className="label">FDV / Market cap</div>
              <div className="value">{usd(token.fdvUsd)}</div>
              <div className="note">market cap {usd(token.marketCapUsd)}</div>
            </div>
            <div className="stat">
              <div className="label">24h volume</div>
              <div className="value">{usd(token.volume24hUsd)}</div>
              <div className="note">
                {num(token.topPool?.buys24h)} buys / {num(token.topPool?.sells24h)} sells (top pool)
              </div>
            </div>
            <div className="stat">
              <div className="label">Pool age</div>
              <div className="value">{ageLabel(token.topPool?.poolCreatedAt)}</div>
              <div className="note">{token.topPool?.poolName ?? "—"}</div>
            </div>
            <div className="stat">
              <div className="label">Holders</div>
              <div className="value">{num(token.holdersCount)}</div>
              <div className="note">
                top 10 hold {token.top10HolderPct != null ? `${token.top10HolderPct.toFixed(1)}%` : "—"} of supply
              </div>
            </div>
          </section>

          <section className="detail-grid" aria-label="Security checks">
            <div className="stat">
              <div className="label">Mint authority</div>
              <div className={`value ${authorityLabel(token.mintAuthority).className}`}>
                {authorityLabel(token.mintAuthority).text}
              </div>
              <div className="note">active = supply can be inflated</div>
            </div>
            <div className="stat">
              <div className="label">Freeze authority</div>
              <div className={`value ${authorityLabel(token.freezeAuthority).className}`}>
                {authorityLabel(token.freezeAuthority).text}
              </div>
              <div className="note">active = your tokens can be frozen</div>
            </div>
            <div className="stat">
              <div className="label">Honeypot</div>
              <div className={`value ${token.isHoneypot === "yes" ? "neg" : token.isHoneypot === "no" ? "pos" : "muted"}`}>
                {token.isHoneypot === "yes" ? "Flagged ⚠" : token.isHoneypot === "no" ? "Not flagged ✓" : "Unknown"}
              </div>
              <div className="note">CoinGecko / GeckoTerminal check</div>
            </div>
            <div className="stat">
              <div className="label">GT Score</div>
              <div className="value">{token.gtScore != null ? `${token.gtScore.toFixed(0)} / 100` : "—"}</div>
              <div className="note">{token.gtVerified ? "GT Verified metadata" : "metadata not GT Verified"}</div>
            </div>
            <div className="stat">
              <div className="label">Developer holding</div>
              <div className="value">
                {token.developerHoldingPct != null ? `${token.developerHoldingPct.toFixed(1)}%` : "—"}
              </div>
              <div className="note">share still held by the dev wallet</div>
            </div>
            <div className="stat">
              <div className="label">Launchpad graduation</div>
              <div className="value">
                {token.launchpadGraduationPct != null ? `${token.launchpadGraduationPct.toFixed(0)}%` : "—"}
              </div>
              <div className="note">bonding-curve progress, when applicable</div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Why this score? Every point, explained</h2>
              <Attribution />
            </div>
            <ul className="reasons">
              {risk.reasons.map((reason, i) => (
                <li key={i}>
                  <span className={`points ${reason.points > 0 ? "bad" : reason.points < 0 ? "good" : "neutral"}`}>
                    {reason.points > 0 ? `+${reason.points}` : reason.points}
                  </span>
                  <span>{reason.label}</span>
                </li>
              ))}
            </ul>
          </section>

          <p className="muted" style={{ fontSize: "0.88rem" }}>
            Holder distribution includes all wallet types (CEX, treasury, etc.) and holder
            data is in beta on CoinGecko&apos;s side. This is a screening aid, not financial
            advice — always verify the mint address before trading. <Attribution />
          </p>
        </>
      )}
    </>
  );
}
