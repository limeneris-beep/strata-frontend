// Balance + UserAccount polling — TanStack Query

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import { useWalletStore } from "@/store";
import { findUserAccountPda } from "@/lib/pdas";
import { decodeUserAccount } from "@/lib/serum";

export function useBalances() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const connected = useWalletStore((s) => s.connected);
  const setSolBalance = useWalletStore((s) => s.setSolBalance);
  const setUserAccount = useWalletStore((s) => s.setUserAccount);

  const { refetch } = useQuery({
    queryKey: ["balances", connected ? wallet.publicKey?.toBase58() : null],
    queryFn: async () => {
      if (!wallet.publicKey || !connected) return null;

      // SOL balance
      const bal = await connection.getBalance(wallet.publicKey);
      setSolBalance(bal / 1e9);

      // UserAccount
      const [uaPda] = findUserAccountPda(wallet.publicKey);
      const info = await connection.getAccountInfo(uaPda);
      if (info) {
        const ua = decodeUserAccount(info.data);
        if (ua) {
          const [_, bump] = findUserAccountPda(wallet.publicKey);
          setUserAccount({
            baseBalance: ua.baseBalance,
            quoteBalance: ua.quoteBalance,
            baseLocked: ua.baseLocked,
            quoteLocked: ua.quoteLocked,
            nextOrderNonce: ua.nextOrderNonce,
            exists: true,
            bump,
          });
          return ua;
        }
      }

      setUserAccount({
        baseBalance: 0n,
        quoteBalance: 0n,
        baseLocked: 0n,
        quoteLocked: 0n,
        nextOrderNonce: 0n,
        exists: false,
        bump: 0,
      });
      return null;
    },
    enabled: connected && !!wallet.publicKey,
    refetchInterval: 5_000,
  });

  return { refetch };
}
