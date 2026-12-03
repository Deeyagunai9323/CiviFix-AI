import { Fragment, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ClipboardList, MapPin, ArrowRight, ArrowLeft, RefreshCw, CheckCircle2 } from "lucide-react";
import StatusBadge from "../../components/common/StatusBadge";
import ComplaintRouting from "./ComplaintRouting";
import PriorityOverride from "./PriorityOverride";
import { getOfficerComplaints, getOfficerComplaint, getOfficerComplaintHistory, getOfficerComplaintEvidence } from "../../services/officerService.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const statuses = ["Submitted", "Assigned", "In progress", "Awaiting approval", "Returned", "Resolved", "Closed", "Rejected"];
const priorities = ["Critical", "High", "Medium", "Low"];
const formatDate = value => value ? new Date(value).toLocaleString("en-IN") : "Not available";

function ComplaintPhoto({ photoId, alt = "Reported civic issue" }) {
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setPhoto(""); setError("");
    if (!photoId) return;
    let active = true;
    let objectUrl;
    const controller = new AbortController();
    async function load() {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Please sign in again.");
        const res = await fetch(`${API_BASE_URL}/media/${encodeURIComponent(photoId)}`, {
          headers: { Authorization: `Bearer ${token}` }, signal: controller.signal
        });
        if (!res.ok) throw new Error("Photograph unavailable.");
        const blob = await res.blob();
        if (!blob.type.startsWith("image/")) throw new Error("Invalid image response.");
        if (active) { objectUrl = URL.createObjectURL(blob); setPhoto(objectUrl); }
      } catch (err) { if (active && err.name !== "AbortError") setError(err.message); }
    }
    load();
    return () => { active = false; controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [photoId]);
  if (!photoId) return <p className="cf-muted">No photograph available.</p>;
  if (error) return <p className="cf-error" role="alert">{error}</p>;
  if (!photo) return <p role="status">Loading photograph...</p>;
  return <img className="c2-evidence-img" src={photo} alt={alt} style={{ maxWidth: "100%" }} />;
}

