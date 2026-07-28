/**
 * parseItinerary.js
 *
 * Robust JSON extraction and schema validation for AI-returned itinerary data.
 * Handles: malformed JSON, markdown fences, extra prose, missing fields.
 */

/** Attempt to extract valid JSON from a raw string */
export function extractJSON(text) {
  if (!text || typeof text !== "string") {
    throw new Error("Empty or invalid response from server");
  }

  const trimmed = text.trim();

  // 1. Direct parse
  try {
    return JSON.parse(trimmed);
  } catch (_) {}

  // 2. Strip markdown code fences
  const stripped = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(stripped);
  } catch (_) {}

  // 3. Extract between first { and last }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch (_) {}
  }

  throw new Error("Could not parse JSON from response. The AI may have returned malformed data.");
}

/** Validate and fill in defaults for an itinerary object */
export function validateItinerary(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Expected a JSON object for the itinerary");
  }

  if (!Array.isArray(raw.days)) {
    throw new Error("Itinerary is missing a 'days' array");
  }

  if (raw.days.length === 0) {
    throw new Error("Itinerary has no days — the AI may not have understood your request");
  }

  const validTypes = new Set([
    "sightseeing", "food", "nature", "culture",
    "adventure", "shopping", "accommodation", "transport",
  ]);

  const days = raw.days.map((day, dayIdx) => {
    if (typeof day !== "object" || day === null) {
      throw new Error(`Day at index ${dayIdx} is not a valid object`);
    }

    const dayNum = typeof day.day === "number" ? day.day : dayIdx + 1;

    const stops = Array.isArray(day.stops)
      ? day.stops
          .filter((s) => s && typeof s === "object" && s.name)
          .map((stop, stopIdx) => ({
            id: stop.id || `stop-${dayNum}-${stopIdx + 1}`,
            time: stop.time || "",
            name: stop.name,
            type: validTypes.has(stop.type) ? stop.type : "sightseeing",
            description: stop.description || "",
            tips: stop.tips || "",
            duration: stop.duration || "",
          }))
      : [];

    return {
      day: dayNum,
      date: day.date || `Day ${dayNum}`,
      theme: day.theme || `Day ${dayNum}`,
      stops,
    };
  });

  return {
    title: typeof raw.title === "string" ? raw.title : "Your Trip",
    destination: typeof raw.destination === "string" ? raw.destination : "Your Destination",
    summary: typeof raw.summary === "string" ? raw.summary : "",
    totalDays: days.length,
    days,
  };
}

/** Full pipeline: extract JSON string then validate shape */
export function parseItinerary(rawText) {
  const parsed = extractJSON(rawText);
  return validateItinerary(parsed);
}

/** Type icons for stop types */
export const STOP_TYPE_ICONS = {
  sightseeing: "🏛️",
  food: "🍜",
  nature: "🌿",
  culture: "🎭",
  adventure: "🏔️",
  shopping: "🛍️",
  accommodation: "🏨",
  transport: "🚆",
};
