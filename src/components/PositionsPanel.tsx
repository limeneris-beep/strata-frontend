// Positions panel — active orders from chain

import { useEffect, useState, useCallback } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { PROGRAM_ID, ORDER_SIZE } from "@/lib/constants";
import { decodeOrder, type OrderData } from "@/lib/serum";
import { fmtPrice, fmtBaseSize } from "@/lib/utils";
import { RefreshCw } from "lucide-react";

export function PositionsPanel() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!wallet.publicKey) return;
    setLoading(true);
    try {
      const accounts = await connection.getProgramAccounts(PROGRAM_ID, {
        filters: [
          { dataSize: ORDER_SIZE },
          { memcmp: { offset: 16, bytes: wallet.publicKey.toBase58() } },
        ],
      });
      const decoded = accounts
        .map((a) => decodeOrder(a.account.data))
        .filter((o): o is OrderData => o !== null && o.status === 0);
      setOrders(decoded);
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
    }
  }, [connection, wallet.publicKey]);

  useEffect(() => {
    if (!wallet.connected) return;
    refresh();
    const iv = setInterval(refresh, 5_000);
    return () => clearInterval(iv);
  }, [wallet.connected, refresh]);

  if (!wallet.connected) {
    return <div style={{ color: "var(--text-dim)", fontSize: "0.7rem", padding: "8px" }}>Connect wallet</div>;
  }

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
        <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600 }}>
          Open Orders ({orders.length})
        </span>
        <button onClick={refresh} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-dim)" }}>
          <RefreshCw size={12} className={loading ? "spin" : ""} />
        </button>
      </div>
      {orders.length === 0 ? (
        <div style={{ color: "var(--text-dim)", fontSize: "0.7rem" }}>No open orders</div>
      ) : (
        <div style={{ maxHeight: "150px", overflow: "auto" }}>
          <div className="data-table-header">
            <span style={{ flex: 1 }}>Side</span>
            <span style={{ flex: 1, textAlign: "right" }}>Price</span>
            <span style={{ flex: 1, textAlign: "right" }}>Size</span>
            <span style={{ flex: 1, textAlign: "right" }}>Filled</span>
          </div>
          {orders.map((o) => {
            const filled = Number(o.size - o.remainingSize);
            const pct = o.size > 0n ? (filled / Number(o.size)) * 100 : 0;
            const isBuy = o.side === 0;
            return (
              <div key={o.orderId.toString()} className="data-row">
                <span style={{ flex: 1, color: isBuy ? "var(--green)" : "var(--red)", fontWeight: 600 }}>
                  {isBuy ? "BUY" : "SELL"}
                </span>
                <span style={{ flex: 1, textAlign: "right", color: "var(--text-secondary)" }}>
                  ${fmtPrice(o.price)}
                </span>
                <span style={{ flex: 1, textAlign: "right", color: "var(--text-muted)" }}>
                  {fmtBaseSize(o.remainingSize)}
                </span>
                <span style={{ flex: 1, textAlign: "right", color: pct > 0 ? "var(--green)" : "var(--text-dim)" }}>
                  {pct > 0 ? `${Math.round(pct)}%` : "—"}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
