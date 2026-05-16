// Strata DEX — Protocol Constants
// Mirrors backend-rust/crates/strata-types/src/lib.rs

import { PublicKey } from "@solana/web3.js";

// ── Program ──────────────────────────────────────────────────────────────────
export const PROGRAM_ID = new PublicKey(
  "2Q3GYQQbdGt6MwSUUuMANyZZ45MyfJVydWPNhzCBZ4sK"
);

// ── Market ───────────────────────────────────────────────────────────────────
export const MARKET = new PublicKey(
  "3Dk811jiaAwwtvsm9YghTkLKoRz1MVxZArRFc1mxrYZH"
);

// ── Mints ────────────────────────────────────────────────────────────────────
export const BASE_MINT = new PublicKey(
  "8yTRUa5En8TLeBAqNrMyjArCXSUBNMWZycL2ixtZrcrS"
);
export const QUOTE_MINT = new PublicKey(
  "6tpnmkWL3rBqV4rSExXcXBQjaT5uVi7YrUsDvdj8bJEb"
);

// ── Vaults ───────────────────────────────────────────────────────────────────
export const PROTOCOL_VAULT = new PublicKey(
  "2rG8TF7i8urPBQEmPqwmCFBebGR8R7cEwcXgHZWzswig"
);
export const BASE_VAULT = new PublicKey(
  "5xvUmFCiW4dK7QbfWLPSwP3cBCktgK6BMSLDmEycR584"
);
export const QUOTE_VAULT = new PublicKey(
  "Hq6rkB1ChqYzYipSzokLw5h55AUuEHzCkAbxRqd7xpJp"
);

// ── Authority ────────────────────────────────────────────────────────────────
export const SETTLE_AUTHORITY = new PublicKey(
  "HkPoCDc33gAMVpmyJEJsWZhjDAqoiMRX2x3WQVsM8NA9"
);

// ── RPC ──────────────────────────────────────────────────────────────────────
export const RPC_HTTP = "https://api.devnet.solana.com";
export const RPC_WS = "wss://api.devnet.solana.com";

// ── API ──────────────────────────────────────────────────────────────────────
export const API_BASE =
  import.meta.env.VITE_API_BASE ?? "http://localhost:8080";

// ── Decimals ─────────────────────────────────────────────────────────────────
export const BASE_DECIMALS = 9; // SOL
export const QUOTE_DECIMALS = 6; // USDC

// ── Lot sizes ────────────────────────────────────────────────────────────────
export const BASE_LOT_SIZE = 1_000_000_000; // 1 SOL
export const TICK_SIZE = 10_000; // $0.01

// ── IX tags ──────────────────────────────────────────────────────────────────
// Mirrors strata-types/src/ix.rs
export const enum IxTag {
  InitializeMarket = 0,
  Deposit = 1,
  Withdraw = 2,
  PlaceOrder = 3,
  CancelOrder = 4,
  CrankExpiredOrders = 5,
  SettleTrade = 6,
  SettleSwap = 7,
  RecordRfqTimeout = 8,
  PostIntent = 9,
  RevokeIntent = 10,
  AdminRegisterMm = 11,
  AdminRemoveMm = 12,
  AdminSlashMm = 13,
  Pause = 14,
  Unpause = 15,
  InitUserAccount = 16,
  BondStake = 17,
  ClaimStake = 18,
  WithdrawProtocolVault = 19,
}

// ── Enums ────────────────────────────────────────────────────────────────────
export const enum Side {
  Buy = 0,
  Sell = 1,
}

export const enum OrderType {
  Gtc = 0,
  Ioc = 1,
  Fok = 2,
  PostOnly = 3,
}

export const enum OrderStatus {
  Active = 0,
  Filled = 1,
  Cancelled = 2,
  Expired = 3,
}

// ── Sizes ────────────────────────────────────────────────────────────────────
export const USER_ACCOUNT_SIZE = 160;
export const ORDER_SIZE = 160;

// ── System programs ──────────────────────────────────────────────────────────
export const SPL_TOKEN_PROGRAM_ID = new PublicKey(
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
);
export const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey(
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
);

// ── Defaults ─────────────────────────────────────────────────────────────────
export const DEFAULT_ORDER_EXPIRY_SLOTS = 86_400; // ~24h
export const TAKER_FEE_BPS = 10;
