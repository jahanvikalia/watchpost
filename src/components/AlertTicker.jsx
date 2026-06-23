import React from "react";

const CONFIDENCE_META = {
  High: { color: "var(--alert-red)", label: "CONFIRMED" },
  Medium: { color: "var(--alert-amber)", label: "LIKELY" },
  Low: { color: "var(--alert-cyan)", label: "POSSIBLE" },
};

export default function AlertTicker({ alerts, onResolve }) {
  if (alerts.length === 0) {
    return (
      <div className="ticker ticker-clear">
        <span className="ticker-status-dot" />
        <span className="ticker-clear-text">
          ALL CLEAR — no confirmed area-wide incidents right now
        </span>
      </div>
    );
  }

  return (
    <div className="ticker ticker-active">
      {alerts.map((alert) => {
        const meta = CONFIDENCE_META[alert.confidence] || CONFIDENCE_META.Low;
        return (
          <div key={alert.id} className="ticker-row" style={{ borderColor: meta.color }}>
            <span className="ticker-badge" style={{ background: meta.color }}>
              {meta.label}
            </span>
            <div className="ticker-content">
              <span className="ticker-title">{alert.title}</span>
              <span className="ticker-text">{alert.text}</span>
            </div>
            <span className="ticker-count">{alert.reportCount} reports</span>
            <button className="ticker-resolve" onClick={() => onResolve(alert.id)}>
              Mark resolved
            </button>
          </div>
        );
      })}
    </div>
  );
}
