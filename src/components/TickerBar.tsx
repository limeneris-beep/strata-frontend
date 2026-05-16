// Instrument header bar — SOL/USDC stats (matches old terminal market-bar)

import { useOrderBook, useFills } from "@/store";
import { fmtPrice } from "@/lib/utils";
import type { FeedStatus } from "@/hooks/useFeed";

interface Props {
  feedStatus?: FeedStatus;
}

export function MarketBar({ feedStatus }: Props) {
  const midPrice = useOrderBook((s) => s.midPrice);
  const spread = useOrderBook((s) => s.spread);
  const spreadPercent = useOrderBook((s) => s.spreadPercent);
  const fills = useFills((s) => s.fills);

  // Compute 24h stats from fills
  const now = Date.now();
  const fills24h = fills.filter((f) => now - f.timestamp < 24 * 60 * 60 * 1000);
  const prices = fills24h.map((f) => f.price);
  const high24h = prices.length > 0 ? Math.max(...prices) : null;
  const low24h = prices.length > 0 ? Math.min(...prices) : null;
  const vol24h = fills24h.reduce((sum, f) => sum + f.fillSize, 0);
  const change24h =
    prices.length >= 2
      ? ((prices[prices.length - 1] - prices[0]) / prices[0]) * 100
      : null;

  return (
    <div className="market-bar">
      {/* Pair selector */}
      <div className="market-bar-pair">
        <svg width="18" height="14" viewBox="0 0 397.7 311.7" fill="none">
          <defs>
            <linearGradient id="solGrad1" x1="360.8791" y1="351.4553" x2="141.213" y2="-69.2936" gradientTransform="matrix(1 0 0 -1 0 314)" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#00FFA3" />
              <stop offset="1" stopColor="#DC1FFF" />
            </linearGradient>
            <linearGradient id="solGrad2" x1="264.8291" y1="401.6014" x2="45.163" y2="-19.1475" gradientTransform="matrix(1 0 0 -1 0 314)" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#00FFA3" />
              <stop offset="1" stopColor="#DC1FFF" />
            </linearGradient>
            <linearGradient id="solGrad3" x1="312.5484" y1="376.688" x2="92.8822" y2="-44.061" gradientTransform="matrix(1 0 0 -1 0 314)" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#00FFA3" />
              <stop offset="1" stopColor="#DC1FFF" />
            </linearGradient>
          </defs>
          <path fill="url(#solGrad1)" d="M64.6,237.9c2.4-2.4,5.7-3.8,9.2-3.8h317.4c5.8,0,8.7,7,4.6,11.1l-62.7,62.7c-2.4,2.4-5.7,3.8-9.2,3.8H6.5c-5.8,0-8.7-7-4.6-11.1L64.6,237.9z" />
          <path fill="url(#solGrad2)" d="M64.6,3.8C67.1,1.4,70.4,0,73.8,0h317.4c5.8,0,8.7,7,4.6,11.1l-62.7,62.7c-2.4,2.4-5.7,3.8-9.2,3.8H6.5c-5.8,0-8.7-7-4.6-11.1L64.6,3.8z" />
          <path fill="url(#solGrad3)" d="M333.1,120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8,0-8.7,7-4.6,11.1l62.7,62.7c2.4,2.4,5.7,3.8,9.2,3.8h317.4c5.8,0,8.7-7,4.6-11.1L333.1,120.1z" />
        </svg>
        <span className="market-bar-symbol">SOL</span>
        <span className="market-bar-separator" style={{ color: "var(--text-muted)", fontWeight: 400, margin: "0 2px" }}>/</span>
        <span className="market-bar-quote">USDC</span>
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" style={{ marginLeft: "4px" }}>
          <path d="M1 1l4 4 4-4" />
        </svg>
      </div>

      {/* Stats */}
      <div className="market-bar-stats">
        <div className="market-bar-stat">
          <span className="market-bar-label">Mark Price</span>
          <span className="market-bar-value market-bar-value--price">
            {midPrice != null ? `$${fmtPrice(midPrice)}` : "—"}
          </span>
        </div>

        <div className="market-bar-stat">
          <span className="market-bar-label">24h Change</span>
          <span className={`market-bar-value ${change24h != null ? (change24h >= 0 ? "market-bar-value--positive" : "market-bar-value--negative") : ""}`}>
            {change24h != null ? `${change24h >= 0 ? "+" : ""}${change24h.toFixed(2)}%` : "—"}
          </span>
        </div>

        <div className="market-bar-stat">
          <span className="market-bar-label">24h Volume</span>
          <span className="market-bar-value">
            {vol24h > 0 ? `$${(vol24h * (midPrice ?? 0)).toLocaleString(undefined, { maximumFractionDigits: 0 })}` : "—"}
          </span>
        </div>

        <div className="market-bar-stat">
          <span className="market-bar-label">Spread</span>
          <span className="market-bar-value market-bar-value--positive">
            {spreadPercent != null ? `${spreadPercent.toFixed(3)}%` : "—"}
          </span>
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Connection status */}
      {feedStatus && (
        <span
          className={`conn-dot ${feedStatus === "connected" ? "conn-dot-connected" : feedStatus === "connecting" ? "conn-dot-connecting" : ""}`}
          title={feedStatus}
          style={{ marginLeft: "auto" }}
        />
      )}
    </div>
  );
}

// Re-export as TickerBar for backward compat
export { MarketBar as TickerBar };
