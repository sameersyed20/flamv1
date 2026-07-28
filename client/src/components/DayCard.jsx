import React, { useState } from "react";
import StopItem from "./StopItem";

export default function DayCard({ day, dayIndex, totalDays, onRemoveStop, onMoveStop, onRemoveDay, onMoveDay }) {
  const [expanded, setExpanded] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleRemoveStop = (stopId) => {
    onRemoveStop(day.day, stopId);
  };

  const handleMoveStop = (stopId, direction) => {
    onMoveStop(day.day, stopId, direction);
  };

  const handleRemoveDay = () => {
    if (confirmDelete) {
      onRemoveDay(day.day);
    } else {
      setConfirmDelete(true);
      // Auto-cancel confirm after 3 seconds
      setTimeout(() => setConfirmDelete(false), 3000);
    }
  };

  const stopCount = day.stops.length;

  return (
    <article
      className="day-card"
      id={`day-${day.day}`}
      style={{ animationDelay: `${dayIndex * 80}ms` }}
      aria-label={`Day ${day.day}: ${day.theme}`}
    >
      {/* Day card header */}
      <div
        className="day-card-header"
        onClick={() => setExpanded((prev) => !prev)}
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-controls={`day-stops-${day.day}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((prev) => !prev);
          }
        }}
      >
        {/* Day number badge */}
        <div className="day-number-badge" aria-hidden="true">
          <span className="day-number-label">Day</span>
          <span className="day-number-value">{day.day}</span>
        </div>

        {/* Day info */}
        <div className="day-info">
          <div className="day-theme">{day.theme}</div>
          <div className="day-date">{day.date}</div>
        </div>

        {/* Stop count */}
        <span className="day-stop-count">
          {stopCount} {stopCount === 1 ? "stop" : "stops"}
        </span>

        {/* Day controls */}
        <div
          className="day-controls"
          onClick={(e) => e.stopPropagation()}
          role="group"
          aria-label={`Controls for Day ${day.day}`}
        >
          <button
            className="btn btn-icon btn-ghost"
            onClick={() => onMoveDay(day.day, "up")}
            disabled={dayIndex === 0}
            title="Move day up"
            aria-label={`Move Day ${day.day} up`}
          >
            ↑
          </button>
          <button
            className="btn btn-icon btn-ghost"
            onClick={() => onMoveDay(day.day, "down")}
            disabled={dayIndex === totalDays - 1}
            title="Move day down"
            aria-label={`Move Day ${day.day} down`}
          >
            ↓
          </button>
          <button
            className={`btn btn-sm ${confirmDelete ? "btn-primary" : "btn-danger"}`}
            onClick={handleRemoveDay}
            title={confirmDelete ? "Click again to confirm" : "Remove this day"}
            aria-label={confirmDelete ? `Confirm remove Day ${day.day}` : `Remove Day ${day.day}`}
            style={{ fontSize: "0.75rem", minWidth: "28px" }}
          >
            {confirmDelete ? "Sure?" : "✕"}
          </button>
        </div>

        <span className={`day-chevron ${expanded ? "open" : ""}`} aria-hidden="true">▾</span>
      </div>

      {/* Stops list */}
      <div
        id={`day-stops-${day.day}`}
        className={`day-stops-list ${expanded ? "expanded" : "collapsed"}`}
        aria-hidden={!expanded}
      >
        {stopCount === 0 ? (
          <div className="empty-state" style={{ padding: "24px" }}>
            <span className="empty-state-icon" style={{ fontSize: "2rem" }}>🗺️</span>
            <p className="empty-state-text">All stops removed. Add more or delete this day.</p>
          </div>
        ) : (
          day.stops.map((stop, idx) => (
            <StopItem
              key={stop.id}
              stop={stop}
              onRemove={handleRemoveStop}
              onMoveUp={(id) => handleMoveStop(id, "up")}
              onMoveDown={(id) => handleMoveStop(id, "down")}
              canMoveUp={idx > 0}
              canMoveDown={idx < stopCount - 1}
            />
          ))
        )}
      </div>
    </article>
  );
}
