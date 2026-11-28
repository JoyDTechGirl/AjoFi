import Link from "next/link";
import { ConnectWallet } from "@/components/ConnectWallet";
import { AjoAgent } from "@/components/AjoAgent";

export default function AppLayout({children}:{children:React.ReactNode}) {
  return <div className="dashboard-shell">
    <aside className="dashboard-sidebar">
      <Link href="/" className="brand"><span className="brand-mark" />AjoFi</Link>
      <nav>
        <Link className="side-link active" href="/app">Overview</Link>
        <Link className="side-link" href="/app/my-groups">My Groups</Link>
        <Link className="side-link" href="/app/groups">Explore Groups</Link>
        <Link className="side-link" href="/app/notifications">Notifications</Link>
        <Link className="side-link" href="/privacy">Settings</Link>
      </nav>
    </aside>
    <main className="dashboard-main">
      <div className="dashboard-top"><div><div className="eyebrow">AJOFI DASHBOARD</div><h1 style={{margin:"6px 0"}}>Your savings</h1></div><ConnectWallet /></div>
      {children}
    </main>
    <AjoAgent />
  </div>;
}
