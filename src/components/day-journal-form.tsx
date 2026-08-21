"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type DayJournal = {
  thoughts: string;
  wentWell: string;
  improveNext: string;
  updatedAt?: string;
};

export function DayJournalForm({ date, initialJournal }: { date: string; initialJournal: DayJournal | null }) {
  const router = useRouter();
  const [thoughts, setThoughts] = useState(initialJournal?.thoughts ?? "");
  const [wentWell, setWentWell] = useState(initialJournal?.wentWell ?? "");
  const [improveNext, setImproveNext] = useState(initialJournal?.improveNext ?? "");
  const [lastSavedAt, setLastSavedAt] = useState(initialJournal?.updatedAt ?? "");
  const [status, setStatus] = useState(initialJournal?.updatedAt ? `Saved and logged ${formatUpdatedAt(initialJournal.updatedAt)}` : "");
  const [isSaving, setIsSaving] = useState(false);
  const hasSavedContent =
    thoughts.trim().length > 0 || wentWell.trim().length > 0 || improveNext.trim().length > 0;

  async function handleSave() {
    try {
      setIsSaving(true);
      setStatus("");

      const response = await fetch(`/api/day-journals/${date}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          thoughts,
          wentWell,
          improveNext
        })
      });

      if (!response.ok) {
        throw new Error("Could not save your journal entry.");
      }

      const payload = (await response.json()) as { journal?: { updatedAt?: string } };
      const nextSavedAt = payload.journal?.updatedAt ?? "";
      setLastSavedAt(nextSavedAt);
      setStatus(nextSavedAt ? `Saved and logged ${formatUpdatedAt(nextSavedAt)}` : "Saved and logged");
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save your journal entry.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <article className="panel trade-journal-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Trade Journal</p>
          <h3 className="section-title">Your thoughts for this day</h3>
        </div>
        <div className="topbar-actions">
          {status ? <div className="pill">{status}</div> : null}
          <button className="button button-primary" disabled={isSaving} onClick={handleSave} type="button">
            {isSaving ? "Saving..." : "Save journal"}
          </button>
        </div>
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="thoughts">Thoughts on the trades</label>
          <textarea
            id="thoughts"
            rows={6}
            value={thoughts}
            onChange={(event) => {
              setThoughts(event.target.value);
              setStatus("Unsaved changes");
            }}
            placeholder="What were you thinking during the trades, what did you notice, and how did you manage them?"
          />
        </div>

        <div className="journal-grid">
          <div className="journal-card">
            <span className="label">Save Status</span>
            <strong>{status || "Not saved yet"}</strong>
          </div>
          <div className="journal-card">
            <span className="label">Storage</span>
            <strong>{lastSavedAt ? "Saved in local journal history" : "Will save to local journal history"}</strong>
          </div>
        </div>

        <div className="journal-card wide">
          <span className="label">Saved Journal Review</span>
          {hasSavedContent ? (
            <div className="saved-journal-stack">
              <p>
                <strong>Thoughts:</strong> {thoughts}
              </p>
              <p>
                <strong>What went well:</strong> {wentWell}
              </p>
              <p>
                <strong>Improve next time:</strong> {improveNext}
              </p>
            </div>
          ) : (
            <p className="note">No written journal entry has been saved for this trading day yet.</p>
          )}
        </div>

        <div className="journal-grid">
          <div className="field">
            <label htmlFor="wentWell">What went well</label>
            <textarea
              id="wentWell"
              rows={4}
              value={wentWell}
              onChange={(event) => {
                setWentWell(event.target.value);
                setStatus("Unsaved changes");
              }}
              placeholder="Execution, patience, sizing, exits..."
            />
          </div>
          <div className="field">
            <label htmlFor="improveNext">What to improve next time</label>
            <textarea
              id="improveNext"
              rows={4}
              value={improveNext}
              onChange={(event) => {
                setImproveNext(event.target.value);
                setStatus("Unsaved changes");
              }}
              placeholder="Mistakes, missed signals, overtrading, early exits..."
            />
          </div>
        </div>
      </div>
    </article>
  );
}

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}
