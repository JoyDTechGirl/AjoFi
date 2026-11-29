import type { Metadata } from "next";
import { Sora } from "next/font/google";
import "@solana/wallet-adapter-react-ui/styles.css";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "AjoFi | Save together. No story.",
  description: "Transparent community savings on Solana.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className={sora.variable}>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
