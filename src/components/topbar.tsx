import Link from "next/link";

export function Topbar({ monthLabel }: { monthLabel: string }) {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">Imported trading journal</p>
        <h2 className="topbar-title">{monthLabel} at a glance.</h2>
      </div>

      <div className="topbar-actions">
        <Link className="button button-ghost" href="/imports">
          Import CSV
        </Link>
        <Link className="button button-primary" href="/trades">
          Review trades
        </Link>
      </div>
    </header>
  );
}
