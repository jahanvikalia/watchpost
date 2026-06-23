// Two Gemini-powered functions:
//
// 1. classifyReport — reads a single report (text + optional photo) and
//    extracts a structured issue type, affected area radius hint, and a
//    one-sentence summary. Lighter-weight than CivicSpot's per-photo
//    triage since reports here are often text/voice based ("no water
//    since morning") without always having a photo.
//
// 2. detectPattern — the actual agentic core of this app. Given a NEW
//    report plus a list of OTHER RECENT nearby reports, Gemini decides
//    whether they describe the same underlying incident (a real area-wide
//    pattern worth escalating) and, if so, drafts the public alert text
//    itself. This is cross-report reasoning, not per-report
//    classification — the thing CivicSpot's architecture doesn't do.

const MODEL = "gemini-2.5-flash";

const CATEGORIES = [
  "Water Outage",
  "Power Outage",
  "Safety Hazard",
  "Flooding",
  "Stray Animal Concern",
  "Road Blockage",
  "Gas Leak Smell",
  "Other",
];

function getApiKey() {
  return (
    (typeof process !== "undefined" &&
      process.env &&
      (process.env.GEMINI_API_KEY || process.env.API_KEY)) ||
    ""
  );
}

async function callGemini({ systemPrompt, userParts }) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error(
      "Missing Gemini API key. In Google AI Studio this is injected automatically; locally, set GEMINI_API_KEY."
    );
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;

  const body = {
    contents: [{ role: "user", parts: userParts }],
    systemInstruction: { role: "system", parts: [{ text: systemPrompt }] },
    generationConfig: {
      temperature: 0.25,
      responseMimeType: "application/json",
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error("Gemini returned an empty response.");

  try {
    return JSON.parse(rawText.replace(/```json|```/g, "").trim());
  } catch {
    throw new Error("Could not parse Gemini's response as JSON.");
  }
}

const CLASSIFY_PROMPT = `You are a neighborhood incident triage assistant. You will receive a
citizen's text description of a local problem, and optionally a photo.
Respond with ONLY a JSON object, no markdown fences, no commentary:

{
  "category": one of [${CATEGORIES.map((c) => `"${c}"`).join(", ")}],
  "summary": a single factual sentence (max 20 words) restating what was
    reported, in neutral third-person language,
  "severity": one of ["Low", "Medium", "High", "Critical"]
}`;

export async function classifyReport({ text, imageBase64, mimeType }) {
  const parts = [{ text: `Citizen report: "${text}"` }];
  if (imageBase64) {
    parts.push({
      inlineData: { mimeType: mimeType || "image/jpeg", data: imageBase64 },
    });
  }

  const parsed = await callGemini({ systemPrompt: CLASSIFY_PROMPT, userParts: parts });

  return {
    category: CATEGORIES.includes(parsed.category) ? parsed.category : "Other",
    summary: parsed.summary || text,
    severity: ["Low", "Medium", "High", "Critical"].includes(parsed.severity)
      ? parsed.severity
      : "Medium",
  };
}

const PATTERN_PROMPT = `You are an area-pattern detection assistant for a neighborhood watch app.
You will receive ONE new incident report, plus a list of OTHER recent
reports from nearby in the same category (already filtered to roughly
the same area and category by the app). Your job: decide whether these
reports together describe a single real, ongoing area-wide incident
(e.g. a genuine power outage affecting a street, not just one person's
faulty wiring) worth escalating into a public area alert.

Be conservative: 1-2 unrelated reports is NOT a pattern. Only escalate if
the reports are genuinely consistent with one shared underlying cause
(same category, overlapping timeframe, same rough area).

Respond with ONLY a JSON object, no markdown fences:

{
  "isPattern": boolean,
  "confidence": one of ["Low", "Medium", "High"],
  "reportCount": integer, total reports you're treating as part of this pattern (including the new one),
  "alertTitle": a short public alert headline (max 10 words), only if isPattern is true,
  "alertText": a 1-2 sentence public-facing alert written for nearby residents, calm and factual, only if isPattern is true,
  "reasoning": a one-sentence internal note on why you did or didn't escalate
}`;

export async function detectPattern({ newReport, nearbyReports }) {
  const payload = {
    newReport: {
      category: newReport.category,
      summary: newReport.summary,
      reportedAt: new Date(newReport.createdAt).toISOString(),
    },
    nearbyReports: nearbyReports.map((r) => ({
      category: r.category,
      summary: r.summary,
      reportedAt: new Date(r.createdAt).toISOString(),
    })),
  };

  const parsed = await callGemini({
    systemPrompt: PATTERN_PROMPT,
    userParts: [{ text: JSON.stringify(payload, null, 2) }],
  });

  return {
    isPattern: Boolean(parsed.isPattern),
    confidence: ["Low", "Medium", "High"].includes(parsed.confidence)
      ? parsed.confidence
      : "Low",
    reportCount: Number(parsed.reportCount) || nearbyReports.length + 1,
    alertTitle: parsed.alertTitle || "",
    alertText: parsed.alertText || "",
    reasoning: parsed.reasoning || "",
  };
}

export { CATEGORIES };
