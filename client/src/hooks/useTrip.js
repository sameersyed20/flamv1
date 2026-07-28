import { useCallback, useRef, useState } from "react";

/**
 * useTrip — custom hook for fetching and managing trip itinerary state.
 *
 * Handles:
 * - Race conditions via request ID counter (newer request always wins)
 * - Abort via AbortController (stale in-flight requests are cancelled)
 * - Timeout (30s hard limit)
 * - Loading, error, and success states
 * - localStorage persistence
 * - Refinement requests (patch existing itinerary)
 */

const STORAGE_KEY = "wandr_last_itinerary";
const PROMPT_KEY = "wandr_last_prompt";
const TIMEOUT_MS = 30000;

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const prompt = localStorage.getItem(PROMPT_KEY);
    if (raw) return { itinerary: JSON.parse(raw), prompt: prompt || "" };
  } catch (_) {}
  return null;
}

function saveToStorage(itinerary, prompt) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(itinerary));
    localStorage.setItem(PROMPT_KEY, prompt || "");
  } catch (_) {}
}

function clearStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PROMPT_KEY);
  } catch (_) {}
}

export function useTrip() {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [itinerary, setItinerary] = useState(null);
  const [error, setError] = useState(null);
  const [lastPrompt, setLastPrompt] = useState("");

  // Request ID counter — prevents stale responses from overwriting newer ones
  const requestIdRef = useRef(0);
  // AbortController for the current in-flight request
  const abortRef = useRef(null);

  /** Shared fetch logic */
  const callApi = useCallback(async (endpoint, body) => {
    // Cancel any in-flight request
    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    // Increment the counter — this request "owns" this ID
    const thisRequestId = ++requestIdRef.current;

    setStatus("loading");
    setError(null);

    // Timeout: abort after TIMEOUT_MS
    const timeoutId = setTimeout(() => {
      if (abortRef.current === controller) {
        controller.abort();
      }
    }, TIMEOUT_MS);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, requestId: thisRequestId }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Race condition check: if a newer request has started, discard this result
      if (thisRequestId !== requestIdRef.current) {
        return; // silently drop stale response
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: `Server error (${res.status})` }));
        throw new Error(errData.error || `Request failed with status ${res.status}`);
      }

      const data = await res.json();

      // One more race check after async JSON parse
      if (thisRequestId !== requestIdRef.current) return;

      if (!data.itinerary) {
        throw new Error("Server returned no itinerary data.");
      }

      return data.itinerary;
    } catch (err) {
      clearTimeout(timeoutId);

      if (thisRequestId !== requestIdRef.current) return; // stale error, ignore

      if (err.name === "AbortError") {
        throw new Error(
          abortRef.current === controller
            ? "Request timed out after 30 seconds. The AI may be busy — please try again."
            : "Request was cancelled."
        );
      }

      throw err;
    }
  }, []);

  /** Generate a new itinerary from a user prompt */
  const generateItinerary = useCallback(
    async (prompt) => {
      if (!prompt || prompt.trim().length < 5) {
        setError("Please describe your trip in a bit more detail.");
        setStatus("error");
        return;
      }

      try {
        const result = await callApi("/api/plan", { prompt: prompt.trim() });
        if (result) {
          setItinerary(result);
          setLastPrompt(prompt.trim());
          setStatus("success");
          saveToStorage(result, prompt.trim());
        }
      } catch (err) {
        setError(err.message || "Something went wrong. Please try again.");
        setStatus("error");
      }
    },
    [callApi]
  );

  /** Refine the existing itinerary with a follow-up instruction */
  const refineItinerary = useCallback(
    async (prompt, currentItinerary) => {
      if (!prompt || !currentItinerary) return;

      try {
        const result = await callApi("/api/refine", {
          prompt: prompt.trim(),
          currentItinerary,
        });
        if (result) {
          setItinerary(result);
          setStatus("success");
          saveToStorage(result, lastPrompt);
        }
      } catch (err) {
        setError(err.message || "Something went wrong refining your itinerary.");
        setStatus("error");
      }
    },
    [callApi, lastPrompt]
  );

  /** Reset to idle state */
  const reset = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
    setStatus("idle");
    setItinerary(null);
    setError(null);
    setLastPrompt("");
  }, []);

  /** Load from localStorage */
  const loadSaved = useCallback(() => {
    const saved = loadFromStorage();
    if (saved) {
      setItinerary(saved.itinerary);
      setLastPrompt(saved.prompt);
      setStatus("success");
    }
  }, []);

  const hasSaved = !!loadFromStorage();

  const clearSaved = useCallback(() => {
    clearStorage();
    reset();
  }, [reset]);

  return {
    status,
    itinerary,
    error,
    lastPrompt,
    hasSaved,
    generateItinerary,
    refineItinerary,
    reset,
    loadSaved,
    clearSaved,
    setItinerary,
  };
}
