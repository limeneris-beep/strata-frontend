// Order book — tabs (Book/Trades/Settings), depth split bar, filters

import { useState } from "react";
import { useOrderBook } from "@/store";
import { useTradeFormStore } from "@/store";
import { fmtPrice, fmtBaseSize } from "@/lib/utils";
import { FillsPanel } from "./FillsPanel";

type ObTab = "book" | "trades";

export function OrderBook() {
  const bids = useOrderBook((s) => s.bids);
  const asks = useOrderBook((s) => s.asks);
  const midPrice = useOrderBook((s) => s.midPrice);
  const spread = useOrderBook((s) => s.spread);
  const spreadPercent = useOrderBook((s) => s.spreadPercent);
  const setSelectedPrice = useTradeFormStore((s) => s.setSelectedPrice);

  const [tab, setTab] = useState<ObTab>("book");
  const [zoom, setZoom] = useState(16);

  const displayAsks = [...asks].reverse().slice(0, zoom);
  const displayBids = bids.slice(0, zoom);

  const askCumul = displayAsks.reduce((acc, l, i) => {
    const prev = i === 0 ? 0 : acc[i - 1];
    acc.push(prev + l.size);
    return acc;
  }, [] as number[]);

  const bidCumul = displayBids.reduce((acc, l, i) => {
    const prev = i === 0 ? 0 : acc[i - 1];
    acc.push(prev + l.size);
    return acc;
  }, [] as number[]);

  const maxCumul = Math.max(
    askCumul[askCumul.length - 1] ?? 1,
    bidCumul[bidCumul.length - 1] ?? 1,
    1
  );

  // Depth split percentages
  const totalBidSize = bids.reduce((s, l) => s + l.size, 0);
  const totalAskSize = asks.reduce((s, l) => s + l.size, 0);
  const totalSize = totalBidSize + totalAskSize || 1;
  const bidPct = (totalBidSize / totalSize) * 100;
  const askPct = (totalAskSize / totalSize) * 100;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Tabs */}
      <div className="ob-header">
        <button className={`ob-tab ${tab === "book" ? "active" : ""}`} onClick={() => setTab("book")}>
          Order Book
        </button>
        <button className={`ob-tab ${tab === "trades" ? "active" : ""}`} onClick={() => setTab("trades")}>
          Trades
        </button>
        <div style={{ flex: 1 }} />
        <button onClick={() => setZoom(Math.max(8, zoom - 4))} className="btn btn-ghost btn-sm" style={{ fontSize: "14px", padding: "2px 6px" }}>−</button>
        <button onClick={() => setZoom(Math.min(32, zoom + 4))} className="btn btn-ghost btn-sm" style={{ fontSize: "14px", padding: "2px 6px" }}>+</button>
      </div>

      {tab === "book" ? (
        <>
          {/* Column headers */}
          <div className="ob-col-headers">
            <span style={{ flex: 1 }}>Price</span>
            <span style={{ flex: 1, textAlign: "right" }}>Size (SOL)</span>
            <span style={{ flex: 1, textAlign: "right" }}>Sum (SOL)</span>
          </div>

          {/* Rows */}
          <div className="ob-rows">
            {displayAsks.length === 0 && displayBids.length === 0 ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--text-muted)", fontSize: "12px" }}>—</div>
            ) : (
              <>
                {/* Asks */}
                {displayAsks.map((lvl, i) => {
                  const pct = (askCumul[i] / maxCumul) * 100;
                  return (
                    <div key={`a-${lvl.price}`} className="ob-row" onClick={() => setSelectedPrice(lvl.price)}>
                      <div className="ob-depth-bar ob-depth-bar--ask" style={{ width: `${Math.min(pct, 100)}%` }} />
                      <span className="ob-price ob-price--ask">{fmtPrice(lvl.price)}</span>
                      <span className="ob-size">{fmtBaseSize(lvl.size)}</span>
                      <span className="ob-total">{fmtBaseSize(askCumul[i])}</span>
                    </div>
                  );
                })}

                {/* Spread */}
                {midPrice != null && (
                  <div className="ob-spread-row">
                    <span className="ob-spread-price">${fmtPrice(midPrice)}</span>
                    {spread != null && (
                      <span>{spread.toFixed(2)} ({spreadPercent?.toFixed(3)}%)</span>
                    )}
                  </div>
                )}

                {/* Bids */}
                {displayBids.map((lvl, i) => {
                  const pct = (bidCumul[i] / maxCumul) * 100;
                  return (
                    <div key={`b-${lvl.price}`} className="ob-row" onClick={() => setSelectedPrice(lvl.price)}>
                      <div className="ob-depth-bar ob-depth-bar--bid" style={{ width: `${Math.min(pct, 100)}%` }} />
                      <span className="ob-price ob-price--bid">{fmtPrice(lvl.price)}</span>
                      <span className="ob-size">{fmtBaseSize(lvl.size)}</span>
                      <span className="ob-total">{fmtBaseSize(bidCumul[i])}</span>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          {/* B/S depth split */}
          <div className="ob-depth-split">
            <div className="ob-depth-split-bid" style={{ flex: Math.max(bidPct, 1) }}>
              <span style={{ paddingLeft: "8px", fontSize: "9px", fontWeight: 700, color: "#0f1117", lineHeight: "6px" }}>
                {bidPct > 10 ? `B ${bidPct.toFixed(1)}%` : ""}
              </span>
            </div>
            <span style={{ padding: "0 4px", fontSize: "9px", fontWeight: 700, color: "var(--text-muted)", lineHeight: "6px", whiteSpace: "nowrap" }}>
              {!(bidPct > 10) ? `B ${bidPct.toFixed(1)}%` : ""}{" "}
              {!(askPct > 10) ? `${askPct.toFixed(1)}% S` : ""}
            </span>
            <div className="ob-depth-split-ask" style={{ flex: Math.max(askPct, 1) }}>
              <span style={{ paddingRight: "8px", fontSize: "9px", fontWeight: 700, color: "#fff", lineHeight: "6px", textAlign: "right", display: "block" }}>
                {askPct > 10 ? `${askPct.toFixed(1)}% S` : ""}
              </span>
            </div>
          </div>

          {/* Legend / Filters */}
          <div className="ob-filters">
            <button className="ob-filter active"><span style={{ width: "6px", height: "6px", borderRadius: "2px", background: "var(--green)", display: "inline-block" }} />Intents</button>
            <button className="ob-filter active"><span style={{ width: "6px", height: "6px", borderRadius: "2px", background: "#22d3ee", display: "inline-block" }} />MM Orders</button>
            <button className="ob-filter active"><span style={{ width: "6px", height: "6px", borderRadius: "2px", background: "var(--text-muted)", display: "inline-block" }} />On-chain</button>
          </div>
        </>
      ) : (
        <FillsPanel compact />
      )}
    </div>
  );
}
