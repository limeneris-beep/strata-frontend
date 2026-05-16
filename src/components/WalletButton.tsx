// Wallet button — compact header style

import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWalletStore } from "@/store";

export function WalletButton() {
  const wallet = useWallet();
  const solBalance = useWalletStore((s) => s.solBalance);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      {wallet.connected && solBalance !== null && (
        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
          <span className="status-dot status-dot-green" />
          <span style={{ fontSize: "0.7rem", fontFamily: "var(--font-mono)", color: "var(--text-dim)" }}>
            {solBalance.toFixed(3)} SOL
          </span>
        </div>
      )}
      <WalletMultiButton />
    </div>
  );
}
