import React from "react";

export default function EmptyState({ onReport }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">◉</div>
      <h3>No reports yet</h3>
      <p>
        Notice something off in your area — an outage, a hazard, anything?
        Report it. If others nearby report the same thing, Watchpost
        confirms it as an area-wide alert automatically.
      </p>
      <button className="btn-primary" onClick={onReport}>
        + Report the first thing
      </button>
    </div>
  );
}
