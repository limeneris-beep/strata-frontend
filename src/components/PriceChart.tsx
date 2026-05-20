import { useState, useEffect, useRef, useCallback } from "react";

interface OHLCV {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface Props {
  timeframe: string;
}

const POOL_ADDRESS = "Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE"; // Orca SOL/USDC

const TIMEFRAME_MAP: Record<string, string> = {
  "1m": "minute",
  "5m": "minute",
  "15m": "minute",
  "1H": "hour",
  "4H": "hour",
  "1D": "day",
  "1W": "day",
};

function aggregateMinutes(data: OHLCV[], groupSize: number): OHLCV[] {
  if (groupSize === 1) return data;
  const grouped: OHLCV[] = [];
  for (let i = 0; i < data.length; i += groupSize) {
    const slice = data.slice(i, i + groupSize);
    if (slice.length === 0) continue;
    grouped.push({
      timestamp: slice[0].timestamp,
      open: slice[0].open,
      high: Math.max(...slice.map((c) => c.high)),
      low: Math.min(...slice.map((c) => c.low)),
      close: slice[slice.length - 1].close,
      volume: slice.reduce((s, c) => s + c.volume, 0),
    });
  }
  return grouped;
}

function aggregateHours(data: OHLCV[], groupSize: number): OHLCV[] {
  return aggregateMinutes(data, groupSize);
}

function aggregateDays(data: OHLCV[], groupSize: number): OHLCV[] {
  return aggregateMinutes(data, groupSize);
}

export function useChartData(timeframe: string) {
  const [data, setData] = useState<OHLCV[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const apiTf = TIMEFRAME_MAP[timeframe] || "hour";

    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `https://api.geckoterminal.com/api/v2/networks/solana/pools/${POOL_ADDRESS}/ohlcv/${apiTf}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const raw: number[][] = json.data?.attributes?.ohlcv_list || [];
        let candles: OHLCV[] = raw.map((c) => ({
          timestamp: c[0] * 1000,
          open: c[1],
          high: c[2],
          low: c[3],
          close: c[4],
          volume: c[5],
        }));
        candles.sort((a, b) => a.timestamp - b.timestamp);

        // Aggregate for non-standard timeframes
        if (apiTf === "minute") {
          if (timeframe === "5m") candles = aggregateMinutes(candles, 5);
          else if (timeframe === "15m") candles = aggregateMinutes(candles, 15);
        } else if (apiTf === "hour") {
          if (timeframe === "4H") candles = aggregateHours(candles, 4);
        } else if (apiTf === "day") {
          if (timeframe === "1W") candles = aggregateDays(candles, 7);
        }

        if (!cancelled) setData(candles);
      } catch (e: any) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [timeframe]);

  return { data, loading, error };
}

export function PriceChart({ timeframe }: Props) {
  const { data, loading, error } = useChartData(timeframe);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hover, setHover] = useState<{ x: number; candle: OHLCV | null }>({
    x: 0,
    candle: null,
  });

  // Resize observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Draw chart
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    ctx.scale(dpr, dpr);

    const W = size.width;
    const H = size.height;

    // Clear
    ctx.clearRect(0, 0, W, H);

    if (data.length === 0) return;

    // Layout
    const volumeHeight = H * 0.18;
    const chartHeight = H - volumeHeight - 4;
    const padding = { top: 8, right: 60, bottom: 20, left: 4 };
    const chartW = W - padding.left - padding.right;
    const chartH = chartHeight - padding.top - padding.bottom;

    // Price range
    const allHighs = data.map((c) => c.high);
    const allLows = data.map((c) => c.low);
    const priceMax = Math.max(...allHighs);
    const priceMin = Math.min(...allLows);
    const priceRange = priceMax - priceMin || 1;
    const pricePadding = priceRange * 0.05;
    const yMin = priceMin - pricePadding;
    const yMax = priceMax + pricePadding;

    const volMax = Math.max(...data.map((c) => c.volume), 1);
    const candleWidth = Math.max(1, Math.min(8, chartW / data.length - 1));
    const gap = candleWidth * 0.2;

    // Price to Y
    const priceToY = (p: number) =>
      padding.top + chartH * (1 - (p - yMin) / (yMax - yMin));

    // Volume to Y
    const volToY = (v: number) =>
      chartHeight + volumeHeight * (1 - v / volMax) + 4;

    // Grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 0.5;
    const gridLines = 5;
    for (let i = 0; i <= gridLines; i++) {
      const y = padding.top + (chartH / gridLines) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(W - padding.right, y);
      ctx.stroke();

      // Price labels
      const price = yMax - ((yMax - yMin) / gridLines) * i;
      ctx.fillStyle = "var(--text-tertiary)";
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText(
        `$${price.toFixed(2)}`,
        W - padding.right + 4,
        y + 3
      );
    }

    // Draw candles
    const candleAreaW = chartW;
    const totalWidth = data.length * (candleWidth + gap);
    const shift = Math.max(0, totalWidth - candleAreaW);
    const offsetX = padding.left - shift;

    data.forEach((c, i) => {
      const x = offsetX + i * (candleWidth + gap);
      if (x + candleWidth < padding.left || x > W - padding.right) return;

      const isUp = c.close >= c.open;
      const color = isUp ? "#00ff88" : "#ff2d55";
      const bodyColor = isUp
        ? "rgba(0,255,136,0.85)"
        : "rgba(255,45,85,0.85)";

      // Wick
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + candleWidth / 2, priceToY(c.high));
      ctx.lineTo(x + candleWidth / 2, priceToY(c.low));
      ctx.stroke();

      // Body
      const bodyTop = priceToY(Math.max(c.open, c.close));
      const bodyBottom = priceToY(Math.min(c.open, c.close));
      const bodyH = Math.max(1, bodyBottom - bodyTop);
      ctx.fillStyle = bodyColor;
      ctx.fillRect(x, bodyTop, candleWidth, bodyH);

      // Volume bar
      const vh = chartHeight + volumeHeight - volToY(c.volume);
      ctx.fillStyle = isUp
        ? "rgba(0,255,136,0.2)"
        : "rgba(255,45,85,0.2)";
      ctx.fillRect(
        x,
        chartHeight + volumeHeight + 4 - vh,
        candleWidth,
        vh
      );
    });

    // Crosshair
    if (hover.candle) {
      const idx = data.indexOf(hover.candle);
      const x = offsetX + idx * (candleWidth + gap) + candleWidth / 2;
      ctx.strokeStyle = "rgba(255,255,255,0.15)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, chartHeight + volumeHeight + 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [data, size, hover]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || data.length === 0) return;
    const x = e.clientX - rect.left;
    const W = size.width;
    const padding = { left: 4, right: 60 };
    const chartW = W - padding.left - padding.right;
    const candleWidth = Math.max(1, Math.min(8, chartW / data.length - 1));
    const gap = candleWidth * 0.2;
    const totalWidth = data.length * (candleWidth + gap);
    const shift = Math.max(0, totalWidth - chartW);
    const offsetX = padding.left - shift;

    const idx = Math.floor((x - offsetX) / (candleWidth + gap));
    if (idx >= 0 && idx < data.length) {
      setHover({ x, candle: data[idx] });
    } else {
      setHover({ x, candle: null });
    }
  };

  const handleMouseLeave = () => setHover({ x: 0, candle: null });

  const lastPrice = data[data.length - 1]?.close;

  return (
    <div ref={containerRef} style={{ flex: 1, position: "relative", minHeight: 0 }}>
      {/* Last price badge */}
      {lastPrice && (
        <div
          style={{
            position: "absolute",
            top: 8,
            left: 10,
            zIndex: 2,
            fontSize: 18,
            fontWeight: 700,
            fontFamily: "var(--font-mono)",
            color: "var(--text-primary)",
          }}
        >
          ${lastPrice.toFixed(2)}
        </div>
      )}

      {/* Loading / Error overlay */}
      {loading && (
        <div style={{
          position: "absolute", inset: 0, display: "flex",
          alignItems: "center", justifyContent: "center",
          color: "var(--text-tertiary)", fontSize: 13, zIndex: 2
        }}>
          Loading chart data…
        </div>
      )}
      {error && !loading && (
        <div style={{
          position: "absolute", inset: 0, display: "flex",
          alignItems: "center", justifyContent: "center",
          color: "var(--red)", fontSize: 12, zIndex: 2
        }}>
          Chart unavailable — {error}
        </div>
      )}

      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "100%", display: "block" }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      />

      {/* Crosshair tooltip */}
      {hover.candle && (
        <div
          style={{
            position: "absolute",
            top: 30,
            left: Math.min(hover.x + 10, size.width - 140),
            zIndex: 3,
            background: "rgba(15,15,35,0.95)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8,
            padding: "8px 12px",
            fontSize: 11,
            fontFamily: "var(--font-mono)",
            color: "var(--text-primary)",
            pointerEvents: "none",
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
          }}
        >
          <div style={{ color: "var(--text-tertiary)", fontSize: 10, marginBottom: 4 }}>
            {new Date(hover.candle.timestamp).toLocaleString()}
          </div>
          <div>O: <span style={{ color: "var(--text-primary)" }}>${hover.candle.open.toFixed(2)}</span></div>
          <div>H: <span style={{ color: "var(--text-primary)" }}>${hover.candle.high.toFixed(2)}</span></div>
          <div>L: <span style={{ color: "var(--text-primary)" }}>${hover.candle.low.toFixed(2)}</span></div>
          <div>C: <span style={{
            color: hover.candle.close >= hover.candle.open ? "var(--green)" : "var(--red)"
          }}>${hover.candle.close.toFixed(2)}</span></div>
          <div style={{ color: "var(--text-tertiary)" }}>
            Vol: ${(hover.candle.volume / 1000).toFixed(1)}K
          </div>
        </div>
      )}
    </div>
  );
}
