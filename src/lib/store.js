// Storage layer for Watchpost. Two collections: individual reports, and
// derived "area alerts" (the output of pattern detection). Uses
// localStorage for the hackathon build — same swap-to-Firestore pattern
// as the CivicSpot project if you want real persistence later.

const REPORTS_KEY = "watchpost_reports_v1";
const ALERTS_KEY = "watchpost_alerts_v1";
const listeners = { reports: new Set(), alerts: new Set() };

function readAll(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeAll(key, items, listenerSet) {
  localStorage.setItem(key, JSON.stringify(items));
  listenerSet.forEach((cb) => cb(items));
  window.dispatchEvent(new StorageEvent("storage", { key }));
}

export function subscribeToReports(callback) {
  callback(readAll(REPORTS_KEY));
  listeners.reports.add(callback);
  const onStorage = (e) => {
    if (e.key === REPORTS_KEY || e.key === null) callback(readAll(REPORTS_KEY));
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.reports.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function subscribeToAlerts(callback) {
  callback(readAll(ALERTS_KEY));
  listeners.alerts.add(callback);
  const onStorage = (e) => {
    if (e.key === ALERTS_KEY || e.key === null) callback(readAll(ALERTS_KEY));
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.alerts.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function getAllReports() {
  return readAll(REPORTS_KEY);
}

export async function saveReport(report) {
  const all = readAll(REPORTS_KEY);
  all.push(report);
  writeAll(REPORTS_KEY, all, listeners.reports);
  return report;
}

export async function upvoteReport(id) {
  const all = readAll(REPORTS_KEY);
  writeAll(
    REPORTS_KEY,
    all.map((r) => (r.id === id ? { ...r, confirms: (r.confirms || 0) + 1 } : r)),
    listeners.reports
  );
}

const ALERT_DEDUPE_RADIUS_KM = 1.5;

export async function saveAlert(alert) {
  const all = readAll(ALERTS_KEY);
  // Avoid duplicate active alerts for the same category WITHIN the same
  // area — a same-category alert across town is a separate incident and
  // must not replace this one.
  const filtered = all.filter((a) => {
    const sameCategory = a.category === alert.category && a.active;
    if (!sameCategory) return true;
    const near = distanceKm(a.lat, a.lng, alert.lat, alert.lng) <= ALERT_DEDUPE_RADIUS_KM;
    return !near; // drop only if same category AND nearby
  });
  filtered.push(alert);
  writeAll(ALERTS_KEY, filtered, listeners.alerts);
  return alert;
}

export async function resolveAlert(id) {
  const all = readAll(ALERTS_KEY);
  writeAll(
    ALERTS_KEY,
    all.map((a) => (a.id === id ? { ...a, active: false } : a)),
    listeners.alerts
  );
}

// Distance helper (rough km, haversine) used to find "nearby" reports
// before asking Gemini whether they form a pattern.
export function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
