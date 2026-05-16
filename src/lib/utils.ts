// Formatting helpers for display values

import { BASE_DECIMALS, QUOTE_DECIMALS, TICK_SIZE } from "./constants";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Convert atomic price units to display price.
 * Price = atomic_price_value per base_lot (1 SOL).
 * 1 SOL = 10^9 base atoms, USDC = 10^6 decimals.
 * Display price = atomic_price / 10^6 = dollars per SOL.
 */
export function fmtPrice(atomicPrice: bigint | number): string {
  const p = typeof atomicPrice === "bigint" ? Number(atomicPrice) : atomicPrice;
  return (p / 1_000_000).toFixed(2);
}

/**
 * Convert atomic base size to display SOL amount.
 * 1 SOL = 10^9 base atoms.
 */
export function fmtBaseSize(atomicSize: bigint | number): string {
  const s = typeof atomicSize === "bigint" ? Number(atomicSize) : atomicSize;
  return (s / 1_000_000_000).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

/**
 * Convert atomic quote size to display USDC amount.
 */
export function fmtQuoteSize(atomicSize: bigint | number): string {
  const s = typeof atomicSize === "bigint" ? Number(atomicSize) : atomicSize;
  return (s / 1_000_000).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Convert atomic value to display with given decimals.
 */
export function fmtAtomic(val: bigint | number, decimals: number): string {
  const v = typeof val === "bigint" ? Number(val) : val;
  return (v / 10 ** decimals).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
  });
}

/**
 * Convert display price to atomic price units.
 * User enters $150.25 → 150_250_000 atomic units.
 */
export function toAtomicPrice(displayPrice: number): bigint {
  return BigInt(Math.round(displayPrice * 1_000_000));
}

/**
 * Convert display base size to atomic base units.
 * User enters 5.5 SOL → 5_500_000_000 base atoms.
 */
export function toAtomicBaseSize(displaySize: number): bigint {
  return BigInt(Math.round(displaySize * 1_000_000_000));
}

/**
 * Convert atomic price to a tick-aligned price.
 */
export function alignToTick(atomicPrice: bigint): bigint {
  return (atomicPrice / BigInt(TICK_SIZE)) * BigInt(TICK_SIZE);
}

/**
 * Get current slot estimate + expiry offset.
 */
export function defaultExpirySlot(currentSlot: number): bigint {
  return BigInt(currentSlot + 86_400); // ~24h
}
