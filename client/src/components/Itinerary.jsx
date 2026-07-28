import React, { useState } from "react";
import DayCard from "./DayCard";

export default function Itinerary({ itinerary, onUpdateItinerary, onReset, onRefine, isRefining }) {
  const [showRefinePanel, setShowRefinePanel] = useState(false);
  const [refineText, setRefineText] = useState("");

  // --- Stop operations ---
  const removeStop = (dayNum, stopId) => {
    const updated = {
      ...itinerary,
      days: itinerary.days.map((day) =>
        day.day === dayNum
          ? { ...day, stops: day.stops.filter((s) => s.id !== stopId) }
          : day
      ),
    };
    onUpdateItinerary(updated);
  };

  const moveStop = (dayNum, stopId, direction) => {
    const updated = {
      ...itinerary,
      days: itinerary.days.map((day) => {
        if (day.day !== dayNum) return day;
        const idx = day.stops.findIndex((s) => s.id === stopId);
        if (idx === -1) return day;
        const newStops = [...day.stops];
        const swapIdx = direction === "up" ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= newStops.length) return day;
        [newStops[idx], newStops[swapIdx]] = [newStops[swapIdx], newStops[idx]];
        return { ...day, stops: newStops };
      }),
    };
    onUpdateItinerary(updated);
  };

  // --- Day operations ---
  const removeDay = (dayNum) => {
    const updated = {
      ...itinerary,
      days: itinerary.days.filter((d) => d.day !== dayNum),
      totalDays: itinerary.totalDays - 1,
    };
    onUpdateItinerary(updated);
  };

  const moveDay = (dayNum, direction) => {
    const idx = itinerary.days.findIndex((d) => d.day === dayNum);
    if (idx === -1) return;
    const newDays = [...itinerary.days];
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= newDays.length) return;
    [newDays[idx], newDays[swapIdx]] = [newDays[swapIdx], newDays[idx]];
    onUpdateItinerary({ ...itinerary, days: newDays });
  };

  // --- Refine submit ---
  const handleRefineSubmit = (e) => {
    e.preventDefault();
    if (refineText.trim().length < 3) return;
    onRefine(refineText.trim(), itinerary);
    setRefineText("");
    setShowRefinePanel(false);
  };

  const totalStops = itinerary.days.reduce((acc, d) => acc + d.stops.length, 0);

  return (
    <div className="itinerary-layout">
      {/* Header */}
      <header className="itinerary-header">
        <div className="itinerary-meta">
          <span className="meta-badge">✈️ {itinerary.totalDays} {itinerary.totalDays === 1 ? "Day" : "Days"}</span>
          <span className="meta-badge">📍 {totalStops} Stops</span>
          <span className="meta-badge">🤖 AI Generated</span>
        </div>

        <h1 className="itinerary-title">{itinerary.title}</h1>

        <div className="itinerary-destination">
          <span>📌</span>
          <span>{itinerary.destination}</span>
        </div>

        {itinerary.summary && (
          <p className="itinerary-summary">{itinerary.summary}</p>
        )}

        <div className="itinerary-header-actions">
          <button
            id="refine-toggle-btn"
            className={`btn btn-secondary btn-sm ${showRefinePanel ? "btn-ghost" : ""}`}
            onClick={() => setShowRefinePanel((p) => !p)}
            aria-expanded={showRefinePanel}
            aria-controls="refine-panel"
          >
            ✏️ {showRefinePanel ? "Close" : "Modify Trip"}
          </button>
          <button
            id="new-trip-btn"
            className="btn btn-ghost btn-sm"
            onClick={onReset}
            aria-label="Start a new trip plan"
          >
            ← New Trip
          </button>
        </div>
      </header>

      {/* Refine Panel */}
      {showRefinePanel && (
        <div id="refine-panel" className="refine-panel" role="form" aria-label="Modify itinerary">
          <h3>✏️ Modify Your Itinerary</h3>
          <form onSubmit={handleRefineSubmit}>
            <div className="refine-input-row">
              <input
                id="refine-input"
                type="text"
                className="refine-input"
                value={refineText}
                onChange={(e) => setRefineText(e.target.value)}
                placeholder="e.g. Add a cooking class on Day 2, remove the museum, make it more family friendly…"
                disabled={isRefining}
                aria-label="Modification instruction"
                autoFocus
              />
              <button
                id="refine-submit-btn"
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={refineText.trim().length < 3 || isRefining}
                aria-label="Apply modification"
              >
                {isRefining ? "⏳ Updating…" : "Apply"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Days */}
      {itinerary.days.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">🗺️</span>
          <p className="empty-state-text">
            All days removed. Start a new trip or click "Modify Trip" to add days.
          </p>
          <button className="btn btn-primary btn-sm" onClick={onReset} style={{ marginTop: "16px" }}>
            ← New Trip
          </button>
        </div>
      ) : (
        <div className="days-container" role="list" aria-label="Itinerary days">
          {itinerary.days.map((day, idx) => (
            <DayCard
              key={`day-${day.day}-${idx}`}
              day={day}
              dayIndex={idx}
              totalDays={itinerary.days.length}
              onRemoveStop={removeStop}
              onMoveStop={moveStop}
              onRemoveDay={removeDay}
              onMoveDay={moveDay}
            />
          ))}
        </div>
      )}

      {/* Status bar */}
      <div className="status-bar" role="status" aria-live="polite">
        <span>
          <span className="status-dot" aria-hidden="true" />
          {itinerary.days.length} {itinerary.days.length === 1 ? "day" : "days"} · {totalStops} stops
        </span>
        <span style={{ color: "var(--text-muted)" }}>
          Changes are saved automatically
        </span>
      </div>
    </div>
  );
}
