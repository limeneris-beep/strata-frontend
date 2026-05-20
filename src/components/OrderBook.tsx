// Order book — tabs (Book/Trades/Settings), depth split bar, filters
// When on-chain is empty, AVL depth (Jupiter mainnet) becomes the primary display.

import { useState, useMemo } from "react";
import { useOrderBook } from "@/store";
import { useTradeFormStore } from "@/store";
import { fmtBaseSize } from "@/lib/utils";
import type { OrderBookLevel } from "@/lib/types";
import { FillsPanel } from "./FillsPanel";

type ObTab = "book" | "trades";

// Price grouping steps — ± buttons cycle through these
const GROUPINGS = [0.01, 0.1, 1, 10, 100];

/** Aggregate levels into price buckets of `displayGrouping` size (e.g. 0.01, 0.1, 1 dollars). */
function groupLevels(
  levels: OrderBookLevel[],
  displayGrouping: number
): OrderBookLevel[] {
  const atomicGrouping = displayGrouping * 1_000_000;
  const map = new Map<number, number>();
  for (const l of levels) {
    const bucket = Math.floor(l.price / atomicGrouping) * atomicGrouping;
    map.set(bucket, (map.get(bucket) ?? 0) + l.size);
  }
  return [...map.entries()]
    .map(([price, size]) => ({ price, size }))
    .sort((a, b) => a.price - b.price);
}

/** Format a display price based on current grouping precision. */
function fmtGroupedPrice(atomicPrice: number, displayGrouping: number): string {
  const price = atomicPrice / 1_000_000;
  if (displayGrouping >= 1) return price.toFixed(0);
  if (displayGrouping >= 0.1) return price.toFixed(1);
  return price.toFixed(2);
}

