"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Connection, PublicKey } from "@solana/web3.js";

type PhantomProvider = {
  isPhantom?: boolean;
  publicKey?: PublicKey;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: PublicKey }>;
  disconnect: () => Promise<void>;
  on: (event: string, callback: (publicKey?: PublicKey) => void) => void;
};

declare global {
  interface Window {
    solana?: PhantomProvider;
  }
}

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

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [provider, setProvider] = useState<PhantomProvider | null>(null);
  const [publicKey, setPublicKey] = useState<PublicKey | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    const phantom = window.solana?.isPhantom ? window.solana : null;
    setProvider(phantom);
    if (phantom) {
      phantom.connect({ onlyIfTrusted: true }).then((response) => {
        setPublicKey(response.publicKey);
      }).catch(() => undefined);
      phantom.on("accountChanged", (key) => setPublicKey(key || null));
    }
  }, []);

  useEffect(() => {
    if (!publicKey) {
      setBalance(null);
      return;
    }
    // Privacy: balance visible only to owner.
    const connection = new Connection(RPC, "confirmed");
    connection.getBalance(publicKey).then((lamports) => {
      setBalance(Number(lamports) / 1e9);
    }).catch(() => setBalance(null));
  }, [publicKey]);

  const connect = async () => {
    if (!provider) {
      window.open("https://phantom.app/", "_blank", "noopener,noreferrer");
      return;
    }
    setConnecting(true);
    try {
      const response = await provider.connect();
      setPublicKey(response.publicKey);
    } finally {
      setConnecting(false);
    }
  };

  const disconnect = async () => {
    await provider?.disconnect();
    setPublicKey(null);
  };

  const value = useMemo(() => ({
    publicKey,
    connected: Boolean(publicKey),
    connecting,
    balance,
    connect,
    disconnect,
  }), [publicKey, connecting, balance, provider]);

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) throw new Error("useWallet must be used within WalletProvider");
  return context;
}