export default function OfficerComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    getOfficerComplaints().then(data => {
      if (!Array.isArray(data)) throw new Error("Invalid complaint list response.");
      if (active) setComplaints(data);
    }).catch(err => { if (active) setError(err.message || "Unable to load complaints."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const filtered = complaints.filter(c => {
    const text = [c.id, c.category, c.description, c.address, c.department, c.ward].filter(Boolean).join(" ").toLowerCase();
    return text.includes(search.trim().toLowerCase()) && (!status || c.status === status) && (!priority || c.priority === priority);
  });

  return (
    <>
      <div className="cf-page-heading">
        <span className="cf-eyebrow">OFFICER / COMPLAINT WORKSPACE</span>
        <h1>Complaint monitoring</h1><p>Monitor citizen complaints and resolution progress.</p>
        <button className="cf-button" disabled={loading} onClick={() => setReload(n => n + 1)}><RefreshCw size={17} /> Refresh complaints</button>
      </div>
      <section className="cf-panel c2-filter cf-form">
        <label>Search complaints<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Issue, location or complaint ID" /></label>
        <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Priority<select value={priority} onChange={e => setPriority(e.target.value)}><option value="">All priorities</option>{priorities.map(p => <option key={p}>{p}</option>)}</select></label>
      </section>
      {loading ? <section className="cf-panel c2-empty" role="status">Loading complaints...</section> : error ? (
        <section className="cf-panel c2-empty"><p className="cf-error" role="alert">{error}</p><button className="cf-button" onClick={() => setReload(n => n + 1)}>Try again</button></section>
      ) : (
        <>
          <p className="cf-muted">Showing {filtered.length} of {complaints.length} loaded complaints (up to 200).</p>
          {!filtered.length ? <section className="cf-panel c2-empty"><ClipboardList size={36} /><h2>No matching complaints</h2><p>Try changing the search or filters.</p></section> : (
            <div className="c2-ticket-grid">
              {filtered.map(c => (
                <article key={c.id} className="cf-panel c2-ticket cf-page-enter" style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <div>
                    <div className="c2-actions"><StatusBadge value={c.status} /><StatusBadge value={c.priority} /></div>
                    <h3>{c.category}</h3><p><MapPin size={16} /> {c.address}</p><p>Department: {c.department}</p><p>Ward: {c.ward || "Not assigned"}</p>
                    <p className="c2-id">{c.id}</p><small>{formatDate(c.createdAt)}</small>
                    <Link className="c2-link" to={`/officer/complaints/${encodeURIComponent(c.id)}`}>View complaint <ArrowRight size={17} /></Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

export function OfficerComplaintDetails() {
  const { id } = useParams();
  return <ComplaintDetailsContent key={id} id={id} />;
}

function ComplaintDetailsContent({ id }) {
  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [evidenceError, setEvidenceError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true); setError(""); setHistoryError(""); setEvidenceError("");
    setComplaint(null); setHistory([]); setEvidence([]);
    async function load() {
      try {
        const c = await getOfficerComplaint(id);
        if (!c?.id) throw new Error("Complaint not found.");
        const [h, e] = await Promise.allSettled([getOfficerComplaintHistory(id), getOfficerComplaintEvidence(id)]);
        if (!active) return;
        setComplaint(c);
        if (h.status === "fulfilled" && Array.isArray(h.value)) setHistory(h.value);
        else setHistoryError(h.reason?.message || "Unable to load complaint history.");
        if (e.status === "fulfilled" && Array.isArray(e.value)) setEvidence(e.value);
        else setEvidenceError(e.reason?.message || "Unable to load repair evidence.");
      } catch (err) { if (active) setError(err.message || "Unable to load complaint."); }
      finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, [id, reload]);

  function refreshAfterUpdate(text) { setMessage(text); setReload(n => n + 1); }
  if (loading) return <section className="cf-panel c2-empty" role="status">Loading complaint details...</section>;
  if (error || !complaint) return <section className="cf-panel c2-empty"><p className="cf-error" role="alert">{error || "Complaint not found."}</p><button className="cf-button" onClick={() => setReload(n => n + 1)}>Try again</button><Link to="/officer/complaints">Return to complaints</Link></section>;
  const c = complaint;
  const details = [["Location", c.address], ["Department", c.department], ["Municipal ward", c.ward || "Not routed"], ["Severity", c.severity], ["Priority score", c.score == null ? null : `${c.score}/100`], ["Administrator ID", c.adminId || "Not routed"], ["Submitted on", formatDate(c.createdAt)]];
  return (
    <>
      <div className="cf-page-heading">
        <span className="cf-eyebrow">OFFICER / COMPLAINT DETAILS</span><h1>{c.category}</h1><p className="c2-id" style={{ overflowWrap: "anywhere" }}>{c.id}</p>
        <div className="c2-actions"><StatusBadge value={c.status} /><StatusBadge value={c.priority} /></div>
        <Link className="c2-link" to="/officer/complaints"><ArrowLeft size={17} /> Back to complaints</Link>
        <button className="cf-button" onClick={() => { setMessage(""); setReload(n => n + 1); }}><RefreshCw size={17} /> Refresh details</button>
      </div>
      {message && <p className="cf-success" role="status">{message}</p>}
      <div className="c2-grid">
        <section className="cf-panel c2-stack" style={{ minWidth: 0, overflowWrap: "anywhere" }}>
          <h2>Reported issue</h2><ComplaintPhoto photoId={c.photoId} /><h3>Description</h3><p>{c.description}</p>
          <dl className="c2-details">{details.map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd>{value ?? "Not available"}</dd></Fragment>)}</dl>
          {c.masterId && <p className="cf-notice">This is a linked complaint, not a master complaint.</p>}
        </section>
        <section className="cf-panel c2-stack">
          <h2>Complaint progress</h2>
          {historyError ? <p className="cf-error" role="alert">{historyError}</p> : !history.length ? <p className="cf-muted">No status history available.</p> : (
            <ol className="c2-timeline">{[...history].reverse().map(event => <li key={event.id}><CheckCircle2 size={20} /><div><strong>{event.status}</strong><small>{formatDate(event.at)}</small>{event.note && <p>{event.note}</p>}</div></li>)}</ol>
          )}
        </section>
      </div>
      <section className="cf-panel c2-stack">
        <h2>Repair evidence</h2>
        {evidenceError ? <p className="cf-error" role="alert">{evidenceError}</p> : !evidence.length ? <p className="cf-muted">No repair evidence uploaded yet.</p> : (
          <div className="c2-ticket-grid">{evidence.map(item => <article key={item.id} className="cf-panel c2-stack"><h3>{item.type}</h3><ComplaintPhoto photoId={item.mediaId} alt={`${item.type} repair evidence`} /><p>{item.note}</p><small>{formatDate(item.uploadedAt)}</small></article>)}</div>
        )}
      </section>
      <ComplaintRouting key={`routing-${c.id}-${c.version}`} complaint={c} onUpdated={refreshAfterUpdate} />
      <PriorityOverride key={`priority-${c.id}-${c.version}`} complaint={c} onUpdated={refreshAfterUpdate} />
    </>
  );
}