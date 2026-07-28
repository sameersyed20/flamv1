# Wandr — AI Trip Planner

> A React app for the Flam Frontend Internship Assignment.  
> Describe your trip in natural language → get a structured, interactive day-by-day itinerary.

---

## Live Demo

> _Add a Vercel / Netlify link here after deployment_

---

## What It Does

Wandr takes a free-form text description of a trip and uses Google Gemini to generate a structured JSON itinerary. The app parses and renders it as an interactive UI where you can:

- **Expand / collapse** each stop to read descriptions and travel tips
- **Remove** individual stops or entire days
- **Reorder** stops within a day or reorder days in the itinerary (up/down controls)
- **Modify** the itinerary with a follow-up prompt (refinement loop)
- **Restore** your last session from localStorage

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Vanilla CSS (custom design system) |
| Backend | Node.js + Express (API proxy) |
| AI | Google Gemini 2.0 Flash |
| Fonts | Google Fonts (Inter + Playfair Display) |

---

## Setup & Running Locally

### Prerequisites

- Node.js ≥ 18
- A free [Google Gemini API key](https://aistudio.google.com/app/apikey)

## 🚀 Quick Start & Local Run

### Single Command Run (Production Build)

```bash
# 1. Install dependencies
npm install

# 2. Add your Groq API key to server/.env or root .env
# GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxx

# 3. Build & start unified app
npm run build
npm start
```
Open **[http://localhost:3001](http://localhost:3001)** in your browser.

---

## 🌐 One-Click Cloud Deployment (Vercel / Render)

### Deploying to Vercel
1. Push this repo to GitHub.
2. Import the repo in **[Vercel](https://vercel.com/new)**.
3. Add the Environment Variable in Vercel settings:
   - `GROQ_API_KEY` = your Groq API key
4. Click **Deploy**. Vercel will automatically build the frontend and deploy `/api` serverless endpoints using `vercel.json`.

### Deploying to Render / Railway / Heroku
1. Connect repository.
2. Set Build Command: `npm run build`
3. Set Start Command: `npm start`
4. Set Environment Variable: `GROQ_API_KEY` = your Groq API key

---

## Project Structure

```
flam/
├── server/
│   ├── index.js          # Express server + Gemini proxy
│   ├── .env.example      # Environment variable template
│   └── package.json
├── client/
│   ├── src/
│   │   ├── App.jsx                      # Root component, state routing
│   │   ├── main.jsx
│   │   ├── index.css                    # Full design system
│   │   ├── components/
│   │   │   ├── TripInput.jsx            # Free-form text input
│   │   │   ├── Itinerary.jsx            # Itinerary layout + operations
│   │   │   ├── DayCard.jsx              # Single day with stops
│   │   │   ├── StopItem.jsx             # Individual stop (expand/remove/reorder)
│   │   │   ├── LoadingState.jsx         # Animated loading UI
│   │   │   └── ErrorState.jsx           # Error display + retry
│   │   ├── hooks/
│   │   │   └── useTrip.js               # API calls, race conditions, storage
│   │   └── utils/
│   │       └── parseItinerary.js        # JSON extraction + schema validation
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## How Bad Output Is Handled

This is the most important part of the assignment. Here's exactly what the app does for each failure mode:

| Failure Mode | Where Handled | Strategy |
|---|---|---|
| **Malformed JSON** | `server/index.js` → `extractJSON()` | 3-layer extraction: direct parse → strip markdown fences → find `{...}` bounds |
| **Wrong JSON shape** | `server/index.js` → `validateItinerary()` | Field-by-field validation, fills missing fields with safe defaults |
| **Empty response** | `server/index.js` | Explicit empty-string check before parse, returns 502 with message |
| **Race condition** | `client/src/hooks/useTrip.js` | `requestIdRef` counter — each request owns an ID; stale responses are silently discarded |
| **Request timeout** | `client/src/hooks/useTrip.js` | `AbortController` + 30s `setTimeout` → cancels the fetch, shows timeout error |
| **Network error** | `client/src/hooks/useTrip.js` | `AbortError` / generic catch → shows error state with contextual message |
| **Invalid API key** | `server/index.js` | Detects `API_KEY_INVALID` in Gemini error → returns 401 with setup instructions |
| **Rate limit** | `server/index.js` | Detects 429 → returns helpful message to wait and retry |
| **All stops removed** | `client/src/components/Itinerary.jsx` | Shows empty-day state, prompts to delete day or start over |
| **All days removed** | `client/src/components/Itinerary.jsx` | Shows empty-itinerary state with "New Trip" CTA |

On the client, the `ErrorState` component shows:
- A contextual icon and title (API key 🔑, timeout ⏱️, network 📡, other ⚠️)
- A retry button (re-runs the last prompt)
- A "New Trip" button to start over
- Setup instructions if the API key is missing

---

## AI Usage Note

I used **Antigravity (Google DeepMind)** as a coding assistant during development. Specifically:

- Architecture planning and component breakdown
- Boilerplate generation for React components and Express endpoints
- CSS design system structure

All logic decisions — especially the failure handling strategy (request IDs for race conditions, AbortController, the 3-layer JSON extraction, field-level schema validation) — were designed by me and I can explain every line in an interview.

---

## Known Limitations

1. **Streaming not implemented** — the response arrives all at once. Streaming would improve perceived performance for longer itineraries.
2. **No authentication** — as per requirements, no user accounts or auth.
3. **Smaller local models** — if run with Ollama instead of Gemini, structured output consistency decreases and failure handling becomes more important.
4. **No drag-and-drop** — reordering uses up/down buttons. Drag-and-drop would be a cleaner UX enhancement.
5. **Single refinement input** — the refinement prompt replaces the entire itinerary; partial edits (e.g., editing just one stop's text) are not supported.

---

## Time Spent

| Task | Time |
|---|---|
| Planning & architecture | ~1h |
| Backend (Express + Gemini + validation) | ~1.5h |
| CSS design system | ~1.5h |
| React components (TripInput, DayCard, StopItem) | ~1.5h |
| useTrip hook (race conditions, abort, storage) | ~1h |
| Error handling + edge cases | ~0.5h |
| README + polish | ~0.5h |
| **Total** | **~7.5h** |

---

## Stretch Goals Completed

- ✅ **Dark mode** — default dark theme with premium design
- ✅ **Animations** — CSS transitions on expand/collapse, card reveals, floating orbs
- ✅ **Refinement loop** — follow-up prompts edit the existing itinerary in-place
- ✅ **Save & restore sessions** — localStorage persistence with one-click restore
- ✅ **Mobile responsive** — tested on 320px–1440px viewports
- ✅ **Keyboard navigation** — all interactive elements are keyboard accessible
