# Watchpost — Neighborhood Awareness Co-pilot

Built for **Vibe2Ship** (CodingNinjas × Google for Developers Hackathon).

Most issue-reporting apps treat every report as an isolated complaint.
Watchpost's core idea is different: when someone reports "no water since
this morning," Gemini doesn't just file that one report — it **checks it
against other recent nearby reports** and decides whether they together
describe a real, ongoing area-wide incident. If they do, Watchpost
auto-escalates it into a public "Confirmed Area Alert" with Gemini-written
alert text, visible to everyone nearby — turning scattered individual
complaints into a single trustworthy signal.

## Problem statement

Community Hero — Hyperlocal Problem Solver.

## Why this approach

A single complaint could be one person's faulty wiring; ten complaints in
the same street within a few hours is a real outage. The hard part isn't
classifying one report — it's reasoning across many of them to tell the
difference. That cross-report reasoning is Watchpost's core agentic loop:
Gemini receives a new report plus its nearby same-category neighbors and
makes a judgment call about whether a real pattern exists, how confident
it is, and — if so — writes the public alert itself.

## Key features

- 📝 Quick text + optional photo reporting, geo-tagged automatically
- 🤖 Per-report Gemini classification (category, severity, neutral
  summary)
- 🔎 **Cross-report pattern detection** — Gemini checks each new report
  against other recent nearby same-category reports and decides whether
  they form a genuine area-wide incident
- 📢 Auto-generated public Area Alerts with a confidence level (Possible
  / Likely / Confirmed) and Gemini-written alert text, shown in a
  prominent ticker at the top of the app
- ✅ Community confirmation — others can confirm a report matches what
  they're seeing too
- 🏷️ Category filtering
- 🟢 "All clear" state when there are no active confirmed incidents

## Tech stack

- React 18, Vite
- Google Gemini API (`gemini-2.5-flash`), two structured calls:
  classification and pattern detection, both via
  `responseMimeType: "application/json"`
- Haversine distance calculation (plain JS, no mapping library needed)
  to find "nearby" reports before asking Gemini to reason about them
- localStorage data layer for the hackathon build

## Google technologies utilized

- Google AI Studio (deployment platform, per hackathon requirement)
- Gemini API — used twice in the pipeline: once to classify an individual
  report, and again as a **pattern-detection agent** that reasons over
  multiple reports at once to decide whether to escalate to a public
  alert and to draft that alert's text. This second call is the core
  "agentic depth" of the submission — it's doing genuine cross-report
  reasoning, not single-item classification.

## Running locally

```bash
npm install
cp .env.example .env   # then add your Gemini API key
npm run dev
```

## Deploying via Google AI Studio

1. Recreate this app in AI Studio's Build mode using a detailed prompt
   describing the features above (or import this repo if your AI Studio
   account supports it).
2. AI Studio injects `process.env.GEMINI_API_KEY` automatically.
3. Publish/deploy. Use the deployed URL as the "Deployed Application
   Link" in the hackathon submission.

## Project structure

```
src/
  components/
    AlertTicker.jsx     The signature element — confirmed area alerts
    ReportForm.jsx       Report submission (text + optional photo)
    ReportCard.jsx        Individual report display
    EmptyState.jsx
  lib/
    gemini.js            classifyReport() + detectPattern()
    store.js              Data layer (localStorage) + distance helper
  App.jsx                Top-level layout, state, and the pattern-
                          detection trigger flow
  styles.css             Design system
```
