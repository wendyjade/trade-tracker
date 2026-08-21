type JournalData = {
  reviewTitle: string;
  reviewTradeCount: string;
  environment: string;
  maxRisk: string;
  wentWell: string;
  biggestMistake: string;
  nextPlan: string;
};

export function JournalPanel({ journal }: { journal: JournalData }) {
  return (
    <article className="panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Daily Journal</p>
          <h3 className="section-title">{journal.reviewTitle}</h3>
        </div>
        <div className="pill">{journal.reviewTradeCount}</div>
      </div>

      <div className="journal-grid">
        <div className="journal-card">
          <span className="label">Market Environment</span>
          <strong>{journal.environment}</strong>
        </div>
        <div className="journal-card">
          <span className="label">Maximum Planned Risk</span>
          <strong>{journal.maxRisk}</strong>
        </div>
        <div className="journal-card wide">
          <span className="label">What Went Well</span>
          <p>{journal.wentWell}</p>
        </div>
        <div className="journal-card wide">
          <span className="label">Biggest Mistake</span>
          <p>{journal.biggestMistake}</p>
        </div>
        <div className="journal-card wide">
          <span className="label">Plan For Next Session</span>
          <p>{journal.nextPlan}</p>
        </div>
      </div>
    </article>
  );
}
