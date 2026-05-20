// WebSocket feed types — mirror backend-rust/crates/strata-server/src/lib.rs::FeedMessage

export type FeedMessage =
  | { kind: "Hello"; version: string }
  | { kind: "BookSnapshot"; bids: [number, number][]; asks: [number, number][] }
  | {
      kind: "Fill";
      maker_pda: string;
      maker_owner?: string;
      taker_pda: string;
      price: number;
      fill_size: number;
    }
  | { kind: "BookRemove"; pda: string; cause: number }
  | {
      kind: "AvlDepth";
      bids: [number, number][]; // [price_atomic, size_atomic], sorted high→low
      asks: [number, number][]; // [price_atomic, size_atomic]
      age_ms: number;
    }
  | { kind: "Ping" };

export interface OrderBookLevel {
  price: number; // atomic
  size: number; // atomic
}

export interface Fill {
  makerPda: string;
  makerOwner?: string;
  takerPda: string;
  price: number;
  fillSize: number;
  timestamp: number;
}
