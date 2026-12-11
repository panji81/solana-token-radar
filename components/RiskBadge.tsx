import type { RiskAssessment } from "@/lib/risk";

export function riskClass(band: RiskAssessment["band"]): string {
  switch (band) {
    case "Lower risk":
      return "risk-lower";
    case "Caution":
      return "risk-caution";
    case "High risk":
      return "risk-high";
    case "Extreme risk":
      return "risk-extreme";
  }
}

export function RiskBadge({ risk }: { risk: RiskAssessment }) {
  return (
    <span className={`risk-badge ${riskClass(risk.band)}`} title={risk.reasons[0]?.label}>
      {risk.score} · {risk.band}
    </span>
  );
}
