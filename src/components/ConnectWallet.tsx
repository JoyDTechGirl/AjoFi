"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const WalletMultiButtonDynamic = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((mod) => mod.BaseWalletMultiButton),
  { ssr: false, loading: () => null }
);

export function ConnectWallet({ compact = false }: { compact?: boolean }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!mounted) return null;

  return (
    <WalletMultiButtonDynamic
      className={compact ? "wallet-button compact" : "wallet-button"}
      labels={{
        "change-wallet": "Change wallet",
        connecting: "Connecting ...",
        "copy-address": "Copy address",
        copied: "Copied",
        disconnect: "Disconnect",
        "has-wallet": "Connect Wallet",
        "no-wallet": "Connect Wallet",
      }}
    />
  );
}
