// My Orders — compact for bottom panel

import { useEffect, useState, useCallback } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { PROGRAM_ID, ORDER_SIZE } from "@/lib/constants";
import { decodeOrder, type OrderData } from "@/lib/serum";
import { fmtPrice, fmtBaseSize } from "@/lib/utils";

export function MyOrders() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const [orders, setOrders] = useState<OrderData[]>([]);

  const refresh = useCallback(async () => {
    if (!wallet.publicKey) return;
    try {
      const accounts = await connection.getProgramAccounts(PROGRAM_ID, {
        filters: [{ dataSize: ORDER_SIZE }, { memcmp: { offset: 16, bytes: wallet.publicKey.toBase58() } }],
      });
      setOrders(
        accounts.map((a) => decodeOrder(a.account.data)).filter((o): o is OrderData => o !== null && o.status === 0)
      );
    } catch {}
  }, [connection, wallet.publicKey]);

  useEffect(() => {
    if (!wallet.connected) return;
    refresh();
    const iv = setInterval(refresh, 5000);
    return () => clearInterval(iv);
  }, [wallet.connected, refresh]);

  if (!wallet.connected) {
    return (
      <div style={{ padding: "16px", textAlign: "center", color: "var(--text-muted)", fontSize: "0.7rem" }}>
        Connect wallet
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div style={{ padding: "16px", textAlign: "center", color: "var(--text-muted)", fontSize: "0.7rem" }}>
        No open orders
      </div>
    );
  }

  return (
    <div style={{ overflow: "auto", height: "100%" }}>
      <div className="table-row table-header">
        <span style={{ flex: 0.6 }}>Side</span>
        <span style={{ flex: 1, textAlign: "right" }}>Price</span>
        <span style={{ flex: 1, textAlign: "right" }}>Size</span>
        <span style={{ flex: 0.5, textAlign: "right" }}>Fill</span>
      </div>
      {orders.map((o) => {
        const pct = o.size > 0n ? Number((o.size - o.remainingSize) * 100n / o.size) : 0;
        return (
          <div key={o.orderId.toString()} className="table-row">
            <span style={{ flex: 0.6, color: o.side === 0 ? "var(--green)" : "var(--red)", fontWeight: 600, fontSize: "0.65rem" }}>
              {o.side === 0 ? "BUY" : "SELL"}
            </span>
            <span style={{ flex: 1, textAlign: "right", color: "var(--text-dim)" }}>${fmtPrice(o.price)}</span>
            <span style={{ flex: 1, textAlign: "right", color: "var(--text-muted)" }}>{fmtBaseSize(o.size)}</span>
            <span style={{ flex: 0.5, textAlign: "right", color: pct > 0 ? "var(--green)" : "var(--text-muted)", fontSize: "0.63rem" }}>
              {pct > 0 ? `${pct}%` : "—"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
