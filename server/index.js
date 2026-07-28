const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: ["http://localhost:5173", "http://localhost:3000"] }));
app.use(express.json());

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === "your_groq_api_key_here") {
    return null;
  }
  return new Groq({ apiKey });
};

const SYSTEM_PROMPT = `You are an expert travel planner. Return ONLY a valid JSON object — no markdown, no prose, no explanation.

Schema:
{
  "title": "string",
  "destination": "string",
  "summary": "string (1-2 sentences)",
  "totalDays": number,
  "days": [
    {
      "day": number,
      "date": "string e.g. Day 1",
      "theme": "string",
      "stops": [
        {
          "id": "stop-{day}-{index}",
          "time": "string e.g. 9:00 AM",
          "name": "string",
          "type": "sightseeing|food|nature|culture|adventure|shopping|accommodation|transport",
          "description": "string (1-2 sentences)",
          "tips": "string (1 short tip)",
          "duration": "string e.g. 2 hours"
        }
      ]
    }
  ]
}

Rules:
- Exactly 3 stops per day (no more, no less).
- Keep description and tips concise (1-2 sentences max).
- Stop IDs: "stop-{dayNumber}-{stopIndex}" (e.g. stop-1-1, stop-1-2, stop-1-3).
- Return only the JSON object. No text before or after it.`;

// Helper: validate itinerary shape
function validateItinerary(data) {
  if (!data || typeof data !== "object") throw new Error("Response is not an object");
  if (!Array.isArray(data.days) || data.days.length === 0)
    throw new Error("Missing or empty days array");

  for (const day of data.days) {
    if (typeof day.day !== "number") throw new Error(`Day entry missing 'day' number`);
    if (!Array.isArray(day.stops)) throw new Error(`Day ${day.day} missing stops array`);
    for (const stop of day.stops) {
      if (!stop.name) throw new Error(`Stop missing required 'name' field`);
      if (!stop.id) stop.id = `stop-${day.day}-${day.stops.indexOf(stop)}`;
    }
  }

  if (!data.title) data.title = "Your Trip";
  if (!data.destination) data.destination = "Unknown Destination";
  if (!data.summary) data.summary = "";
  if (!data.totalDays) data.totalDays = data.days.length;

  return data;
}

// Helper: extract JSON from a string that might have extra text
function extractJSON(text) {
  try { return JSON.parse(text); } catch (_) {}

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch (_) {}
  }

  const stripped = text.replace(/```json|```/g, "").trim();
  try { return JSON.parse(stripped); } catch (_) {}

  throw new Error("Could not parse JSON from model response");
}

// Shared call to Groq
async function callGroq(messages) {
  const groq = getGroqClient();
  if (!groq) {
    throw { status: 500, message: "Server is missing a valid GROQ_API_KEY. Please set it in server/.env or environment variables." };
  }

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages,
    temperature: 0.7,
    max_tokens: 8000,
    response_format: { type: "json_object" },
  });

  return completion.choices[0]?.message?.content || "";
}

// POST /api/plan — Generate a new itinerary
app.post("/api/plan", async (req, res) => {
  const { prompt, requestId } = req.body;

  if (!prompt || typeof prompt !== "string" || prompt.trim().length < 5) {
    return res.status(400).json({ error: "Please provide a valid trip description." });
  }

  try {
    const rawText = await callGroq([
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Plan this trip: ${prompt.trim()}` },
    ]);

    if (!rawText || rawText.trim().length === 0) {
      return res.status(502).json({ error: "Model returned an empty response. Please try again." });
    }

    let parsed;
    try {
      parsed = extractJSON(rawText);
    } catch (parseErr) {
      console.error("JSON parse error:", parseErr.message);
      console.error("Raw response:", rawText.slice(0, 500));
      return res.status(502).json({
        error: "The AI returned malformed data. Please try again.",
        detail: parseErr.message,
      });
    }

    let validated;
    try {
      validated = validateItinerary(parsed);
    } catch (validErr) {
      console.error("Validation error:", validErr.message);
      return res.status(502).json({
        error: "The AI response had an unexpected structure. Please try again.",
        detail: validErr.message,
      });
    }

    return res.json({ itinerary: validated, requestId });
  } catch (err) {
    console.error("Groq API error:", err);

    if (err.status === 500 && err.message) {
      return res.status(500).json({ error: err.message });
    }
    if (err.status === 401 || err.message?.includes("API key") || err.message?.includes("api_key")) {
      return res.status(401).json({ error: "Invalid Groq API key. Please check your server/.env file." });
    }
    if (err.status === 429) {
      return res.status(429).json({ error: "API rate limit exceeded. Please wait a moment and try again." });
    }

    return res.status(500).json({ error: "Something went wrong generating your itinerary. Please try again." });
  }
});

// POST /api/refine — Modify an existing itinerary
app.post("/api/refine", async (req, res) => {
  const { prompt, currentItinerary, requestId } = req.body;

  if (!prompt || !currentItinerary) {
    return res.status(400).json({ error: "Missing prompt or current itinerary." });
  }

  try {
    const rawText = await callGroq([
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Here is the current itinerary JSON:\n${JSON.stringify(currentItinerary, null, 2)}\n\nModify it as follows: ${prompt.trim()}\n\nReturn the complete updated itinerary JSON.`,
      },
    ]);

    if (!rawText || rawText.trim().length === 0) {
      return res.status(502).json({ error: "Model returned an empty response." });
    }

    let parsed;
    try {
      parsed = extractJSON(rawText);
    } catch (parseErr) {
      return res.status(502).json({ error: "The AI returned malformed data.", detail: parseErr.message });
    }

    let validated;
    try {
      validated = validateItinerary(parsed);
    } catch (validErr) {
      return res.status(502).json({ error: "The AI response had an unexpected structure.", detail: validErr.message });
    }

    return res.json({ itinerary: validated, requestId });
  } catch (err) {
    console.error("Groq API error:", err);
    if (err.status === 500 && err.message) {
      return res.status(500).json({ error: err.message });
    }
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  const hasKey = !!process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== "your_groq_api_key_here";
  res.json({ status: "ok", hasApiKey: hasKey, provider: "Groq (llama-3.3-70b-versatile)" });
});

// Serve static frontend files in production if client/dist exists
const clientDistPath = path.join(__dirname, "../client/dist");
app.use(express.static(clientDistPath));

app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(clientDistPath, "index.html"), (err) => {
    if (err) next();
  });
});

if (process.env.NODE_ENV !== "test" && require.main === module) {
  app.listen(PORT, () => {
    console.log(`✈️  Trip Planner server running on http://localhost:${PORT}`);
    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === "your_groq_api_key_here") {
      console.warn("⚠️  WARNING: GROQ_API_KEY is not set. Copy server/.env.example to server/.env and add your key.");
      console.warn("   Get a free key at: https://console.groq.com/keys");
    } else {
      console.log("✅ Groq API key loaded. Using model: llama-3.3-70b-versatile");
    }
  });
}

module.exports = app;

