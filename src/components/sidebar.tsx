import Link from "next/link";

type SidebarData = {
  monthLabel: string;
  netPnl: string;
  closedTrades: string;
  averageTrade: string;
  reflection: string;
};

export function Sidebar({ summary }: { summary: SidebarData }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">B</div>
        <div>
          <p className="eyebrow">Trading Journal</p>
          <h1 className="brand-title">BloomTrades</h1>
        </div>
      </div>

      <nav className="nav" aria-label="Primary">
        <Link className="nav-item active" href="/">
          Dashboard
        </Link>
        <Link className="nav-item" href="/#calendar">
          Calendar
        </Link>
        <Link className="nav-item" href="/trades">
          Trades
        </Link>
        <Link className="nav-item" href="/#journal">
          Daily Journal
        </Link>
        <Link className="nav-item" href="/imports">
          Imports
        </Link>
        <Link className="nav-item" href="/#analytics">
          Analytics
        </Link>
      </nav>

      <section className="sidebar-card">
        <p className="eyebrow">{summary.monthLabel}</p>
        <div className="stat-stack">
          <div className="stat-stack-row">
            <span className="subtle-text">Net P&amp;L</span>
            <strong>{summary.netPnl}</strong>
          </div>
          <div className="stat-stack-row">
            <span className="subtle-text">Closed trades</span>
            <strong>{summary.closedTrades}</strong>
          </div>
          <div className="stat-stack-row">
            <span className="subtle-text">Average trade</span>
            <strong>{summary.averageTrade}</strong>
          </div>
        </div>
      </section>

      <section className="sidebar-card muted">
        <p className="eyebrow">Reflection</p>
        <p className="note">{summary.reflection}</p>
      </section>
    </aside>
  );
}
