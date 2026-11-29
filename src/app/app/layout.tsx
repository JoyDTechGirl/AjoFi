import { ConnectWallet } from "@/components/ConnectWallet";
import { AjoAgent } from "@/components/AjoAgent";
import { DashboardSidebar } from "./DashboardSidebar";

export default function AppLayout({children}:{children:React.ReactNode}) {
  return <div className="dashboard-shell">
    <DashboardSidebar />
    <main className="dashboard-main">
      <div className="dashboard-top"><div><div className="eyebrow">AJOFI DASHBOARD</div><h1 style={{margin:"6px 0"}}>Your savings</h1></div><ConnectWallet /></div>
      {children}
    </main>
    <AjoAgent />
  </div>;
}
