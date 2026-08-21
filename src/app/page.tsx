import { getDashboardViewModel } from "@/lib/dashboard-data";
import { CalendarPanel } from "@/components/calendar-panel";
import { MetricGrid } from "@/components/metric-grid";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { TradeExplorer } from "@/components/trade-explorer";
import { JournalPanel } from "@/components/journal-panel";
import { EquityCard } from "@/components/equity-card";
import { MindsetCard } from "@/components/mindset-card";

export const dynamic = "force-dynamic";

export default async function Home() {
  const dashboardData = await getDashboardViewModel();

  return (
    <div className="app-shell">
      <Sidebar summary={dashboardData.sidebar} />

      <main className="main-content">
        <Topbar monthLabel={dashboardData.calendarMonthLabel} />

        <section className="hero-grid">
          <EquityCard equity={dashboardData.equity} />
          <MindsetCard mindset={dashboardData.mindset} />
        </section>

        <section id="analytics">
          <MetricGrid metrics={dashboardData.metrics} />
        </section>

        <section className="content-grid">
          <CalendarPanel days={dashboardData.calendarDays} monthLabel={dashboardData.calendarMonthLabel} />
          <TradeExplorer trades={dashboardData.trades} />
          <section id="journal">
            <JournalPanel journal={dashboardData.journal} />
          </section>
        </section>
      </main>
    </div>
  );
}
