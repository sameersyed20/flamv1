import React, { useState, useRef, useEffect } from "react";

const MAX_CHARS = 1000;

const SUGGESTIONS = [
  "5 days in Tokyo with a focus on food and anime culture",
  "10 days in Italy visiting Rome, Florence, and the Amalfi Coast",
  "Weekend in New York City, first time visitor",
  "2 weeks backpacking through Southeast Asia on a budget",
  "Romantic 7-day trip to Paris and the French Riviera",
];

export default function TripInput({ onSubmit, isLoading }) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);

  // Auto-focus on mount
  useEffect(() => {
    if (textareaRef.current) textareaRef.current.focus();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim().length >= 5 && !isLoading) {
      onSubmit(text);
    }
  };

  const handleKeyDown = (e) => {
    // Cmd/Ctrl + Enter to submit
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      handleSubmit(e);
    }
  };

  const applySuggestion = (suggestion) => {
    setText(suggestion);
    if (textareaRef.current) textareaRef.current.focus();
  };

  const charCount = text.length;
  const isOverLimit = charCount > MAX_CHARS;
  const canSubmit = text.trim().length >= 5 && !isLoading && !isOverLimit;

  return (
    <form className="trip-input-card" onSubmit={handleSubmit} role="form" aria-label="Trip description form">
      <label htmlFor="trip-description" className="trip-input-label">
        ✈️ &nbsp;Where do you want to go?
      </label>

      <textarea
        id="trip-description"
        ref={textareaRef}
        className="trip-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Describe your dream trip — destination, duration, interests, budget, travel style... Be as specific or vague as you like."
        rows={5}
        maxLength={MAX_CHARS + 100}
        aria-describedby="char-count"
        disabled={isLoading}
      />

      <div className="suggestions" role="group" aria-label="Trip suggestions">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            className="suggestion-chip"
            onClick={() => applySuggestion(s)}
            disabled={isLoading}
            title={s}
          >
            {s.length > 40 ? s.slice(0, 38) + "…" : s}
          </button>
        ))}
      </div>

      <div className="trip-input-footer">
        <span
          id="char-count"
          className={`char-count ${isOverLimit ? "warning" : ""}`}
          aria-live="polite"
        >
          {charCount}/{MAX_CHARS}
          {isOverLimit ? " — too long" : ""}
        </span>

        <button
          id="generate-itinerary-btn"
          type="submit"
          className="btn btn-primary"
          disabled={!canSubmit}
          aria-label="Generate itinerary"
        >
          {isLoading ? (
            <>
              <span aria-hidden="true">⏳</span> Planning…
            </>
          ) : (
            <>
              <span aria-hidden="true">🗺️</span> Plan My Trip
            </>
          )}
        </button>
      </div>

      <p style={{ marginTop: "8px", fontSize: "0.75rem", color: "var(--text-muted)" }}>
        Tip: Press <kbd style={{ background: "var(--bg-elevated)", padding: "1px 5px", borderRadius: "4px", fontSize: "0.75rem" }}>Ctrl+Enter</kbd> to submit
      </p>
    </form>
  );
}
