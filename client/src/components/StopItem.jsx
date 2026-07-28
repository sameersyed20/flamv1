import React, { useState } from "react";
import { STOP_TYPE_ICONS } from "../utils/parseItinerary";

export default function StopItem({ stop, onRemove, onMoveUp, onMoveDown, canMoveUp, canMoveDown }) {
  const [expanded, setExpanded] = useState(false);

  const icon = STOP_TYPE_ICONS[stop.type] || "📍";

  const handleRemove = (e) => {
    e.stopPropagation();
    onRemove(stop.id);
  };

  const handleMoveUp = (e) => {
    e.stopPropagation();
    onMoveUp(stop.id);
  };

  const handleMoveDown = (e) => {
    e.stopPropagation();
    onMoveDown(stop.id);
  };

  return (
    <div className="stop-item" id={`stop-${stop.id}`}>
      {/* Stop header (always visible) */}
      <div
        className="stop-header"
        onClick={() => setExpanded((prev) => !prev)}
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-controls={`stop-detail-${stop.id}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((prev) => !prev);
          }
        }}
      >
        {/* Time column */}
        <div className="stop-time-col">
          <span className="stop-time">{stop.time || "—"}</span>
          <div className="timeline-line" aria-hidden="true" />
        </div>

        {/* Type icon */}
        <div className={`stop-type-icon stop-type-${stop.type}`} aria-label={stop.type} title={stop.type}>
          {icon}
        </div>

        {/* Name + duration */}
        <div className="stop-main">
          <div className="stop-name">{stop.name}</div>
          {stop.duration && <div className="stop-duration">⏱ {stop.duration}</div>}
        </div>

        {/* Action buttons */}
        <div className="stop-actions" onClick={(e) => e.stopPropagation()} role="group" aria-label={`Actions for ${stop.name}`}>
          <button
            className="btn btn-icon btn-ghost"
            onClick={handleMoveUp}
            disabled={!canMoveUp}
            title="Move stop up"
            aria-label={`Move ${stop.name} up`}
          >
            ↑
          </button>
          <button
            className="btn btn-icon btn-ghost"
            onClick={handleMoveDown}
            disabled={!canMoveDown}
            title="Move stop down"
            aria-label={`Move ${stop.name} down`}
          >
            ↓
          </button>
          <button
            className="btn btn-danger"
            onClick={handleRemove}
            title="Remove this stop"
            aria-label={`Remove ${stop.name}`}
          >
            ✕
          </button>
        </div>

        {/* Expand chevron */}
        <span className={`stop-chevron ${expanded ? "open" : ""}`} aria-hidden="true">▾</span>
      </div>

      {/* Expanded detail */}
      <div
        id={`stop-detail-${stop.id}`}
        className={`stop-detail ${expanded ? "expanded" : "collapsed"}`}
        aria-hidden={!expanded}
      >
        <div className="stop-detail-inner">
          {stop.description && (
            <p className="stop-description">{stop.description}</p>
          )}

          {stop.tips && (
            <div className="stop-tips-box">
              <span className="stop-tips-icon">💡</span>
              <p className="stop-tips-text">{stop.tips}</p>
            </div>
          )}

          {!stop.description && !stop.tips && (
            <p className="stop-description" style={{ fontStyle: "italic", opacity: 0.6 }}>
              No additional details available.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
