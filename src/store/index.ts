// Order book state — fed by /ws/feed WebSocket

import { create } from "zustand";
import type { OrderBookLevel } from "@/lib/types";

interface OrderBookState {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  midPrice: number | null;
  spread: number | null;
  spreadPercent: number | null;
  // AVL depth overlay (from backend AvlDepth WS messages — translucent bars)
  avlBids: OrderBookLevel[];
  avlAsks: OrderBookLevel[];
  avlAgeMs: number | null;

  setSnapshot: (bids: [number, number][], asks: [number, number][]) => void;
  setAvlDepth: (bids: [number, number][], asks: [number, number][], ageMs: number) => void;
  removeLevel: (price: number, side: "bid" | "ask") => void;
}

export const useOrderBook = create<OrderBookState>((set, get) => ({
  bids: [],
  asks: [],
  midPrice: null,
  spread: null,
  spreadPercent: null,
  avlBids: [],
  avlAsks: [],
  avlAgeMs: null,

  setSnapshot: (bids, asks) => {
    const bidLevels: OrderBookLevel[] = bids.map(([p, s]) => ({
      price: p,
      size: s,
    }));
    const askLevels: OrderBookLevel[] = asks.map(([p, s]) => ({
      price: p,
      size: s,
    }));

    const bestBid = bidLevels[0]?.price ?? 0;
    const bestAsk = askLevels[0]?.price ?? 0;
    const midPrice = bestBid && bestAsk ? (bestBid + bestAsk) / 2 : null;
    const spread = bestBid && bestAsk ? bestAsk - bestBid : null;
    const spreadPercent =
      spread && midPrice ? (spread / midPrice) * 100 : null;

    set({ bids: bidLevels, asks: askLevels, midPrice, spread, spreadPercent });
  },

  removeLevel: (price, side) => {
    if (side === "bid") {
      set((s) => ({ bids: s.bids.filter((l) => l.price !== price) }));
    } else {
      set((s) => ({ asks: s.asks.filter((l) => l.price !== price) }));
    }
  },

  setAvlDepth: (bids, asks, ageMs) => {
    const newBids: OrderBookLevel[] = bids.map(([p, s]) => ({
      price: p,
      size: s,
    }));
    // AvlDepth asks arrive unsorted from Jupiter; sort ascending (low→high)
    // so asks[0] is the best ask, matching BookSnapshot convention.
    const newAsks: OrderBookLevel[] = asks
      .map(([p, s]) => ({ price: p, size: s }))
      .sort((a, b) => a.price - b.price);

    // Merge by bucketed price so tiny atomic-price shifts don't orphan levels.
    // Bucket: $0.01 (10,000 atomic) — matches display grouping so Jupiter
    // price jitter within the same display bucket doesn't create duplicate
    // merge entries that get pruned on the next poll.
    const BUCKET = 10_000;
    const bucketKey = (price: number) => Math.floor(price / BUCKET) * BUCKET;

    const prev = get();
    const merge = (old: OrderBookLevel[], incoming: OrderBookLevel[]) => {
      // Build old map keyed by bucket
      const oldMap = new Map<number, OrderBookLevel & { _misses: number }>();
      for (const l of old) {
        const key = bucketKey(l.price);
        const existing = oldMap.get(key);
        if (!existing || l.size > existing.size) {
          // Keep the level with larger size for this bucket
          oldMap.set(key, { ...l, _misses: ((l as any)._misses ?? 0) });
        }
      }
      const incomingKeys = new Set(incoming.map((l) => bucketKey(l.price)));
      // Update or insert incoming levels (by bucket)
      for (const l of incoming) {
        oldMap.set(bucketKey(l.price), { ...l, _misses: 0 });
      }
      // Tick miss counters, prune stale
      const result: (OrderBookLevel & { _misses: number })[] = [];
      for (const [key, l] of oldMap) {
        if (!incomingKeys.has(key)) {
          l._misses += 1;
          if (l._misses >= 8) continue; // prune after ~8 polls (~16s at 2s cadence)
        } else {
          l._misses = 0;
        }
        result.push(l);
      }
      // Sort bids descending (high→low), asks ascending (low→high)
      return result.sort((a, b) => b.price - a.price);
    };

    const avlBids = merge(prev.avlBids, newBids);
    const avlAsks = merge(prev.avlAsks, newAsks);
    set({ avlBids, avlAsks, avlAgeMs: ageMs });
  },
}));

// ── Wallet / Balances ────────────────────────────────────────────────────────

interface WalletState {
  connected: boolean;
  publicKey: string | null;
  solBalance: number | null;
  userAccount: {
    baseBalance: bigint;
    quoteBalance: bigint;
    baseLocked: bigint;
    quoteLocked: bigint;
    nextOrderNonce: bigint;
    exists: boolean;
    bump: number;
  } | null;

  setWallet: (connected: boolean, publicKey: string | null) => void;
  setSolBalance: (bal: number) => void;
  setUserAccount: (ua: WalletState["userAccount"]) => void;
  clearWallet: () => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  connected: false,
  publicKey: null,
  solBalance: null,
  userAccount: null,

  setWallet: (connected, publicKey) => set({ connected, publicKey }),
  setSolBalance: (solBalance) => set({ solBalance }),
  setUserAccount: (userAccount) => set({ userAccount }),
  clearWallet: () =>
    set({
      connected: false,
      publicKey: null,
      solBalance: null,
      userAccount: null,
    }),
}));

// ── Recent Fills ─────────────────────────────────────────────────────────────

interface FillEntry {
  id: string;
  makerPda: string;
  makerOwner?: string;
  takerPda: string;
  price: number;
  fillSize: number;
  timestamp: number;
}

interface FillsState {
  fills: FillEntry[];
  addFill: (f: FillEntry) => void;
}

export const useFills = create<FillsState>((set) => ({
  fills: [],
  addFill: (f) =>
    set((s) => ({
      fills: [f, ...s.fills].slice(0, 50),
    })),
}));

// ── Trade Form bridge (click-to-fill from order book) ────────────────────────

interface TradeFormState {
  selectedPrice: number | null;
  setSelectedPrice: (p: number | null) => void;
}

export const useTradeFormStore = create<TradeFormState>((set) => ({
  selectedPrice: null,
  setSelectedPrice: (p) => set({ selectedPrice: p }),
}));

// HMR: preserve order book state across Vite hot reloads.
// Without this, editing the store file creates a fresh Zustand singleton
// and the WebSocket pushes data into the old store while the UI reads the new one.
if (import.meta.hot) {
  import.meta.hot.accept((newModule) => {
    // Replace the store's state with the current live state so
    // subscribers don't see a blank reset.
    const live = useOrderBook.getState();
    (newModule as any).useOrderBook.setState(live);
  });
}
