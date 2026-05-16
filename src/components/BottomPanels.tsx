// Bottom panels — tabbed: Open Orders / Positions / Trade History / Balances
// Table format matching old Strata terminal

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletStore, useFills } from "@/store";
import { MyOrders } from "./MyOrders";
import { DepositModal } from "./DepositModal";
import { fmtAtomic, fmtPrice, fmtBaseSize } from "@/lib/utils";
import { BASE_DECIMALS, QUOTE_DECIMALS } from "@/lib/constants";

type Tab = "orders" | "positions" | "history" | "balances";

export function BottomPanels() {
  const [tab, setTab] = useState<Tab>("orders");
  const wallet = useWallet();
  const ua = useWalletStore((s) => s.userAccount);
  const solBalance = useWalletStore((s) => s.solBalance);
  const fills = useFills((s) => s.fills);
  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);

  return (
    <div className="bottom-panels">
      {/* Tabs */}
      <div className="bottom-tabs">
        {([
          ["orders", "Open Orders"],
          ["positions", "Positions"],
          ["history", "Trade History"],
          ["balances", "Balances"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            className={`bottom-tab ${tab === key ? "active" : ""}`}
            onClick={() => setTab(key)}
          >
            {label}
            {key === "orders" && wallet.connected && (
              <span className="bottom-tab-badge">·</span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bottom-content">
        {/* Open Orders */}
        {tab === "orders" && (
          <div style={{ height: "100%" }}>
            <MyOrders />
          </div>
        )}

        {/* Positions */}
        {tab === "positions" && (
          <div className="empty-state">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8M12 17v4" />
            </svg>
            <span>No open positions</span>
          </div>
        )}

        {/* Trade History (Fills) */}
        {tab === "history" && (
          <>
            {fills.length === 0 ? (
              <div className="empty-state">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>No trade history</span>
              </div>
            ) : (
              <>
                <div className="data-table-header">
                  <span style={{ flex: 1 }}>Price</span>
                  <span style={{ flex: 1, textAlign: "right" }}>Size</span>
                  <span style={{ flex: 0.8, textAlign: "right" }}>Time</span>
                </div>
                {fills.slice(0, 100).map((f) => {
                  const isAvl = f.makerPda === "<AVL>";
                  return (
                    <div key={f.id} className="data-row">
                      <span style={{ flex: 1, color: isAvl ? "var(--text-muted)" : "var(--text-secondary)" }}>
                        ${fmtPrice(f.price)}
                      </span>
                      <span style={{ flex: 1, textAlign: "right", color: "var(--text-muted)" }}>
                        {fmtBaseSize(f.fillSize)}
                      </span>
                      <span style={{ flex: 0.8, textAlign: "right", color: "var(--text-tertiary)", fontSize: "11px" }}>
                        {new Date(f.timestamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </span>
                    </div>
                  );
                })}
              </>
            )}
          </>
        )}

        {/* Balances */}
        {tab === "balances" && (
          <div style={{ padding: "16px" }}>
            {wallet.connected && ua?.exists ? (
              <div style={{ display: "flex", gap: "40px" }}>
                <div className="market-bar-stat">
                  <span className="market-bar-label" style={{ fontSize: "10.5px" }}>SOL Available</span>
                  <span className="market-bar-value" style={{ fontSize: "14px" }}>{fmtAtomic(ua.baseBalance, BASE_DECIMALS)}</span>
                  <span className="market-bar-label" style={{ fontSize: "10px", marginTop: "2px" }}>{fmtAtomic(ua.baseLocked, BASE_DECIMALS)} locked</span>
                </div>
                <div className="market-bar-stat">
                  <span className="market-bar-label" style={{ fontSize: "10.5px" }}>USDC Available</span>
                  <span className="market-bar-value" style={{ fontSize: "14px" }}>{fmtAtomic(ua.quoteBalance, QUOTE_DECIMALS)}</span>
                  <span className="market-bar-label" style={{ fontSize: "10px", marginTop: "2px" }}>{fmtAtomic(ua.quoteLocked, QUOTE_DECIMALS)} locked</span>
                </div>
                <div className="market-bar-stat">
                  <span className="market-bar-label" style={{ fontSize: "10.5px" }}>Wallet SOL</span>
                  <span className="market-bar-value" style={{ fontSize: "14px" }}>{solBalance?.toFixed(3) ?? "—"}</span>
                </div>
                <div style={{ marginLeft: "auto", display: "flex", gap: "6px", alignItems: "flex-end" }}>
                  <button onClick={() => setShowDeposit(true)} className="btn btn-deposit">Deposit</button>
                  <button onClick={() => setShowWithdraw(true)} className="btn btn-withdraw">Withdraw</button>
                </div>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: "32px" }}>
                <span>{wallet.connected ? "Place your first order to create a Strata account" : "Connect wallet to view balances"}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {showDeposit && <DepositModal onClose={() => setShowDeposit(false)} />}
      {showWithdraw && <DepositModal onClose={() => setShowWithdraw(false)} mode="withdraw" />}
    </div>
  );
}
