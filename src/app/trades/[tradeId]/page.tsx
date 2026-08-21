import Link from "next/link";
import { notFound } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { getDashboardViewModel, getTradeDetailById } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function TradeDetailPage({ params }: { params: Promise<{ tradeId: string }> }) {
  const [{ tradeId }, dashboard, trade] = await Promise.all([params, getDashboardViewModel(), params.then(({ tradeId: id }) => getTradeDetailById(id))]);

  if (!trade) {
    notFound();
  }

  return (
    <div className="app-shell">
      <Sidebar summary={dashboard.sidebar} />

      <main className="main-content">
        <div className="topbar">
          <div>
            <p className="eyebrow">Individual trade</p>
            <h2 className="topbar-title">
              {trade.symbol} on {trade.closedAt}
            </h2>
          </div>
          <Link className="button button-ghost" href="/trades">
            Back to trades
          </Link>
        </div>

        <article className="panel trade-detail-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Imported from CSV</p>
              <h3 className="section-title">{trade.symbol}</h3>
            </div>
            <div className={`pill ${trade.pnlDirection === "positive" ? "positive-text" : "negative-text"}`}>{trade.pnl}</div>
          </div>

          <div className="trade-detail-grid">
            <div className="journal-card">
              <span className="label">Stock ticker</span>
              <strong>{trade.symbol}</strong>
            </div>
            <div className="journal-card">
              <span className="label">Shares</span>
              <strong>{trade.shares}</strong>
            </div>
            <div className="journal-card">
              <span className="label">Estimated entry</span>
              <strong>{trade.entryPrice}</strong>
            </div>
            <div className="journal-card">
              <span className="label">Entry time</span>
              <strong>{trade.entryAt}</strong>
            </div>
            <div className="journal-card">
              <span className="label">Exit</span>
              <strong>{trade.exitPrice}</strong>
            </div>
            <div className="journal-card">
              <span className="label">Exit time</span>
              <strong>{trade.exitAt}</strong>
            </div>
            <div className="journal-card">
              <span className="label">Holding duration</span>
              <strong>{trade.holdingDuration}</strong>
            </div>
            <div className="journal-card">
              <span className="label">Source row</span>
              <strong>{trade.source}</strong>
            </div>
          </div>

          <p className="note">
            Entry price and entry time are reconstructed from the imported buy lots already in your Trading 212 CSV,
            while the exit time comes directly from the matching sell row.
          </p>
        </article>
      </main>
    </div>
  );
}
