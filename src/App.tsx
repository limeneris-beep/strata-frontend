import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { SolanaProvider } from "@/components/SolanaProvider";
import { WalletButton } from "@/components/WalletButton";
import { OrderBook } from "@/components/OrderBook";
import { TradeForm } from "@/components/TradeForm";
import { MarketBar } from "@/components/TickerBar";
import { BottomPanels } from "@/components/BottomPanels";
import { useFeed } from "@/hooks/useFeed";
import { useBalances } from "@/hooks/useBalances";
import { useWalletStore } from "@/store";

function AppInner() {
  const feedStatus = useFeed();
  useBalances();

  const wallet = useWallet();
  const setWallet = useWalletStore((s) => s.setWallet);
  const clearWallet = useWalletStore((s) => s.clearWallet);

  useEffect(() => {
    if (wallet.connected && wallet.publicKey) {
      setWallet(true, wallet.publicKey.toBase58());
    } else {
      clearWallet();
    }
  }, [wallet.connected, wallet.publicKey, setWallet, clearWallet]);

  const timeframeButtons = ["1m", "5m", "15m", "1H", "4H", "1D", "1W"];
  const [timeframe, setTimeframe] = useState("15m");

  return (
    <>
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <svg width="28" height="20" viewBox="0 0 28 20" fill="none">
              <rect x="0" y="0" width="28" height="4.5" rx="2.25" fill="#22d3ee" />
              <rect x="0" y="7.75" width="21" height="4.5" rx="2.25" fill="#eab308" />
              <rect x="0" y="15.5" width="13" height="4.5" rx="2.25" fill="#a78bfa" />
            </svg>
            <span className="logo-text">Strata</span>
          </div>
          <nav className="nav">
            <button className="nav-link active">Trade</button>
            <a className="nav-link" href="https://stratabook.org" target="_blank" rel="noreferrer">Website</a>
          </nav>
        </div>
        <div className="header-right">
          <span
            className={`conn-dot ${feedStatus === "connected" ? "conn-dot-connected" : feedStatus === "connecting" ? "conn-dot-connecting" : ""}`}
            title={feedStatus}
          />
          <WalletButton />
        </div>
      </header>

      {/* Market Bar */}
      <MarketBar feedStatus={feedStatus} />

      {/* Main Content: Chart | Order Book | Trade Form */}
      <main className="main-content">
        {/* Chart Panel */}
        <section className="chart-panel">
          <div className="chart-header">
            {timeframeButtons.map((tf) => (
              <button
                key={tf}
                className={`timeframe-btn ${tf === timeframe ? "active" : ""}`}
                onClick={() => setTimeframe(tf)}
              >
                {tf}
              </button>
            ))}
          </div>
          <div className="chart-body">
            <div className="empty-state">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <span>Price chart coming soon</span>
            </div>
          </div>
        </section>

        {/* Order Book Panel */}
        <section className="orderbook-panel">
          <OrderBook />
        </section>

        {/* Trade Form Panel */}
        <section className="trade-panel">
          <TradeForm />
        </section>
      </main>

      {/* Bottom Panels */}
      <BottomPanels />

    </>
  );
}

export default function App() {
  return (
    <SolanaProvider>
      <AppInner />
    </SolanaProvider>
  );
}
