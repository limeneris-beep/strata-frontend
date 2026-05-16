// Trade history / fills panel — supports compact sidebar mode

import { useFills } from "@/store";
import { fmtPrice, fmtBaseSize } from "@/lib/utils";

interface Props {
  compact?: boolean;
}

export function FillsPanel({ compact }: Props) {
  const fills = useFills((s) => s.fills);

  if (compact) {
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "var(--bg-panel)" }}>
        <div style={{
          padding: "4px 10px",
          borderBottom: "1px solid var(--border)",
          background: "var(--bg-row)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <span className="panel-title">Recent Trades</span>
          <span style={{ fontSize: "0.58rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
            {fills.length}
          </span>
        </div>
        <div style={{ flex: 1, overflow: "auto" }}>
          {fills.length === 0 ? (
            <div style={{ padding: "12px", textAlign: "center", color: "var(--text-muted)", fontSize: "0.62rem" }}>—</div>
          ) : (
            fills.slice(0, 50).map((f) => {
              const isAvl = f.makerPda === "<AVL>";
              return (
                <div key={f.id} className="table-row" style={{ padding: "1px 10px" }}>
                  <span style={{ flex: 1, color: isAvl ? "var(--text-muted)" : "var(--green)", fontFamily: "var(--font-mono)", fontSize: "0.68rem" }}>
                    {fmtPrice(f.price)}
                  </span>
                  <span style={{ flex: 1, textAlign: "right", color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: "0.68rem" }}>
                    {fmtBaseSize(f.fillSize)}
                  </span>
                  <span style={{ flex: 0.7, textAlign: "right", color: "var(--text-muted)", fontSize: "0.6rem" }}>
                    {new Date(f.timestamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // Full mode (used in bottom panels)
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "8px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border)" }}>
        <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600 }}>
          Trade History ({fills.length})
        </span>
      </div>
      {fills.length === 0 ? (
        <div style={{ padding: "20px 14px", textAlign: "center", color: "var(--text-dim)", fontSize: "0.7rem" }}>
          Waiting for fills...
        </div>
      ) : (
        <div style={{ flex: 1, overflow: "auto" }}>
          <div className="table-row table-header" style={{ padding: "3px 14px" }}>
            <span style={{ flex: 1 }}>Price</span>
            <span style={{ flex: 1, textAlign: "right" }}>Size</span>
            <span style={{ flex: 0.8, textAlign: "right" }}>Time</span>
          </div>
          {fills.slice(0, 100).map((f) => {
            const isAvl = f.makerPda === "<AVL>";
            return (
              <div key={f.id} className="table-row" style={{ padding: "2px 14px" }}>
                <span style={{ flex: 1, color: isAvl ? "var(--text-muted)" : "var(--text-dim)", fontWeight: 500 }}>
                  ${fmtPrice(f.price)}
                </span>
                <span style={{ flex: 1, textAlign: "right", color: "var(--text-muted)" }}>
                  {fmtBaseSize(f.fillSize)}
                </span>
                <span style={{ flex: 0.8, textAlign: "right", color: "var(--text-dim)", fontSize: "0.65rem" }}>
                  {new Date(f.timestamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
