// Order book state — fed by /ws/feed WebSocket

import { create } from "zustand";
import type { OrderBookLevel } from "@/lib/types";

interface OrderBookState {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  midPrice: number | null;
  spread: number | null;
  spreadPercent: number | null;

  setSnapshot: (bids: [number, number][], asks: [number, number][]) => void;
  removeLevel: (price: number, side: "bid" | "ask") => void;
}

export const useOrderBook = create<OrderBookState>((set, get) => ({
  bids: [],
  asks: [],
  midPrice: null,
  spread: null,
  spreadPercent: null,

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
