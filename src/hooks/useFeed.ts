// WebSocket feed hook — connects to /ws/feed, manages reconnection
// Returns connection status string

import { useEffect, useRef, useCallback, useState } from "react";
import { useOrderBook, useFills } from "@/store";
import { API_BASE } from "@/lib/constants";
import type { FeedMessage } from "@/lib/types";

export type FeedStatus = "connecting" | "connected" | "disconnected";

export function useFeed(): FeedStatus {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout>>();
  const retriesRef = useRef(0);
  const [status, setStatus] = useState<FeedStatus>("disconnected");
  const setSnapshot = useOrderBook((s) => s.setSnapshot);
  const setAvlDepth = useOrderBook((s) => s.setAvlDepth);
  const removeLevel = useOrderBook((s) => s.removeLevel);
  const addFill = useFills((s) => s.addFill);

  const connect = useCallback(() => {
    const wsUrl = API_BASE.replace(/^http/, "ws") + "/ws/feed";
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    setStatus("connecting");

    ws.onopen = () => {
      retriesRef.current = 0;
      setStatus("connected");
    };

    ws.onmessage = (ev) => {
      try {
        const msg: FeedMessage = JSON.parse(ev.data);
        switch (msg.kind) {
          case "Hello":
            break;
          case "BookSnapshot":
            setSnapshot(msg.bids, msg.asks);
            break;
          case "Fill":
            addFill({
              id: `${msg.taker_pda}-${Date.now()}`,
              makerPda: msg.maker_pda,
              makerOwner: msg.maker_owner,
              takerPda: msg.taker_pda,
              price: msg.price,
              fillSize: msg.fill_size,
              timestamp: Date.now(),
            });
            break;
          case "BookRemove":
            break;
          case "AvlDepth":
            setAvlDepth(msg.bids, msg.asks, msg.age_ms);
            break;
          case "Ping":
            break;
        }
      } catch {
        // ignore malformed
      }
    };

    ws.onclose = () => {
      wsRef.current = null;
      setStatus("disconnected");
      scheduleReconnect();
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [setSnapshot, setAvlDepth, removeLevel, addFill]);

  const scheduleReconnect = useCallback(() => {
    const delays = [1_000, 2_000, 5_000];
    const delay = delays[Math.min(retriesRef.current, delays.length - 1)];
    retriesRef.current += 1;
    setStatus("connecting");
    reconnectRef.current = setTimeout(connect, delay);
  }, [connect]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return status;
}
