import type { PoolSummary, TokenDetail } from "./types";

export interface RiskReason {
  label: string;
  points: number; // points added to risk (negative = safer)
  severity: "high" | "medium" | "low" | "good";
}

export interface RiskAssessment {
  /** 0 (safest) – 100 (riskiest). Transparent: every point is explained in `reasons`. */
  score: number;
  band: "Lower risk" | "Caution" | "High risk" | "Extreme risk";
  reasons: RiskReason[];
}

/**
 * Transparent, rule-based rug-risk score.
 *
 * This is deliberately NOT a black box: each signal adds or subtracts a
 * published number of points and produces a human-readable reason, so a
 * trader can disagree with a weight and still use the underlying facts.
 * It is a screening aid, not financial advice.
 */
export function assessPoolRisk(pool: PoolSummary, now = Date.now()): RiskAssessment {
  const reasons: RiskReason[] = [];
  let score = 20; // every brand-new long-tail token starts with baseline risk

  const liq = pool.liquidityUsd;
  if (liq == null) {
    reasons.push({ label: "Liquidity unknown — treat as unverified", points: 15, severity: "medium" });
    score += 15;
  } else if (liq < 1_000) {
    reasons.push({ label: `Liquidity only $${fmt(liq)} — a single sell can crash the price`, points: 30, severity: "high" });
    score += 30;
  } else if (liq < 10_000) {
    reasons.push({ label: `Thin liquidity ($${fmt(liq)}) — exits will slip hard`, points: 20, severity: "high" });
    score += 20;
  } else if (liq < 50_000) {
    reasons.push({ label: `Modest liquidity ($${fmt(liq)})`, points: 10, severity: "medium" });
    score += 10;
  } else if (liq >= 250_000) {
    reasons.push({ label: `Deep liquidity ($${fmt(liq)})`, points: -10, severity: "good" });
    score -= 10;
  } else {
    reasons.push({ label: `Reasonable liquidity ($${fmt(liq)})`, points: 0, severity: "low" });
  }

  const ageHours = pool.poolCreatedAt
    ? (now - new Date(pool.poolCreatedAt).getTime()) / 3_600_000
    : null;
  if (ageHours == null) {
    reasons.push({ label: "Pool age unknown", points: 5, severity: "low" });
    score += 5;
  } else if (ageHours < 1) {
    reasons.push({ label: `Pool is ${Math.max(1, Math.round(ageHours * 60))} min old — no track record yet`, points: 20, severity: "high" });
    score += 20;
  } else if (ageHours < 6) {
    reasons.push({ label: `Pool is ${ageHours.toFixed(1)}h old — still in the highest-risk window`, points: 12, severity: "medium" });
    score += 12;
  } else if (ageHours < 24) {
    reasons.push({ label: `Pool is ${ageHours.toFixed(0)}h old`, points: 6, severity: "low" });
    score += 6;
  } else if (ageHours >= 24 * 30) {
    reasons.push({ label: `Pool has survived ${Math.round(ageHours / 24)} days`, points: -8, severity: "good" });
    score -= 8;
  }

  if (pool.fdvUsd != null && liq != null && liq > 0) {
    const ratio = pool.fdvUsd / liq;
    if (ratio > 100) {
      reasons.push({ label: `FDV is ${ratio.toFixed(0)}× liquidity — valuation is mostly air`, points: 15, severity: "high" });
      score += 15;
    } else if (ratio > 30) {
      reasons.push({ label: `FDV is ${ratio.toFixed(0)}× liquidity`, points: 8, severity: "medium" });
      score += 8;
    } else if (ratio <= 10) {
      reasons.push({ label: `FDV/liquidity ratio is contained (${ratio.toFixed(1)}×)`, points: -4, severity: "good" });
      score -= 4;
    }
  }

  const buys = pool.buys24h ?? 0;
  const sells = pool.sells24h ?? 0;
  if (buys + sells >= 20) {
    const sellShare = sells / (buys + sells);
    if (sells === 0) {
      reasons.push({ label: "Zero sells in 24h — possible honeypot or one-sided wash flow", points: 18, severity: "high" });
      score += 18;
    } else if (sellShare > 0.65) {
      reasons.push({ label: `Sellers dominate (${buys} buys vs ${sells} sells in 24h)`, points: 8, severity: "medium" });
      score += 8;
    } else if (sellShare < 0.35) {
      reasons.push({ label: `Buyers dominate (${buys} buys vs ${sells} sells in 24h) — momentum, but watch for a flip`, points: 2, severity: "low" });
      score += 2;
    } else {
      reasons.push({ label: `Two-sided flow (${buys} buys vs ${sells} sells in 24h)`, points: -4, severity: "good" });
      score -= 4;
    }
  } else if (buys + sells > 0) {
    reasons.push({ label: `Very little trading (${buys + sells} txns in 24h) — price is easy to move`, points: 8, severity: "medium" });
    score += 8;
  }

  if (pool.volume24hUsd != null && liq != null && liq > 0) {
    const turnover = pool.volume24hUsd / liq;
    if (turnover > 20) {
      reasons.push({ label: `24h volume is ${turnover.toFixed(0)}× liquidity — churn/wash-trading pattern`, points: 10, severity: "medium" });
      score += 10;
    }
  }

  return finalize(score, reasons);
}

