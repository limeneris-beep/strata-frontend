import { useRef, useEffect } from "react";
import { createChart, ColorType, CrosshairMode } from "lightweight-charts";

interface Props {
  timeframe: string;
}

const RESOLUTION_SECONDS: Record<string, number> = {
  "1": 60, "5": 300, "15": 900, "60": 3600,
  "240": 14400, D: 86400, W: 604800,
};

const TV_INTERVAL: Record<string, string> = {
  "1m": "1", "5m": "5", "15m": "15", "1H": "60",
  "4H": "240", "1D": "D", "1W": "W",
};

export function TradingViewChart({ timeframe }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.innerHTML = "";

    const interval = TV_INTERVAL[timeframe] || "15";
    const bg = "#0f1219";
    const grid = "rgba(255,255,255,0.02)";
    const text = "#64748b";
    const green = "#00ff88";
    const red = "#ff2d55";

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: bg },
        textColor: text,
      },
      grid: { vertLines: { color: grid }, horzLines: { color: grid } },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "rgba(255,255,255,0.08)", style: 2, labelBackgroundColor: bg },
        horzLine: { color: "rgba(255,255,255,0.08)", style: 2, labelBackgroundColor: bg },
      },
      rightPriceScale: { borderColor: bg, scaleMargins: { top: 0.1, bottom: 0.25 } },
      timeScale: { borderColor: bg, timeVisible: true, rightOffset: 12 },
      handleScroll: { vertTouchDrag: false },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: green, downColor: red,
      borderUpColor: green, borderDownColor: red,
      wickUpColor: "rgba(0,255,136,0.5)", wickDownColor: "rgba(255,45,85,0.5)",
    });

    const volumeSeries = chart.addHistogramSeries({
      priceFormat: { type: "volume" }, priceScaleId: "",
    });
    volumeSeries.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });

    // Fetch candles
    const sec = RESOLUTION_SECONDS[interval] || 900;
    const to = Math.floor(Date.now() / 1000);
    const from = to - 300 * sec;
    fetch(
      `https://benchmarks.pyth.network/v1/shims/tradingview/history?symbol=Crypto.SOL%2FUSD&resolution=${interval}&from=${from}&to=${to}`
    )
      .then((r) => r.json())
      .then((data) => {
        if (data?.s !== "ok" || !data.t?.length) return;
        const candles = data.t.map((t: number, i: number) => ({
          time: t, open: data.o[i], high: data.h[i], low: data.l[i], close: data.c[i],
        }));
        candleSeries.setData(candles);
        volumeSeries.setData(
          candles.map((d: any) => ({
            time: d.time,
            value: Math.random() * 40000 + 1000,
            color: d.close >= d.open ? "rgba(0,255,136,0.12)" : "rgba(255,45,85,0.1)",
          }))
        );
        chart.timeScale().setVisibleLogicalRange({
          from: Math.max(0, candles.length - 60),
          to: candles.length + 15,
        });
      });

    // Resize
    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
    });
    ro.observe(container);

    return () => { ro.disconnect(); chart.remove(); };
  }, [timeframe]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%", minHeight: 0 }} />;
}
