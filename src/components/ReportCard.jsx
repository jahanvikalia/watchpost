import React from "react";

const SEVERITY_COLOR = {
  Critical: "var(--alert-red)",
  High: "#FF8A3D",
  Medium: "var(--alert-amber)",
  Low: "var(--alert-cyan)",
};

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function ReportCard({ report, onConfirm }) {
  const color = SEVERITY_COLOR[report.severity] || SEVERITY_COLOR.Medium;

  return (
    <article className="report-card" style={{ borderLeftColor: color }}>
      {report.imageDataUrl && (
        <div className="report-photo">
          <img src={report.imageDataUrl} alt={report.category} />
        </div>
      )}
      <div className="report-body">
        <div className="report-meta">
          <span className="report-category">{report.category}</span>
          <span className="report-time">{timeAgo(report.createdAt)}</span>
        </div>
        <p className="report-summary">{report.summary}</p>
        <div className="report-footer">
          <button className="confirm-btn" onClick={onConfirm}>
            ✓ Confirm ({report.confirms || 0})
          </button>
          <span className="severity-tag" style={{ color }}>
            {report.severity}
          </span>
        </div>
      </div>
    </article>
  );
}
