// Deposit / Withdraw modal — Phoenix theme

import { useState, useCallback } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { getAssociatedTokenAddress } from "@solana/spl-token";
import { depositIx, withdrawIx, createAtaIx } from "@/lib/ix";
import { findUserAccountPda } from "@/lib/pdas";
import { BASE_MINT, QUOTE_MINT } from "@/lib/constants";
import { X } from "lucide-react";

interface Props {
  onClose: () => void;
  mode?: "deposit" | "withdraw";
}

export function DepositModal({ onClose, mode = "deposit" }: Props) {
  const wallet = useWallet();
  const { connection } = useConnection();
  const [asset, setAsset] = useState<number>(0);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txSig, setTxSig] = useState<string | null>(null);

  const submit = useCallback(async () => {
    if (!wallet.publicKey || !wallet.signTransaction) return;
    setError(null);
    setTxSig(null);
    setSubmitting(true);

    try {
      const mint = asset === 0 ? BASE_MINT : QUOTE_MINT;
      const decimals = asset === 0 ? 9 : 6;
      const atomicAmount = BigInt(Math.round(parseFloat(amount) * 10 ** decimals));
      const [userAccount] = findUserAccountPda(wallet.publicKey);
      const userAta = await getAssociatedTokenAddress(mint, wallet.publicKey);
      const ataInfo = await connection.getAccountInfo(userAta);
      const ixs = [];
      if (!ataInfo) ixs.push(createAtaIx(wallet.publicKey, wallet.publicKey, mint));
      ixs.push(
        mode === "deposit"
          ? depositIx(wallet.publicKey, userAccount, userAta, atomicAmount, asset)
          : withdrawIx(wallet.publicKey, userAccount, userAta, atomicAmount, asset)
      );
      const tx = new Transaction().add(...ixs);
      const signed = await wallet.signTransaction(tx);
      const sig = await sendAndConfirmTransaction(connection, signed, []);
      setTxSig(sig);
    } catch (err: any) {
      setError(err.message ?? "Transaction failed");
    } finally {
      setSubmitting(false);
    }
  }, [wallet, connection, asset, amount, mode]);

  const token = asset === 0 ? "SOL" : "USDC";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>
            {mode === "deposit" ? "Deposit" : "Withdraw"}
          </span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
            <X size={16} />
          </button>
        </div>

        <div className="segment-group">
          <button onClick={() => setAsset(0)} className={`segment-btn ${asset === 0 ? "sel-neutral" : ""}`}>SOL</button>
          <button onClick={() => setAsset(1)} className={`segment-btn ${asset === 1 ? "sel-neutral" : ""}`}>USDC</button>
        </div>

        <div className="trade-input">
          <label><span>Amount</span><span>{token}</span></label>
          <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
        </div>

        <button
          onClick={submit}
          disabled={!amount || submitting}
          className="trade-submit green"
          style={{ width: "100%" }}
        >
          {submitting ? "Confirming..." : mode === "deposit" ? "Deposit" : "Withdraw"}
        </button>

        {error && <div className="msg-error">{error}</div>}
        {txSig && (
          <div className="msg-success">
            ✓ Confirmed{" "}
            <a href={`https://explorer.solana.com/tx/${txSig}?cluster=devnet`} target="_blank" rel="noreferrer">
              View tx
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
