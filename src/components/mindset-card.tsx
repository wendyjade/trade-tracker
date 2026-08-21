type MindsetData = {
  title: string;
  score: string;
  tags: string[];
  note: string;
};

export function MindsetCard({ mindset }: { mindset: MindsetData }) {
  return (
    <article className="hero-card spotlight-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Daily Review</p>
          <h3 className="section-title">{mindset.title}</h3>
        </div>
      </div>

      <div className="mood-ring">
        <div className="mood-core">
          <span className="subtle-text">Rule Score</span>
          <strong className="mood-value">{mindset.score}</strong>
        </div>
      </div>

      <div className="tag-row">
        {mindset.tags.map((tag, index) => (
          <span className={`tag soft ${index === mindset.tags.length - 1 ? "alert" : ""}`} key={tag}>
            {tag}
          </span>
        ))}
      </div>

      <p className="note">{mindset.note}</p>
    </article>
  );
}
