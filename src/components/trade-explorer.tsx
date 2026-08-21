import type { TradeRow } from "@/lib/mock-data";
import Link from "next/link";

export function TradeExplorer({ trades }: { trades: TradeRow[] }) {
  return (
    <article className="panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Trade Explorer</p>
          <h3 className="section-title">Recent Trades</h3>
        </div>
        <Link className="button button-ghost compact" href="/trades">
          Open full view
        </Link>
      </div>

      <div className="filter-row">
        <span className="tag">Imported trades</span>
        <span className="tag">Daily P&amp;L</span>
        <span className="tag">CSV-driven</span>
        <span className="tag">Completed exits</span>
      </div>

      <div className="table-wrap">
        <table className="trade-table">
          <thead>
            <tr>
              <th className="table-head">Symbol</th>
              <th className="table-head">Shares</th>
              <th className="table-head">Entry</th>
              <th className="table-head">Exit</th>
              <th className="table-head">P&amp;L</th>
              <th className="table-head">Closed</th>
              <th className="table-head">Open</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((trade) => (
              <tr key={trade.id}>
                <td>{trade.symbol}</td>
                <td>{trade.shares}</td>
                <td>{trade.entryPrice}</td>
                <td>{trade.exitPrice}</td>
                <td className={trade.pnlDirection === "positive" ? "positive-text" : "negative-text"}>{trade.pnl}</td>
                <td>{trade.closedAt ?? "—"}</td>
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
  );
}
