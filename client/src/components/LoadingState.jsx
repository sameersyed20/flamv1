import React, { useEffect, useRef, useState } from "react";

export default function LoadingState() {
  const [step, setStep] = useState(0);

  const steps = [
    { label: "Contacting AI model…", icon: "🌐" },
    { label: "Crafting your itinerary…", icon: "✍️" },
    { label: "Organizing stops & tips…", icon: "📍" },
  ];

  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 0),
      setTimeout(() => setStep(2), 2000),
      setTimeout(() => setStep(3), 5000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="loading-section" role="status" aria-label="Generating your trip itinerary">
      <div className="loading-animation" aria-hidden="true">
        <div className="loading-ring" />
        <div className="loading-ring" />
        <div className="loading-ring" />
      </div>

      <div>
        <h2 className="loading-title">Planning your adventure…</h2>
        <p className="loading-subtitle">This usually takes 5–15 seconds</p>
      </div>

      <div className="loading-steps" aria-live="polite">
        {steps.map((s, i) => (
          <div
            key={s.label}
            className={`loading-step ${i < step ? "done" : i === step - 1 ? "active" : ""}`}
          >
            <span className="step-dot" aria-hidden="true" />
            <span>
              {i < step - 1 ? "✓ " : ""}{s.icon} {s.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
