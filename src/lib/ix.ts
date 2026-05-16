// Instruction builders — ported from backend-rust/crates/strata-chain/src/ix.rs
// Account orderings and data layouts MUST match program-rust/src/ix/*.rs EXACTLY.

import {
  PublicKey,
  TransactionInstruction,
  SystemProgram,
} from "@solana/web3.js";
import {
  PROGRAM_ID,
  MARKET,
  BASE_VAULT,
  QUOTE_VAULT,
  SPL_TOKEN_PROGRAM_ID,
  IxTag,
  Side,
  OrderType,
} from "./constants";

// ── Helpers ──────────────────────────────────────────────────────────────────

function packIx(tag: IxTag, body: Buffer): Buffer {
  return Buffer.concat([Buffer.from([tag]), body]);
}

// ── Init UserAccount ─────────────────────────────────────────────────────────

export function initUserAccountIx(
  payer: PublicKey,
  userAccount: PublicKey,
  bump: number
): TransactionInstruction {
  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      { pubkey: payer, isSigner: true, isWritable: true },
      { pubkey: MARKET, isSigner: false, isWritable: false },
      { pubkey: userAccount, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: packIx(IxTag.InitUserAccount, Buffer.from([bump])),
  });
}

// ── Deposit ──────────────────────────────────────────────────────────────────

export function depositIx(
  owner: PublicKey,
  userAccount: PublicKey,
  userTokenAccount: PublicKey,
  amount: bigint,
  asset: number // 0 = base, 1 = quote
): TransactionInstruction {
  const marketVault = asset === 0 ? BASE_VAULT : QUOTE_VAULT;
  const body = Buffer.alloc(9);
  body.writeBigUInt64LE(amount);
  body.writeUInt8(asset, 8);

  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      { pubkey: owner, isSigner: true, isWritable: true },
      { pubkey: MARKET, isSigner: false, isWritable: false },
      { pubkey: userAccount, isSigner: false, isWritable: true },
      { pubkey: userTokenAccount, isSigner: false, isWritable: true },
      { pubkey: marketVault, isSigner: false, isWritable: true },
      { pubkey: SPL_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    data: packIx(IxTag.Deposit, body),
  });
}

// ── Withdraw ─────────────────────────────────────────────────────────────────

export function withdrawIx(
  owner: PublicKey,
  userAccount: PublicKey,
  userTokenAccount: PublicKey,
  amount: bigint,
  asset: number
): TransactionInstruction {
  const marketVault = asset === 0 ? BASE_VAULT : QUOTE_VAULT;
  const body = Buffer.alloc(9);
  body.writeBigUInt64LE(amount);
  body.writeUInt8(asset, 8);

  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      { pubkey: owner, isSigner: true, isWritable: true },
      { pubkey: MARKET, isSigner: false, isWritable: false },
      { pubkey: userAccount, isSigner: false, isWritable: true },
      { pubkey: marketVault, isSigner: false, isWritable: true },
      { pubkey: userTokenAccount, isSigner: false, isWritable: true },
      { pubkey: SPL_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    data: packIx(IxTag.Withdraw, body),
  });
}

// ── Place Order ──────────────────────────────────────────────────────────────

export function placeOrderIx(
  owner: PublicKey,
  userAccount: PublicKey,
  orderPda: PublicKey,
  orderBump: number,
  side: Side,
  orderType: OrderType,
  price: bigint,
  size: bigint,
  expirySlot: bigint
): TransactionInstruction {
  // Body: side(1) order_type(1) pad(2) price(8) size(8) expiry_slot(8) bump(1) = 29 bytes
  const body = Buffer.alloc(29);
  let off = 0;
  body.writeUInt8(side, off); off += 1;
  body.writeUInt8(orderType, off); off += 1;
  off += 2; // pad
  body.writeBigUInt64LE(price, off); off += 8;
  body.writeBigUInt64LE(size, off); off += 8;
  body.writeBigUInt64LE(expirySlot, off); off += 8;
  body.writeUInt8(orderBump, off);

  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      { pubkey: owner, isSigner: true, isWritable: true },
      { pubkey: MARKET, isSigner: false, isWritable: false },
      { pubkey: userAccount, isSigner: false, isWritable: true },
      { pubkey: orderPda, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: packIx(IxTag.PlaceOrder, body),
  });
}

// ── Cancel Order ─────────────────────────────────────────────────────────────

export function cancelOrderIx(
  canceller: PublicKey,
  userAccount: PublicKey,
  orderPda: PublicKey
): TransactionInstruction {
  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      { pubkey: canceller, isSigner: true, isWritable: true },
      { pubkey: MARKET, isSigner: false, isWritable: false },
      { pubkey: userAccount, isSigner: false, isWritable: true },
      { pubkey: orderPda, isSigner: false, isWritable: true },
    ],
    data: Buffer.from([IxTag.CancelOrder]),
  });
}

// ── Create ATA helper (for deposit/withdraw) ─────────────────────────────────

import { createAssociatedTokenAccountInstruction } from "@solana/spl-token";

export function createAtaIx(
  payer: PublicKey,
  owner: PublicKey,
  mint: PublicKey
): TransactionInstruction {
  return createAssociatedTokenAccountInstruction(
    payer,
    owner,
    owner,
    mint
  );
}
