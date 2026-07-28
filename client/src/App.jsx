import React from "react";
import { useTrip } from "./hooks/useTrip";
import TripInput from "./components/TripInput";
import Itinerary from "./components/Itinerary";
import LoadingState from "./components/LoadingState";
import ErrorState from "./components/ErrorState";

export default function App() {
  const {
    status,
    itinerary,
    error,
    lastPrompt,
    hasSaved,
    generateItinerary,
    refineItinerary,
    reset,
    loadSaved,
    setItinerary,
  } = useTrip();

  const handleRetry = () => {
    if (lastPrompt) generateItinerary(lastPrompt);
  };

  const handleUpdateItinerary = (updated) => {
    setItinerary(updated);
    // Persist updated state to localStorage
    try {
      localStorage.setItem("wandr_last_itinerary", JSON.stringify(updated));
    } catch (_) {}
  };

  return (
    <div className="app">
      {/* Navigation Header */}
      <nav className="header" role="navigation" aria-label="Main navigation">
        <div
          className="header-logo"
          onClick={status === "success" ? reset : undefined}
          role={status === "success" ? "button" : undefined}
          tabIndex={status === "success" ? 0 : undefined}
          aria-label={status === "success" ? "Go back to home" : "Wandr Trip Planner"}
          onKeyDown={(e) => {
            if (status === "success" && (e.key === "Enter" || e.key === " ")) reset();
          }}
        >
          <div className="logo-icon" aria-hidden="true">✈️</div>
          <span className="logo-text">Wandr</span>
        </div>

        <div className="header-actions">
          {status === "success" && (
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              {itinerary?.destination}
            </span>
          )}
        </div>
      </nav>

      {/* Main content */}
      <main id="main-content" aria-label="Trip planner">
        {/* ── IDLE: Hero + Input ── */}
        {status === "idle" && (
          <section className="hero-section" aria-label="Plan your trip">
            {/* Background orbs */}
            <div className="hero-bg-orbs" aria-hidden="true">
              <div className="orb orb-1" />
              <div className="orb orb-2" />
              <div className="orb orb-3" />
            </div>

            <div className="hero-content">
              <div className="hero-badge" aria-label="AI Powered Trip Planning">
                <span>✨</span> AI-Powered Travel Planning
              </div>

              <h1 className="hero-title">
                Your dream trip,{" "}
                <span className="hero-title-gradient">planned in seconds</span>
              </h1>

              <p className="hero-subtitle">
                Describe any trip and Wandr's AI will craft a personalized day-by-day
                itinerary you can explore, customize, and make your own.
              </p>

              <TripInput onSubmit={generateItinerary} isLoading={false} />

              {/* Saved session restore */}
              {hasSaved && (
                <div
                  className="saved-session-banner"
                  onClick={loadSaved}
                  role="button"
                  tabIndex={0}
                  aria-label="Restore your last trip"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") loadSaved();
                  }}
                >
                  <span className="saved-session-banner-icon">💾</span>
                  <span>You have a saved itinerary — <strong>click to restore</strong></span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ── LOADING ── */}
        {status === "loading" && <LoadingState />}

        {/* ── ERROR ── */}
        {status === "error" && (
          <ErrorState
            error={error}
            onRetry={lastPrompt ? handleRetry : null}
            onReset={reset}
          />
        )}

        {/* ── SUCCESS: Itinerary ── */}
        {status === "success" && itinerary && (
          <Itinerary
            itinerary={itinerary}
            onUpdateItinerary={handleUpdateItinerary}
            onReset={reset}
            onRefine={refineItinerary}
            isRefining={status === "loading"}
          />
        )}
      </main>
    </div>
  );
}
