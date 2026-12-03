import { useEffect, useState } from "react";
import { MapPin, Users, Send, RefreshCw } from "lucide-react";
import { getOfficerAdmins, getOfficerWards, getAdminScopes, routeOfficerComplaint } from "../../services/officerService.js";

export default function ComplaintRouting({ complaint, onUpdated }) {
  const [admins, setAdmins] = useState([]);
  const [wards, setWards] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [wardId, setWardId] = useState(String(complaint.wardId ?? ""));
  const [adminId, setAdminId] = useState(complaint.adminId || "");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const canRoute = !complaint.masterId && ["Submitted", "Returned"].includes(complaint.status);

  useEffect(() => {
    if (!canRoute) return;
    let active = true;
    setLoading(true);
    setLoadError("");
    Promise.all([getOfficerAdmins(), getOfficerWards(), getAdminScopes()])
      .then(([a, w, s]) => {
        if (![a, w, s].every(Array.isArray)) throw new Error("Invalid routing response.");
        if (active) { setAdmins(a); setWards(w); setScopes(s); }
      })
      .catch(err => { if (active) setLoadError(err.message || "Unable to load routing options."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [canRoute, reload]);

  const activeWards = wards.filter(w => w.active === true || Number(w.active) === 1);
  const eligibleAdmins = admins.filter(a =>
    (a.active === true || Number(a.active) === 1) && scopes.some(s =>
      (s.active === true || Number(s.active) === 1) && s.adminId === a.id &&
      Number(s.departmentId) === Number(complaint.departmentId) &&
      String(s.wardId) === wardId));
  const validWard = activeWards.some(w => String(w.id) === wardId);

  async function submit(e) {
    e.preventDefault();
    if (busy || loading || loadError || !canRoute) return;
    setError("");
    if (!validWard || !reason.trim()) return setError("Select a valid ward and enter a routing reason.");
    if (adminId && !eligibleAdmins.some(a => a.id === adminId)) return setError("Select an eligible administrator.");
    if (!window.confirm(adminId ? "Save this complaint routing?" : "Assign only the ward, without an administrator?")) return;
    setBusy(true);
    try {
      await routeOfficerComplaint(complaint.id, { wardId: Number(wardId), adminId: adminId || null, reason: reason.trim() });
      setReason("");
      onUpdated?.("Complaint routed successfully.");
    } catch (err) { setError(err.message || "Unable to route complaint."); }
    finally { setBusy(false); }
  }

  return (
    <section className="cf-panel cf-page-enter c2-stack" style={{ minWidth: 0 }}>
      <div className="cf-admin-toolbar">
        <div><span className="cf-eyebrow">MUNICIPAL ROUTING</span><h2>Route complaint</h2></div>
        {canRoute && <button type="button" className="cf-button" disabled={busy || loading} onClick={() => setReload(n => n + 1)}><RefreshCw size={17} /> Refresh options</button>}
      </div>
      <p>Department: <strong>{complaint.department}</strong></p>
      <p>Current ward: {complaint.ward || "Not routed"}</p>
      {!canRoute ? <p className="cf-muted">Only submitted or returned master complaints can be routed.</p> : loading ? <p role="status">Loading routing options...</p> : loadError ? <p className="cf-error" role="alert">{loadError}</p> : (
        <form className="cf-form cf-admin-form" onSubmit={submit}>
          <label><span><MapPin size={17} /> Municipal ward</span>
            <select required value={wardId} disabled={busy} onChange={e => { setWardId(e.target.value); setAdminId(""); }}>
              <option value="">Select ward</option>
              {activeWards.map(w => <option key={w.id} value={w.id}>{w.wardName} — {w.wardCode}</option>)}
            </select>
          </label>
          <label><span><Users size={17} /> Eligible administrator</span>
            <select value={adminId} disabled={busy || !validWard} onChange={e => setAdminId(e.target.value)}>
              <option value="">Leave administrator unassigned</option>
              {eligibleAdmins.map(a => <option key={a.id} value={a.id}>{a.fullName}</option>)}
            </select>
          </label>
          {validWard && !eligibleAdmins.length && <p className="cf-small cf-admin-wide">No active administrator matches this department and ward. Create a matching scope in Manage Admins, or assign the ward only.</p>}
          <label className="cf-admin-wide">Routing reason
            <textarea required rows={4} maxLength={500} value={reason} disabled={busy} onChange={e => setReason(e.target.value)} placeholder="Explain why this ward and administrator were selected." />
            <small>{reason.length}/500</small>
          </label>
          {error && <p className="cf-error cf-admin-wide" role="alert">{error}</p>}
          <p className="cf-small cf-admin-wide">Routing is recorded in complaint history. Worker assignment is performed separately by the administrator.</p>
          <button type="submit" className="cf-button cf-admin-wide" disabled={busy || !validWard || !reason.trim()}><Send size={18} /> {busy ? "Routing..." : "Route complaint"}</button>
        </form>
      )}
    </section>
  );
}