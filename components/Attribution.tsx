export function Attribution() {
  return (
    <span className="attribution">
      Data by{" "}
      <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
        CoinGecko
      </a>
    </span>
  );
}

export function SourceBanner({
  source,
  warning,
}: {
  source: "live" | "sample";
  warning?: string;
}) {
  if (source === "live") {
    return (
      <p className="live-banner">
        Live Solana onchain data via the CoinGecko API. <Attribution />
      </p>
    );
  }
  return (
    <p className="sample-banner">
      <strong>Sample data</strong> — fictional tokens shown because no{" "}
      <span className="mono">COINGECKO_API_KEY</span> is configured
      {warning ? ` (${warning})` : ""}. Add a CoinGecko Analyst API key to see
      live Solana pools. <Attribution />
    </p>
  );
}
