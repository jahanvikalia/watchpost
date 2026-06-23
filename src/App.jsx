import React, { useState, useEffect, useCallback } from "react";
import { classifyReport, detectPattern } from "./lib/gemini";
import {
  subscribeToReports,
  subscribeToAlerts,
  saveReport,
  upvoteReport,
  saveAlert,
  resolveAlert,
  getAllReports,
  distanceKm,
} from "./lib/store";
import AlertTicker from "./components/AlertTicker";
import ReportForm from "./components/ReportForm";
import ReportCard from "./components/ReportCard";
import EmptyState from "./components/EmptyState";

const NEARBY_RADIUS_KM = 1.2;
const PATTERN_WINDOW_HOURS = 12;

export default function App() {
  const [reports, setReports] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    const unsub1 = subscribeToReports(setReports);
    const unsub2 = subscribeToAlerts(setAlerts);
    return () => {
      unsub1 && unsub1();
      unsub2 && unsub2();
    };
  }, []);

  const handleSubmitReport = useCallback(
    async ({ text, imageBase64, mimeType, imageDataUrl, lat, lng }) => {
      setSubmitting(true);
      setError(null);
      try {
        // Step 1: classify this individual report.
        const classified = await classifyReport({ text, imageBase64, mimeType });

        const newReport = {
          id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          text,
          imageDataUrl: imageDataUrl || null,
          lat,
          lng,
          category: classified.category,
          summary: classified.summary,
          severity: classified.severity,
          confirms: 0,
          createdAt: Date.now(),
        };
        await saveReport(newReport);

        // Step 2: find other recent, nearby, same-category reports, and
        // ask Gemini whether together they form a real area pattern.
        const all = getAllReports();
        const cutoff = Date.now() - PATTERN_WINDOW_HOURS * 60 * 60 * 1000;
        const nearby = all.filter(
          (r) =>
            r.id !== newReport.id &&
            r.category === newReport.category &&
            r.createdAt >= cutoff &&
            distanceKm(r.lat, r.lng, newReport.lat, newReport.lng) <= NEARBY_RADIUS_KM
        );

        if (nearby.length >= 1) {
          try {
            const pattern = await detectPattern({ newReport, nearbyReports: nearby });
            if (pattern.isPattern) {
              await saveAlert({
                id: `alert_${Date.now()}`,
                category: newReport.category,
                title: pattern.alertTitle,
                text: pattern.alertText,
                confidence: pattern.confidence,
                reportCount: pattern.reportCount,
                lat: newReport.lat,
                lng: newReport.lng,
                active: true,
                createdAt: Date.now(),
              });
            }
          } catch (patternErr) {
            // Pattern detection failing shouldn't block the report itself
            // from being saved — just log it.
            console.error("Pattern detection failed:", patternErr);
          }
        }

        setShowForm(false);
      } catch (err) {
        console.error(err);
        setError(err?.message || "Could not analyze that report. Try again.");
      } finally {
        setSubmitting(false);
      }
    },
    []
  );

  const activeAlerts = alerts.filter((a) => a.active);
  const filteredReports =
    filter === "All" ? reports : reports.filter((r) => r.category === filter);
  const categories = [...new Set(reports.map((r) => r.category))];

  return (
    <div className="app-shell">
      <AlertTicker alerts={activeAlerts} onResolve={resolveAlert} />

      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">◉</span>
          <div className="brand-text">
            <h1>Watchpost</h1>
            <p>Neighborhood awareness, confirmed by your neighbours</p>
          </div>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          + Report something
        </button>
      </header>

      <div className="filter-row">
        <button
          className={`chip ${filter === "All" ? "chip-active" : ""}`}
          onClick={() => setFilter("All")}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c}
            className={`chip ${filter === c ? "chip-active" : ""}`}
            onClick={() => setFilter(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <main className="main-area">
        {filteredReports.length === 0 ? (
          <EmptyState onReport={() => setShowForm(true)} />
        ) : (
          <div className="report-grid">
            {filteredReports
              .slice()
              .sort((a, b) => b.createdAt - a.createdAt)
              .map((r) => (
                <ReportCard
                  key={r.id}
                  report={r}
                  onConfirm={() => upvoteReport(r.id)}
                />
              ))}
          </div>
        )}
      </main>

      {showForm && (
        <ReportForm
          onClose={() => setShowForm(false)}
          onSubmit={handleSubmitReport}
          submitting={submitting}
          error={error}
        />
      )}

      <footer className="app-footer">
        Built for Vibe2Ship · CodingNinjas × Google for Developers
      </footer>
    </div>
  );
}
