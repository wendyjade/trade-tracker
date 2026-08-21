import Link from "next/link";
import { notFound } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { DayJournalForm } from "@/components/day-journal-form";
import { getDashboardViewModel, getTradingDayViewModel } from "@/lib/dashboard-data";
import { getDayJournal } from "@/lib/day-journal-store";

export const dynamic = "force-dynamic";

export default async function TradingDayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const [dashboard, day, journal] = await Promise.all([
    getDashboardViewModel(),
    getTradingDayViewModel(date),
    getDayJournal(date)
  ]);

  if (!day) {
    notFound();
  }

  return (
    <div className="app-shell">
      <Sidebar summary={dashboard.sidebar} />

      <main className="main-content">
        <div className="topbar">
          <div>
            <p className="eyebrow">Trading Day Review</p>
            <h2 className="topbar-title">{day.title}</h2>
          </div>
          <div className="topbar-actions">
            <div className={`pill ${day.pnl.startsWith("+") ? "positive-text" : day.pnl.startsWith("-") ? "negative-text" : ""}`}>{day.pnl}</div>
            <div className="pill">{day.tradeCountLabel}</div>
            <Link className="button button-ghost" href="/#calendar">
              Back to calendar
            </Link>
          </div>
        </div>

        <article className="panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Trades Taken</p>
              <h3 className="section-title">Entries, exits, and P&amp;L</h3>
            </div>
          </div>

          <div className="table-wrap">
            <table className="trade-table">
              <thead>
                <tr>
                  <th className="table-head">Ticker</th>
                  <th className="table-head">Shares</th>
                  <th className="table-head">Entry</th>
                  <th className="table-head">Entry Time</th>
                  <th className="table-head">Exit</th>
                  <th className="table-head">Exit Time</th>
                  <th className="table-head">P&amp;L</th>
                  <th className="table-head">Open</th>
                </tr>
              </thead>
              <tbody>
                {day.trades.map((trade) => (
                  <tr key={trade.id}>
                    <td>{trade.symbol}</td>
                    <td>{trade.shares}</td>
                    <td>{trade.entryPrice}</td>
                    <td>{trade.entryAt}</td>
                    <td>{trade.exitPrice}</td>
                    <td>{trade.exitAt}</td>
                    <td className={trade.pnlDirection === "positive" ? "positive-text" : "negative-text"}>{trade.pnl}</td>
                    <td>
                      <Link className="table-link" href={`/trades/${trade.id}`}>
                        View trade
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <DayJournalForm
          date={date}
          initialJournal={
            journal
              ? {
                  thoughts: journal.thoughts,
                  wentWell: journal.wentWell,
                  improveNext: journal.improveNext,
                  updatedAt: journal.updatedAt
                }
              : null
          }
        />
      </main>
    </div>
  );
}
