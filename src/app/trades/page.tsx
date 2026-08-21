import { Sidebar } from "@/components/sidebar";
import { TradeExplorer } from "@/components/trade-explorer";
import { getDashboardViewModel } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function TradesPage() {
  const dashboard = await getDashboardViewModel();

  return (
    <div className="app-shell">
      <Sidebar summary={dashboard.sidebar} />
      <main className="main-content">
        <div className="topbar">
          <div>
            <p className="eyebrow">Imported Trades</p>
            <h2 className="topbar-title">Trade review and explorer</h2>
          </div>
          <div className="pill">{dashboard.tradeDetails.length} realized trades imported</div>
        </div>

        <TradeExplorer trades={dashboard.tradeDetails} />
      </main>
    </div>
  );
}
