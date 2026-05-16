// PDA derivation helpers — mirror backend-rust/crates/strata-chain/src/pdas.rs

import { PublicKey } from "@solana/web3.js";
import {
  PROGRAM_ID,
  MARKET,
  SPL_TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "./constants";

/**
 * Derive UserAccount PDA: ["user", market, owner]
 */
export function findUserAccountPda(owner: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("user"), MARKET.toBuffer(), owner.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Derive Order PDA: ["order", market, owner, order_seq_le_bytes]
 */
export function findOrderPda(
  owner: PublicKey,
  orderSeq: bigint
): [PublicKey, number] {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(orderSeq);
  return PublicKey.findProgramAddressSync(
    [Buffer.from("order"), MARKET.toBuffer(), owner.toBuffer(), buf],
    PROGRAM_ID
  );
}

/**
 * Derive Market PDA: ["market", base_mint, quote_mint]
 */
export function findMarketPda(
  baseMint: PublicKey,
  quoteMint: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("market"), baseMint.toBuffer(), quoteMint.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Derive ProtocolVault PDA: ["protocol_vault", market]
 */
export function findProtocolVaultPda(
  market: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("protocol_vault"), market.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Derive IntentRecord PDA: ["intent", market, mm_pubkey]
 */
export function findIntentRecordPda(
  mmPubkey: PublicKey,
  market: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("intent"), market.toBuffer(), mmPubkey.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Derive Associated Token Account (ATA)
 */
export function findAta(owner: PublicKey, mint: PublicKey): PublicKey {
  const [ata] = PublicKey.findProgramAddressSync(
    [owner.toBuffer(), SPL_TOKEN_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  return ata;
}