export function OrderBook() {
  const bids = useOrderBook((s) => s.bids);
  const asks = useOrderBook((s) => s.asks);
  const avlBids = useOrderBook((s) => s.avlBids);
  const avlAsks = useOrderBook((s) => s.avlAsks);
  const midPrice = useOrderBook((s) => s.midPrice);
  const spread = useOrderBook((s) => s.spread);
  const spreadPercent = useOrderBook((s) => s.spreadPercent);
  const setSelectedPrice = useTradeFormStore((s) => s.setSelectedPrice);

  const [tab, setTab] = useState<ObTab>("book");
  const [groupIdx, setGroupIdx] = useState(0); // $0.01 — tight for SOL/USDC flat curve
  const grouping = GROUPINGS[groupIdx];

  // If on-chain book is empty, fall back to AVL (Jupiter mainnet) depth
  const chainEmpty = bids.length === 0 && asks.length === 0;
  const srcBids: OrderBookLevel[] = chainEmpty ? avlBids : bids;
  const srcAsks: OrderBookLevel[] = chainEmpty ? avlAsks : asks;
  const isAvlFallback =
    chainEmpty && (avlBids.length > 0 || avlAsks.length > 0);

  // Aggregate by current grouping
  const groupedAsks = useMemo(
    () => groupLevels(srcAsks, grouping),
    [srcAsks, grouping]
  );
  const groupedBids = useMemo(
    () => groupLevels(srcBids, grouping),
    [srcBids, grouping]
  );

  // Find true market: best ask = lowest ask; best bid = highest bid ≤ best ask
  const trueBestAsk = useMemo(() => {
    if (srcAsks.length === 0) return null;
    return srcAsks.reduce((min, l) => l.price < min ? l.price : min, srcAsks[0].price);
  }, [srcAsks]);
  const trueBestBid = useMemo(() => {
    if (!trueBestAsk || srcBids.length === 0) return null;
    // Highest bid that doesn't cross the ask
    const valid = srcBids.filter(l => l.price <= trueBestAsk);
    if (valid.length === 0) return null;
    return valid.reduce((max, l) => l.price > max ? l.price : max, valid[0].price);
  }, [srcBids, trueBestAsk]);

  const markMid = useMemo(() => {
    if (trueBestAsk && trueBestBid) return (trueBestAsk + trueBestBid) / 2;
    if (trueBestAsk) return trueBestAsk;
    if (trueBestBid) return trueBestBid;
    return null;
  }, [trueBestAsk, trueBestBid]);

  // Asks ascending: best (lowest) at top near spread/hdr → worst at bottom
  // Bids descending: best (highest) at top near spread → worst at bottom
  // AvlDepth can have mild crosses from parallel polling — show all levels,
  // capping to trueBestAsk so the display stays meaningful.
  // $0.10 cross tolerance — tight enough to prevent crossed display,
  // loose enough to handle Jupiter quote timing jitter.
  const DEPTH = 16;
  const displayBids = useMemo(() => {
    return [...groupedBids]
      .filter(l => !trueBestAsk || l.price <= trueBestAsk + 100_000) // allow $0.10 cross
      .sort((a, b) => b.price - a.price)  // descending: best at top
      .slice(0, DEPTH);
  }, [groupedBids, trueBestAsk]);
  // Asks: best (lowest) at bottom near spread → render reversed
  const displayAsks = useMemo(() => {
    return [...groupedAsks]
      .filter(l => !(trueBestBid !== null) || l.price >= (trueBestBid ?? 0) - 100_000)
      .sort((a, b) => a.price - b.price)  // ascending: lowest first
      .slice(0, DEPTH)
      .reverse();  // best at bottom, closest to spread
  }, [groupedAsks, trueBestBid]);

  // AVL overlay maps (only when on-chain has data)
  const avlBidMap = useMemo(
    () => new Map(avlBids.map((l) => [l.price, l.size])),
    [avlBids]
  );
  const avlAskMap = useMemo(
    () => new Map(avlAsks.map((l) => [l.price, l.size])),
    [avlAsks]
  );

  // Cumul: both accumulate from best (index 0) outward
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
  const totalBidSize = srcBids.reduce((s, l) => s + l.size, 0);
  const totalAskSize = srcAsks.reduce((s, l) => s + l.size, 0);
  const totalSize = totalBidSize + totalAskSize || 1;
  const bidPct = (totalBidSize / totalSize) * 100;
  const askPct = (totalAskSize / totalSize) * 100;

  // Mid / spread — both bests are at index 0 now
  const bestBid = displayBids[0]?.price;
  const bestAsk = displayAsks[0]?.price;
  const showMid =
    midPrice ??
    (bestBid && bestAsk ? (bestBid + bestAsk) / 2 : null);
  const showSpread =
    spread ?? (bestBid && bestAsk ? bestAsk - bestBid : null);
  const showSpreadPct =
    spreadPercent ??
    (showSpread && showMid ? (showSpread / showMid) * 100 : null);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Tabs */}
      <div className="ob-header">
        <button
          className={`ob-tab ${tab === "book" ? "active" : ""}`}
          onClick={() => setTab("book")}
        >
          Order Book
        </button>
        <button
          className={`ob-tab ${tab === "trades" ? "active" : ""}`}
          onClick={() => setTab("trades")}
        >
          Trades
        </button>
        <div style={{ flex: 1 }} />
        {/* Grouping label + ± */}
        <span
          style={{
            fontSize: "10px",
            color: "var(--text-muted)",
            marginRight: "4px",
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          {grouping >= 1
            ? grouping.toFixed(0)
            : grouping.toFixed(grouping >= 0.1 ? 1 : 2)}
        </span>
        <button
          onClick={() => setGroupIdx(Math.max(0, groupIdx - 1))}
          className="btn btn-ghost btn-sm"
          style={{ fontSize: "14px", padding: "2px 6px" }}
        >
          −
        </button>
        <button
          onClick={() =>
            setGroupIdx(Math.min(GROUPINGS.length - 1, groupIdx + 1))
          }
          className="btn btn-ghost btn-sm"
          style={{ fontSize: "14px", padding: "2px 6px" }}
        >
          +
        </button>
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
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  color: "var(--text-muted)",
                  fontSize: "12px",
                }}
              >
                —
              </div>
            ) : (
              <>
                {/* Asks */}
                {displayAsks.map((lvl, i) => {
                  const pct = (askCumul[i] / maxCumul) * 100;
                  const avlOverlaySize = !chainEmpty
                    ? (avlAskMap.get(lvl.price) ?? 0)
                    : 0;
                  const avlOverlayPct =
                    avlOverlaySize > 0
                      ? (avlOverlaySize / maxCumul) * 100
                      : 0;
                  const priceCls = isAvlFallback
                    ? "ob-price--avl"
                    : "ob-price--ask";
                  return (
                    <div
                      key={`a-${lvl.price}`}
                      className="ob-row"
                      onClick={() => setSelectedPrice(lvl.price)}
                    >
                      {avlOverlaySize > 0 && (
                        <div
                          className="ob-depth-bar ob-depth-bar--avl-ask"
                          style={{
                            width: `${Math.min(avlOverlayPct, 100)}%`,
                          }}
                        />
                      )}
                      <div
                        className="ob-depth-bar ob-depth-bar--ask"
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                      <span className={`ob-price ${priceCls}`}>
                        {fmtGroupedPrice(lvl.price, grouping)}
                      </span>
                      <span className="ob-size">
                        {fmtBaseSize(lvl.size)}
                      </span>
                      <span className="ob-total">
                        {fmtBaseSize(askCumul[i])}
                      </span>
                    </div>
                  );
                })}

                {/* Spread */}
                {showMid != null && (
                  <div className="ob-spread-row">
                    <span className="ob-spread-price">
                      ${fmtGroupedPrice(showMid, grouping)}
                    </span>
                    {showSpread != null && (
                      <span>
                        {(showSpread / 1_000_000).toFixed(4)} (
                        {showSpreadPct?.toFixed(3)}%)
                      </span>
                    )}
                  </div>
                )}

                {/* Bids */}
                {displayBids.map((lvl, i) => {
                  const pct = (bidCumul[i] / maxCumul) * 100;
                  const avlOverlaySize = !chainEmpty
                    ? (avlBidMap.get(lvl.price) ?? 0)
                    : 0;
                  const avlOverlayPct =
                    avlOverlaySize > 0
                      ? (avlOverlaySize / maxCumul) * 100
                      : 0;
                  const priceCls = isAvlFallback
                    ? "ob-price--avl"
                    : "ob-price--bid";
                  return (
                    <div
                      key={`b-${lvl.price}`}
                      className="ob-row"
                      onClick={() => setSelectedPrice(lvl.price)}
                    >
                      {avlOverlaySize > 0 && (
                        <div
                          className="ob-depth-bar ob-depth-bar--avl-bid"
                          style={{
                            width: `${Math.min(avlOverlayPct, 100)}%`,
                          }}
                        />
                      )}
                      <div
                        className="ob-depth-bar ob-depth-bar--bid"
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                      <span className={`ob-price ${priceCls}`}>
                        {fmtGroupedPrice(lvl.price, grouping)}
                      </span>
                      <span className="ob-size">
                        {fmtBaseSize(lvl.size)}
                      </span>
                      <span className="ob-total">
                        {fmtBaseSize(bidCumul[i])}
                      </span>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          {/* B/S depth split */}
          <div className="ob-depth-split">
            <div
              className="ob-depth-split-bid"
              style={{ flex: Math.max(bidPct, 1) }}
            />
            <div
              className="ob-depth-split-ask"
              style={{ flex: Math.max(askPct, 1) }}
            />
          </div>
          <div className="ob-depth-labels">
            <span>Bids {bidPct.toFixed(1)}%</span>
            <span>{askPct.toFixed(1)}% Asks</span>
          </div>

          {/* Legend / Filters */}
          <div className="ob-filters">
            <button className="ob-filter active">
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "2px",
                  background: "var(--green)",
                  display: "inline-block",
                }}
              />
              Intents
            </button>
            <button className="ob-filter active">
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "2px",
                  background: "#22d3ee",
                  display: "inline-block",
                }}
              />
              MM Orders
            </button>
            <button className="ob-filter active">
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "2px",
                  background: "var(--text-muted)",
                  display: "inline-block",
                }}
              />
              On-chain
            </button>
          </div>
        </>
      ) : (
        <FillsPanel compact />
      )}
    </div>
  );
}
