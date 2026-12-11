import type { Metadata } from "next";
import Link from "next/link";
import { Attribution } from "@/components/Attribution";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solana Token Radar — new Solana tokens, rug risk at a glance",
  description:
    "Spot newly launched Solana tokens and judge rug risk with a transparent, explained risk score. Data by CoinGecko.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden="true" />
            Solana Token Radar
          </Link>
          <Attribution />
        </header>
        <main className="container">{children}</main>
        <footer className="site-footer">
          <p>
            <Attribution /> · Solana onchain pool &amp; token data via the CoinGecko
            Onchain API. Risk scores are a transparent screening aid, not financial advice.
          </p>
        </footer>
      </body>
    </html>
  );
}
