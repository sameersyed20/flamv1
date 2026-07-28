import React from "react";

export default function ErrorState({ error, onRetry, onReset }) {
  const isApiKeyError = error?.toLowerCase().includes("api key");
  const isNetworkError = error?.toLowerCase().includes("failed to fetch") || error?.toLowerCase().includes("network");
  const isTimeoutError = error?.toLowerCase().includes("timed out");

  return (
    <div className="error-section" role="alert" aria-live="assertive">
      <div className="error-icon" aria-hidden="true">
        {isApiKeyError ? "🔑" : isTimeoutError ? "⏱️" : isNetworkError ? "📡" : "⚠️"}
      </div>

      <h2 className="error-title">
        {isApiKeyError
          ? "API Key Not Configured"
          : isTimeoutError
          ? "Request Timed Out"
          : isNetworkError
          ? "Connection Error"
          : "Something Went Wrong"}
      </h2>

      <p className="error-message">{error || "An unexpected error occurred. Please try again."}</p>

      {isApiKeyError && (
        <div className="error-detail">
          Add your Groq API key to <strong>server/.env</strong>:<br />
          <code>GROQ_API_KEY=your_key_here</code>
          <br /><br />
          Get a free key (no billing required) at{" "}
          <a
            href="https://console.groq.com/keys"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "var(--accent-primary)" }}
          >
            console.groq.com/keys
          </a>
        </div>
      )}

      <div className="error-actions">
        {onRetry && (
          <button
            id="retry-btn"
            className="btn btn-primary"
            onClick={onRetry}
            aria-label="Retry generating itinerary"
          >
            🔄 Try Again
          </button>
        )}
        <button
          id="start-over-btn"
          className="btn btn-secondary"
          onClick={onReset}
          aria-label="Start over with a new trip"
        >
          ← New Trip
        </button>
      </div>
    </div>
  );
}
