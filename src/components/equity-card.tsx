type EquitySummary = {
  headline: string;
  peakDrawdown: string;
  closedTrades: number;
  totalReturnHint: string;
};

export function EquityCard({ equity }: { equity: EquitySummary }) {
  return (
    <article className="hero-card feature-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Performance Overview</p>
          <h3 className="section-title">Equity Curve</h3>
        </div>
        <div className="pill positive-text">{equity.headline}</div>
      </div>

      <svg viewBox="0 0 640 280" className="chart" aria-label="Equity curve">
        <defs>
          <linearGradient id="curveFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="rgba(233,124,154,0.38)" />
            <stop offset="100%" stopColor="rgba(233,124,154,0)" />
          </linearGradient>
        </defs>
        <path
          d="M 20 210 C 80 190, 100 140, 150 150 S 220 210, 270 165 340 70, 400 90 460 165, 510 120 580 40, 620 54"
          fill="none"
          stroke="#d85784"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 20 210 C 80 190, 100 140, 150 150 S 220 210, 270 165 340 70, 400 90 460 165, 510 120 580 40, 620 54 L 620 260 L 20 260 Z"
          fill="url(#curveFill)"
        />
      </svg>

      <div className="chart-legend">
        <span>
          <i className="legend-dot rose" />
          {equity.totalReturnHint}
        </span>
        <span>
          <i className="legend-dot cream" />
          Peak drawdown: {equity.peakDrawdown}
        </span>
        <span>
          <i className="legend-dot ink" />
          {equity.closedTrades} closed trades
        </span>
      </div>
    </article>
  );
}
