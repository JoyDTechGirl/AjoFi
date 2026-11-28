"use client";

import { useWallet } from "./WalletProvider";

export function ConnectWallet({ compact = false }: { compact?: boolean }) {
  const wallet = useWallet();
  const short = wallet.publicKey?.toBase58();
  return (
    <button
      className={compact ? "wallet-button compact" : "wallet-button"}
      onClick={() => wallet.connected ? wallet.disconnect() : wallet.connect()}
      disabled={wallet.connecting}
    >
      {wallet.connecting
        ? "Connecting..."
        : wallet.connected && short
          ? `${short.slice(0, 4)}...${short.slice(-4)}`
          : "Connect Wallet"}
    </button>
  );
}
