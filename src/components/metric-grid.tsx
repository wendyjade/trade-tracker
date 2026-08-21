import type { Metric } from "@/lib/dashboard-data";

export function MetricGrid({ metrics }: { metrics: Metric[] }) {
  return (
    <section className="metric-grid">
      {metrics.map((metric) => (
        <article className="metric-card" key={metric.label}>
          <span className="subtle-text">{metric.label}</span>
          <strong className="metric-value">{metric.value}</strong>
          <small className={metric.direction === "positive" ? "metric-hint positive-text" : "metric-hint"}>
            {metric.hint}
          </small>
        </article>
      ))}
    </section>
  );
}