/** Pool risk + token-level security signals from CoinGecko Token Info. */
export function assessTokenRisk(token: TokenDetail, now = Date.now()): RiskAssessment {
  const base = token.topPool
    ? assessPoolRisk(token.topPool, now)
    : { score: 35, band: "Caution" as const, reasons: [{ label: "No top pool data available", points: 15, severity: "medium" as const }] };

  const reasons = [...base.reasons];
  let score = base.score;

  if (token.isHoneypot === "yes") {
    reasons.push({ label: "Flagged as a honeypot — sells may be blocked", points: 40, severity: "high" });
    score += 40;
  } else if (token.isHoneypot === "no") {
    reasons.push({ label: "Not flagged as a honeypot", points: -4, severity: "good" });
    score -= 4;
  }

  if (token.mintAuthority === "yes") {
    reasons.push({ label: "Mint authority still active — supply can be inflated", points: 18, severity: "high" });
    score += 18;
  } else if (token.mintAuthority === "no") {
    reasons.push({ label: "Mint authority revoked", points: -6, severity: "good" });
    score -= 6;
  }

  if (token.freezeAuthority === "yes") {
    reasons.push({ label: "Freeze authority still active — your tokens can be frozen", points: 18, severity: "high" });
    score += 18;
  } else if (token.freezeAuthority === "no") {
    reasons.push({ label: "Freeze authority revoked", points: -6, severity: "good" });
    score -= 6;
  }

  if (token.holdersCount != null) {
    if (token.holdersCount < 100) {
      reasons.push({ label: `Only ${token.holdersCount} holders — exit liquidity depends on a handful of wallets`, points: 14, severity: "high" });
      score += 14;
    } else if (token.holdersCount < 1_000) {
      reasons.push({ label: `${fmt(token.holdersCount)} holders`, points: 6, severity: "medium" });
      score += 6;
    } else if (token.holdersCount >= 10_000) {
      reasons.push({ label: `${fmt(token.holdersCount)} holders — broad distribution`, points: -8, severity: "good" });
      score -= 8;
    }
  }

  if (token.top10HolderPct != null) {
    if (token.top10HolderPct > 60) {
      reasons.push({ label: `Top 10 wallets hold ${token.top10HolderPct.toFixed(1)}% of supply — one dump ends it`, points: 18, severity: "high" });
      score += 18;
    } else if (token.top10HolderPct > 40) {
      reasons.push({ label: `Top 10 wallets hold ${token.top10HolderPct.toFixed(1)}% of supply`, points: 10, severity: "medium" });
      score += 10;
    } else if (token.top10HolderPct <= 25) {
      reasons.push({ label: `Top 10 wallets hold ${token.top10HolderPct.toFixed(1)}% — reasonably distributed`, points: -5, severity: "good" });
      score -= 5;
    }
  }

  if (token.developerHoldingPct != null && token.developerHoldingPct > 10) {
    reasons.push({ label: `Developer wallet still holds ${token.developerHoldingPct.toFixed(1)}%`, points: 10, severity: "medium" });
    score += 10;
  }

  if (token.gtScore != null) {
    if (token.gtScore < 40) {
      reasons.push({ label: `GT Score ${token.gtScore.toFixed(0)}/100 — weak trust signals`, points: 10, severity: "medium" });
      score += 10;
    } else if (token.gtScore >= 75) {
      reasons.push({ label: `GT Score ${token.gtScore.toFixed(0)}/100 — strong trust signals`, points: -8, severity: "good" });
      score -= 8;
    }
  }

  if (token.gtVerified) {
    reasons.push({ label: "GT Verified metadata", points: -4, severity: "good" });
    score -= 4;
  }

  return finalize(score, reasons);
}

function finalize(raw: number, reasons: RiskReason[]): RiskAssessment {
  const score = Math.max(0, Math.min(100, Math.round(raw)));
  const band =
    score >= 75 ? "Extreme risk" : score >= 55 ? "High risk" : score >= 35 ? "Caution" : "Lower risk";
  // Highest-impact reasons first so the insight reads top-down.
  reasons.sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
  return { score, band, reasons };
}

function fmt(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}
