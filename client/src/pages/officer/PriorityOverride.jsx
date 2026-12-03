import { useState } from "react";
import { ShieldAlert, Save } from "lucide-react";
import { overrideOfficerPriority } from "../../services/officerService.js";

const priorities = ["Low", "Medium", "High", "Critical"];
const activeStatuses = ["Submitted", "Assigned", "In progress", "Awaiting approval", "Returned"];

export default function PriorityOverride({ complaint, onUpdated }) {
  const [priority, setPriority] = useState(complaint.priority);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const allowed = !complaint.masterId && activeStatuses.includes(complaint.status);

  async function submit(e) {
    e.preventDefault();
    if (busy || !allowed) return;
    setError("");
    if (!priorities.includes(priority) || priority === complaint.priority || !reason.trim()) {
      return setError("Choose a different priority and provide a justification.");
    }
    if (!window.confirm(`Change priority from ${complaint.priority} to ${priority}?`)) return;
    setBusy(true);
    try {
      await overrideOfficerPriority(complaint.id, { priority, reason: reason.trim() });
      setReason("");
      onUpdated?.("Complaint priority updated successfully.");
    } catch (err) { setError(err.message || "Unable to update priority."); }
    finally { setBusy(false); }
  }

  return (
    <section className="cf-panel cf-page-enter c2-stack" style={{ minWidth: 0 }}>
      <div className="cf-page-heading">
        <span className="cf-eyebrow">OFFICER SUPERVISION</span>
        <h2><ShieldAlert size={23} /> Priority override</h2>
        <p className="cf-muted">Review and adjust complaint urgency.</p>
      </div>
      <div className="cf-stat-grid">
        <article className="cf-panel cf-stat"><span>Current priority</span><strong>{complaint.priority}</strong></article>
        <article className="cf-panel cf-stat"><span>Calculated score</span><strong>{complaint.score == null ? "Unavailable" : `${complaint.score}/100`}</strong></article>
      </div>
      {complaint.overrideReason && <div><h3>Previous override reason</h3><p>{complaint.overrideReason}</p></div>}
      {!allowed ? <p className="cf-muted">Priority can only be changed for active master complaints.</p> : (
        <form className="cf-form cf-admin-form" onSubmit={submit}>
          <label className="cf-admin-wide">New priority
            <select required value={priority} disabled={busy} onChange={e => setPriority(e.target.value)}>
              {priorities.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label className="cf-admin-wide">Justification
            <textarea required rows={4} maxLength={500} value={reason} disabled={busy} onChange={e => setReason(e.target.value)} placeholder="Explain why the complaint priority needs to change." />
            <small>{reason.length}/500</small>
          </label>
          <p className="cf-small cf-admin-wide">The calculated score remains unchanged. The override is recorded in complaint history and audit logs.</p>
          {error && <p className="cf-error cf-admin-wide" role="alert">{error}</p>}
          <button type="submit" className="cf-button cf-admin-wide" disabled={busy || priority === complaint.priority || !reason.trim()}><Save size={18} /> {busy ? "Updating..." : "Update complaint priority"}</button>
        </form>
      )}
    </section>
  );
}