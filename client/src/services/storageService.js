// Local prototype only. Do not store real passwords, tokens or private records.
export const KEYS = Object.freeze({
  users: "civifix_users", session: "civifix_session",
  complaints: "civifix_complaints", workers: "civifix_workers",
  assignments: "civifix_assignments", notifications: "civifix_notifications",
  feedback: "civifix_feedback", settings: "civifix_settings",
  drafts: "civifix_drafts", activity: "civifix_activity_logs",
});

export function readStorage(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}
export function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { throw new Error("Browser storage is unavailable or full. Please enable storage or free some space."); }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("civifix:storage", { detail: { key } }));
  return value;
}
export function removeStorage(key) {
  localStorage.removeItem(key);
}
export function readList(key) {
  const data = readStorage(key, []);
  return Array.isArray(data) ? data : [];
}
export function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
