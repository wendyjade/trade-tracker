"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { CalendarDay } from "@/lib/mock-data";

export function CalendarPanel({ days, monthLabel }: { days: CalendarDay[]; monthLabel: string }) {
  const initialSelectedDate = useMemo(
    () => days.find((day) => day.active && day.dateKey)?.dateKey ?? days.find((day) => day.dateKey && day.status !== "inactive")?.dateKey ?? null,
    [days]
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(initialSelectedDate);
  const selectedDay = days.find((day) => day.dateKey === selectedDate) ?? null;

  return (
    <article className="panel calendar-panel" id="calendar">
      <div className="section-heading">
        <div>
          <p className="eyebrow">P&amp;L Calendar</p>
          <h3 className="section-title">{monthLabel}</h3>
        </div>
        <div className="pill">Realized P&amp;L</div>
      </div>

      <div className="calendar-weekdays">
        <span>Mon</span>
        <span>Tue</span>
        <span>Wed</span>
        <span>Thu</span>
        <span>Fri</span>
        <span>Sat</span>
        <span>Sun</span>
      </div>

      <div className="calendar-grid">
        {days.map((day, index) => {
          const content = (
            <>
              <span className="day-number">{day.day}</span>
              <div className="day-body">
                {day.currency ? <strong className="day-value">{day.currency}</strong> : <strong className="day-value muted">—</strong>}
                {day.caption ? <small className="day-caption">{day.caption}</small> : null}
              </div>
            </>
          );

          return (
            <div className="calendar-cell" key={`${day.day}-${index}`} onClick={() => setSelectedDate(day.dateKey ?? null)}>
              {day.dateKey ? (
                <Link
                  className={`day-card ${day.status} ${day.active ? "active" : ""} ${day.dateKey === selectedDate ? "selected" : ""}`}
                  href={`/days/${day.dateKey}`}
                >
                  {content}
                </Link>
              ) : (
                <div className={`day-card ${day.status} ${day.active ? "active" : ""} ${day.dateKey === selectedDate ? "selected" : ""}`}>
                  {content}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="calendar-detail">
        <div>
          <p className="eyebrow">Selected Day</p>
          <h4 className="section-title">
            {selectedDay?.dateKey ? formatSelectedDate(selectedDay.dateKey) : "Choose a trading day"}
          </h4>
        </div>
        <div className="calendar-detail-grid">
          <div className="journal-card">
            <span className="label">Realized P&amp;L</span>
            <strong>{selectedDay?.currency ?? "—"}</strong>
          </div>
          <div className="journal-card">
            <span className="label">Closed Trades</span>
            <strong>{selectedDay?.caption ?? "No trades"}</strong>
          </div>
        </div>
      </div>
    </article>
  );
}

function formatSelectedDate(dateKey: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(dateKey));
}
