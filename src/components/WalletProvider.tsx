"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ConnectionProvider,
  WalletProvider as AdapterWalletProvider,
  useWallet as useAdapterWallet,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { Connection, PublicKey } from "@solana/web3.js";

type WalletContextValue = {
  publicKey: PublicKey | null;
  connected: boolean;
  connecting: boolean;
  balance: number | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
};

const WalletContext = createContext<WalletContextValue | null>(null);
const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";

function WalletStateProvider({ children }: { children: ReactNode }) {
  const { publicKey, connected, connecting, connect, disconnect } = useAdapterWallet();
  const [balance, setBalance] = useState<{ address: string; sol: number } | null>(null);

  useEffect(() => {
    if (!publicKey) return;

    let active = true;
    // Privacy: balance visible only to owner.
    const connection = new Connection(RPC, "confirmed");
    connection.getBalance(publicKey).then((lamports) => {
      if (active) setBalance({ address: publicKey.toBase58(), sol: Number(lamports) / 1e9 });
    }).catch(() => {
      if (active) setBalance(null);
    });

    return () => { active = false; };
  }, [publicKey]);

  const currentBalance = publicKey && balance?.address === publicKey.toBase58() ? balance.sol : null;
  const value = useMemo(() => ({
    publicKey,
    connected,
    connecting,
    balance: currentBalance,
    connect,
    disconnect,
  }), [publicKey, connected, connecting, currentBalance, connect, disconnect]);

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const wallets = useMemo(() => [], []);

  return (
    <ConnectionProvider endpoint={RPC}>
      <AdapterWalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <WalletStateProvider>{children}</WalletStateProvider>
        </WalletModalProvider>
      </AdapterWalletProvider>
    </ConnectionProvider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) throw new Error("useWallet must be used within WalletProvider");
  return context;
}
