// Account panel — balances + deposit/withdraw

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletStore } from "@/store";
import { fmtAtomic } from "@/lib/utils";
import { BASE_DECIMALS, QUOTE_DECIMALS } from "@/lib/constants";
import { DepositModal } from "./DepositModal";
import { ArrowDownUp } from "lucide-react";

export function AccountPanel() {
  const wallet = useWallet();
  const ua = useWalletStore((s) => s.userAccount);
  const solBalance = useWalletStore((s) => s.solBalance);
  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);

  if (!wallet.connected) {
    return (
      <div style={{ padding: "30px 16px", textAlign: "center" }}>
        <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", lineHeight: 1.6 }}>
          Connect wallet
          <br />
          to view account
        </p>
      </div>
    );
  }

  return (
    <>
      <div style={{ padding: "10px 12px" }}>
        {/* Wallet SOL */}
        <div className="account-row" style={{ marginBottom: "6px" }}>
          <span className="account-row-label">Wallet</span>
          <span className="account-row-val-primary">
            {solBalance?.toFixed(4) ?? "—"} SOL
          </span>
        </div>

        {ua?.exists ? (
          <>
            <div style={{ borderTop: "1px solid var(--border-subtle)", margin: "8px 0", paddingTop: "8px" }}>
              <div className="account-row" style={{ marginBottom: "2px" }}>
                <span className="account-row-label">SOL Available</span>
                <span className="account-row-val-primary">{fmtAtomic(ua.baseBalance, BASE_DECIMALS)}</span>
              </div>
              <div className="account-row" style={{ marginBottom: "6px" }}>
                <span className="account-row-label">SOL Locked</span>
                <span className="account-row-val">{fmtAtomic(ua.baseLocked, BASE_DECIMALS)}</span>
              </div>
              <div className="account-row" style={{ marginBottom: "2px" }}>
                <span className="account-row-label">USDC Available</span>
                <span className="account-row-val-primary">{fmtAtomic(ua.quoteBalance, QUOTE_DECIMALS)}</span>
              </div>
              <div className="account-row" style={{ marginBottom: "10px" }}>
                <span className="account-row-label">USDC Locked</span>
                <span className="account-row-val">{fmtAtomic(ua.quoteLocked, QUOTE_DECIMALS)}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "6px" }}>
              <button className="account-btn" onClick={() => setShowDeposit(true)}>
                <ArrowDownUp size={11} style={{ marginRight: 4 }} />
                Deposit
              </button>
              <button className="account-btn" onClick={() => setShowWithdraw(true)}>
                <ArrowDownUp size={11} style={{ marginRight: 4, transform: "rotate(180deg)" }} />
                Withdraw
              </button>
            </div>
          </>
        ) : (
          <div style={{ padding: "16px 0", textAlign: "center" }}>
            <p style={{ fontSize: "0.68rem", color: "var(--text-dim)", lineHeight: 1.5 }}>
              No Strata account.
              <br />
              Place order to create.
            </p>
          </div>
        )}
      </div>

      {showDeposit && <DepositModal onClose={() => setShowDeposit(false)} />}
      {showWithdraw && <DepositModal onClose={() => setShowWithdraw(false)} mode="withdraw" />}
    </>
  );
}
