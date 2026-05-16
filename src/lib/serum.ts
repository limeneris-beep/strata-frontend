// UserAccount byte decoder — 160 bytes, repr(C)
// Mirrors backend-rust/crates/strata-types/src/lib.rs::UserAccount

import { PublicKey } from "@solana/web3.js";

export interface UserAccountData {
  kind: number; // must be 2
  bump: number;
  owner: PublicKey;
  market: PublicKey;
  baseBalance: bigint;
  quoteBalance: bigint;
  baseLocked: bigint;
  quoteLocked: bigint;
  openOrders: number;
  lifetimeFilledBase: bigint;
  lifetimeFilledQuote: bigint;
  lifetimeFeesPaid: bigint;
  nextOrderNonce: bigint;
  baseIntentReserved: bigint;
  quoteIntentReserved: bigint;
}

/**
 * Decode a 160-byte UserAccount buffer into structured data.
 */
export function decodeUserAccount(data: Uint8Array): UserAccountData | null {
  if (data.length < 160) return null;

  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);

  const kind = dv.getUint8(0);
  if (kind !== 2) return null; // Not a UserAccount

  const bump = dv.getUint8(1);
  // [2..8] = pad

  const owner = new PublicKey(data.slice(8, 40));
  const market = new PublicKey(data.slice(40, 72));

  const baseBalance = dv.getBigUint64(72, true);
  const quoteBalance = dv.getBigUint64(80, true);
  const baseLocked = dv.getBigUint64(88, true);
  const quoteLocked = dv.getBigUint64(96, true);

  const openOrders = dv.getUint32(104, true);
  // [108..112] = pad

  const lifetimeFilledBase = dv.getBigUint64(112, true);
  const lifetimeFilledQuote = dv.getBigUint64(120, true);
  const lifetimeFeesPaid = dv.getBigUint64(128, true);
  const nextOrderNonce = dv.getBigUint64(136, true);

  const baseIntentReserved = dv.getBigUint64(144, true);
  const quoteIntentReserved = dv.getBigUint64(152, true);

  return {
    kind,
    bump,
    owner,
    market,
    baseBalance,
    quoteBalance,
    baseLocked,
    quoteLocked,
    openOrders,
    lifetimeFilledBase,
    lifetimeFilledQuote,
    lifetimeFeesPaid,
    nextOrderNonce,
    baseIntentReserved,
    quoteIntentReserved,
  };
}

/**
 * Decode an Order account buffer (160 bytes) into structured data.
 */
export interface OrderData {
  kind: number; // must be 3
  bump: number;
  side: number; // 0=Buy, 1=Sell
  orderType: number;
  status: number; // 0=Active, 1=Filled, 2=Cancelled, 3=Expired
  orderId: bigint;
  owner: PublicKey;
  market: PublicKey;
  userAccount: PublicKey;
  price: bigint;
  size: bigint;
  remainingSize: bigint;
  placedSlot: bigint;
  expirySlot: bigint;
  quoteLockedRemaining: bigint;
}

export function decodeOrder(data: Uint8Array): OrderData | null {
  if (data.length < 160) return null;

  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);

  const kind = dv.getUint8(0);
  if (kind !== 3) return null;

  const bump = dv.getUint8(1);
  const side = dv.getUint8(2);
  const orderType = dv.getUint8(3);
  const status = dv.getUint8(4);
  // [5..8] = pad

  const orderId = dv.getBigUint64(8, true);
  const owner = new PublicKey(data.slice(16, 48));
  const market = new PublicKey(data.slice(48, 80));
  const userAccount = new PublicKey(data.slice(80, 112));

  const price = dv.getBigUint64(112, true);
  const size = dv.getBigUint64(120, true);
  const remainingSize = dv.getBigUint64(128, true);
  const placedSlot = dv.getBigUint64(136, true);
  const expirySlot = dv.getBigUint64(144, true);
  const quoteLockedRemaining = dv.getBigUint64(152, true);

  return {
    kind,
    bump,
    side,
    orderType,
    status,
    orderId,
    owner,
    market,
    userAccount,
    price,
    size,
    remainingSize,
    placedSlot,
    expirySlot,
    quoteLockedRemaining,
  };
}
