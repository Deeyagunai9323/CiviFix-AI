import { useEffect, useState, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getAdminComplaints, getAdminComplaintDetails, getAdminComplaintHistory, getAdminWorkers, getAdminAssignments, assignAdminWorker, startAdminAssignment, cancelAdminAssignment, updateAdminAssignmentProgress } from '../../services/adminService.js';
import { getAdminEvidence, uploadAdminEvidence, attachAdminEvidence, requestAdminReview } from '../../services/adminService.js';
import EvidencePicker from '../../components/common/EvidencePicker';
import StatusBadge from '../../components/common/StatusBadge';
import StatusTimeline from '../../components/citizen/StatusTimeline';

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const STATUSES = ['Submitted','Assigned','In progress','Awaiting approval','Returned','Resolved','Closed','Rejected'];
const PRIORITIES = ['Critical','High','Medium','Low'];

function SecurePhoto({ photoId, className }) {
  const { user } = useAuth();
  const [photo, setPhoto] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let url;
    const controller = new AbortController();
    setPhoto(''); setError('');
    if (!photoId) return;
    async function load() {
      try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('Please sign in again.');
        const response = await fetch(`${BASE}/media/${encodeURIComponent(photoId)}`, {
          headers: { Authorization: `Bearer ${token}` }, signal: controller.signal
        });
        if (!response.ok) throw new Error('Photograph unavailable.');
        const blob = await response.blob();
        if (!blob.type.startsWith('image/')) throw new Error('Invalid photograph.');
        if (!active) return;
        url = URL.createObjectURL(blob); setPhoto(url);
      } catch (e) { if (active && e.name !== 'AbortError') setError(e.message); }
    }
    load();
    return () => { active = false; controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [photoId, user?.id]);
  return photo ? <img className={className} src={photo} alt="Reported civic issue" loading="lazy" /> : error ? <p className="cf-muted">{error}</p> : null;
}

export default function AdminComplaints() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    let request = 0;
    async function load() {
      const current = ++request;
      setLoading(true); setError('');
      try {
        const data = await getAdminComplaints();
        if (!Array.isArray(data)) throw new Error('Invalid complaint list response.');
        if (active && current === request) setReports(data);
      } catch (e) {
        if (active && current === request) { setReports([]); setError(e.message); }
      } finally { if (active && current === request) setLoading(false); }
    }
    load(); window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [user?.id, reload]);
  const list = reports.filter(c => (!status || c.status === status) && (!priority || c.priority === priority) && [c.category,c.address,c.description,c.id].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <div className="cf-page-heading"><span className="cf-eyebrow">COMPLAINT WORKSPACE</span><h1>Manage complaints</h1><p>Review reported issues and their current progress.</p></div>
    <div className="cf-panel c2-filter cf-form">
      <label>Search<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Category, location or complaint ID" /></label>
      <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Priority<select value={priority} onChange={e => setPriority(e.target.value)}><option value="">All priorities</option>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select></label>
    </div>
    {loading ? <p role="status" className="cf-muted">Loading complaints...</p> : error ? <div className="cf-panel c2-empty"><p role="alert" className="cf-error">{error}</p><button className="cf-button" onClick={() => setReload(n => n+1)}>Retry</button></div> : <>
      <p className="cf-muted">{list.length} complaint(s){reports.length === 200 ? ' — first 200 accessible records returned by server' : ''}</p>
      {list.length ? <div className="c2-ticket-grid">{list.map(c => <article className="cf-panel c2-ticket" key={c.id}>
        <SecurePhoto photoId={c.photoId} />
        <div><div className="c2-actions"><StatusBadge value={c.status}/><StatusBadge value={c.priority}/></div><h3>{c.category}</h3><p><MapPin size={15}/> {c.address}</p><small className="c2-id">{c.id}</small><p>{c.department}</p><Link className="c2-link" to={`/admin/complaints/${encodeURIComponent(c.id)}`}>View details <ArrowRight size={17}/></Link></div>
      </article>)}</div> : <div className="cf-panel c2-empty"><h2>No matching complaints</h2><p>Authorized reports matching your filters will appear here.</p></div>}
    </>}
  </>;
}

export function AdminComplaintDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setHistoryError(''); setComplaint(null); setHistory([]);
    async function load() {
      try {
        const data = await getAdminComplaintDetails(id);
        if (!data?.id) throw new Error('Complaint not found.');
        if (active) setComplaint(data);
        try {
          const events = await getAdminComplaintHistory(id);
          if (!Array.isArray(events)) throw new Error('Invalid history response.');
          if (active) setHistory(events);
        } catch (e) { if (active) setHistoryError(e.message); }
      } catch (e) { if (active) setError(e.message); }
      finally { if (active) setLoading(false); }
    }
    load(); return () => { active = false; };
  }, [id,user?.id,reload]);
  if (loading && !complaint) return <div className="cf-panel c2-empty"><h2>Loading complaint details...</h2></div>;
  if (error || !complaint) return <div className="cf-panel c2-empty"><h2>Unable to load complaint</h2><p role="alert" className="cf-error">{error || 'Complaint not found.'}</p><button className="cf-button" onClick={() => setReload(n => n+1)}>Retry</button><Link className="c2-link" to="/admin/complaints">Return to complaints</Link></div>;
  const c = complaint;
  return <>
    <div className="cf-page-heading"><span className="cf-eyebrow">COMPLAINT DETAILS</span><h1>{c.category}</h1><p className="c2-id">{c.id}</p><div className="c2-actions"><StatusBadge value={c.status}/><StatusBadge value={c.priority}/></div></div>
    <div className="c2-grid">
      <section className="cf-panel c2-stack"><h2>Reported issue</h2><SecurePhoto photoId={c.photoId} className="c2-evidence-img"/><p>{c.description}</p>
        <dl className="c2-details"><dt>Location</dt><dd>{c.address}</dd><dt>Department</dt><dd>{c.department}</dd><dt>Severity</dt><dd>{c.severity || 'Not available'}</dd><dt>Priority score</dt><dd>{c.score != null ? `${c.score}/100` : 'Not available'}</dd><dt>Submitted on</dt><dd>{c.createdAt ? new Date(c.createdAt).toLocaleString() : 'Not available'}</dd><dt>GPS coordinates</dt><dd>{c.latitude != null && c.longitude != null ? `${c.latitude}, ${c.longitude}` : 'Not available'}</dd></dl>
      </section>
      <section className="cf-panel c2-stack"><h2>Progress timeline</h2>{historyError ? <><p role="alert" className="cf-error">{historyError}</p><button className="c2-outline" onClick={() => setReload(n => n+1)}>Retry</button></> : history.length ? <StatusTimeline history={history.map(e => ({...e, actor: e.actor || e.actorRole || 'Actor not provided', photo: ''}))}/> : <p className="cf-muted">No progress updates available yet.</p>}</section>
    </div>
    <ComplaintActions key={`${user.id}:${c.id}`} complaint={c} refreshComplaint={() => setReload(n => n+1)} />
    <EvidenceWorkspace key={`${user.id}:${c.id}`} complaint={c} refreshComplaint={() => setReload(n => n+1)} />
  </>;
}


// ==================== ADMIN ASSIGNMENT ACTIONS ====================
function ComplaintActions({ complaint, refreshComplaint }) {
  const [workers, setWorkers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [workerId, setWorkerId] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [instructions, setInstructions] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const busy = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    Promise.all([getAdminWorkers(), getAdminAssignments()])
      .then(([w, a]) => {
        if (!Array.isArray(w) || !Array.isArray(a)) throw new Error('Invalid workforce response.');
        if (active) { setWorkers(w); setAssignments(a); }
      })
      .catch(e => { if (active) setLoadError(e.message || 'Unable to load assignments.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [complaint.id, complaint.status, reload]);

  const eligible = workers.filter(w => Boolean(w.active) && w.availability === 'Available' && Number(w.departmentId) === Number(complaint.departmentId));
  const assignment = assignments.find(a => a.complaint_id === complaint.id && ['Assigned','In progress'].includes(a.status));
  const worker = workers.find(w => w.id === assignment?.worker_id);
  const canAssign = ['Submitted','Returned'].includes(complaint.status) && !assignment;
  const canStart = complaint.status === 'Assigned' && assignment?.status === 'Assigned';
  const canProgress = complaint.status === 'In progress' && assignment?.status === 'In progress';

  async function perform(action) {
    if (busy.current || loading || loadError) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      if (action === 'assign') {
        if (!canAssign || !eligible.some(w => w.id === workerId)) throw new Error('Select an available worker.');
        const deadline = new Date(dueAt);
        if (!dueAt || !Number.isFinite(+deadline) || +deadline <= Date.now()) throw new Error('Select a future repair deadline.');
        await assignAdminWorker(complaint.id, { workerId, dueAt: deadline.toISOString(), instructions: instructions.trim() });
      } else if (action === 'start' && canStart) {
        await startAdminAssignment(assignment.id);
      } else if (action === 'cancel' && canStart) {
        if (!note.trim() || note.trim().length > 500) throw new Error('Enter a cancellation reason of up to 500 characters.');
        await cancelAdminAssignment(assignment.id, note.trim());
      } else if (action === 'progress' && canProgress) {
        if (!note.trim() || note.trim().length > 1000) throw new Error('Enter a progress note of up to 1000 characters.');
        await updateAdminAssignmentProgress(assignment.id, note.trim());
      } else { throw new Error('This action is not available for the current status.'); }
      setNote(''); setWorkerId(''); setDueAt(''); setInstructions('');
      setReload(n => n + 1);
      refreshComplaint();
    } catch (e) { setError(e.message || 'Unable to update assignment.'); }
    finally { busy.current = false; setSaving(false); }
  }

  return <section className="cf-panel c2-stack">
    <h2>Complaint actions</h2>
    <Link className="c2-link" to="/admin/workers">Workers &amp; Assignments</Link>
    {loading ? <p role="status">Loading assignment information...</p> : loadError ? <><p className="cf-error" role="alert">{loadError}</p><button className="c2-outline" onClick={() => setReload(n => n+1)}>Retry</button></> : <>
      {assignment && <dl className="c2-details">
        <dt>Assigned worker</dt><dd>{worker?.fullName || assignment.worker_id}</dd>
        <dt>Assignment status</dt><dd>{assignment.status}</dd>
        <dt>Repair deadline</dt><dd>{assignment.due_at ? new Date(assignment.due_at).toLocaleString() : 'Not specified'}</dd>
        <dt>Instructions</dt><dd>{assignment.instructions || 'Not specified'}</dd>
      </dl>}
      {canAssign && <form className="cf-form" onSubmit={e => { e.preventDefault(); perform('assign'); }}>
        <label>Assign worker<select required value={workerId} disabled={saving} onChange={e => setWorkerId(e.target.value)}><option value="">Choose worker</option>{eligible.map(w => <option key={w.id} value={w.id}>{w.fullName}</option>)}</select></label>
        {!eligible.length && <p className="cf-notice">No available workers in this department. Add or manage workers first.</p>}
        <label>Repair deadline (local time)<input type="datetime-local" required value={dueAt} disabled={saving} onChange={e => setDueAt(e.target.value)} /></label>
        <label>Instructions (optional)<textarea maxLength={2000} rows={3} value={instructions} disabled={saving} onChange={e => setInstructions(e.target.value)} /></label>
        <button className="cf-button" disabled={saving || !eligible.length} type="submit">{saving ? 'Saving...' : 'Assign worker'}</button>
      </form>}
      {canStart && <div className="cf-form">
        <button className="cf-button" disabled={saving} onClick={() => perform('start')}>Start repair work</button>
        <label>Cancellation reason<textarea maxLength={500} rows={3} value={note} disabled={saving} onChange={e => setNote(e.target.value)} /></label>
        <button className="c2-outline" disabled={saving || !note.trim()} onClick={() => perform('cancel')}>Cancel assignment</button>
      </div>}
      {canProgress && <form className="cf-form" onSubmit={e => { e.preventDefault(); perform('progress'); }}>
        <label>Work progress note<textarea required maxLength={1000} rows={4} value={note} disabled={saving} onChange={e => setNote(e.target.value)} /></label>
        <button className="cf-button" type="submit" disabled={saving || !note.trim()}>{saving ? 'Saving...' : 'Save progress'}</button>
        <p className="cf-notice">Use the evidence section below to upload photographs and request Officer approval.</p>
      </form>}
      {!canAssign && !canStart && !canProgress && <p className="cf-muted">No assignment actions available for this status. If an active assignment is expected, refresh and check the Workers page.</p>}
      {error && <p className="cf-error" role="alert">{error}</p>}
      <button className="c2-outline" disabled={saving} onClick={refreshComplaint}>Refresh complaint</button>
    </>}
  </section>;
}


// Evidence is stored separately from progress notes. Review eligibility is enforced by the server.
function EvidenceWorkspace({ complaint, refreshComplaint }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [type, setType] = useState(complaint.status === 'Assigned' ? 'BEFORE' : 'PROGRESS');
  const [photo, setPhoto] = useState('');
  const [note, setNote] = useState('');
  const [completionNote, setCompletionNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [reload, setReload] = useState(0);
  const busy = useRef(false);
  const pendingMedia = useRef(null);
  const allowed = complaint.adminId === user?.id && ['Assigned','In progress'].includes(complaint.status);
  const types = complaint.status === 'Assigned' ? ['BEFORE'] : ['BEFORE','START','PROGRESS','AFTER'];
  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError('');
    getAdminEvidence(complaint.id).then(data => {
      if (!Array.isArray(data)) throw new Error('Invalid evidence response.');
      if (active) setItems(data);
    }).catch(e => { if (active) setLoadError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [complaint.id, reload]);

  async function saveEvidence(e) {
    e.preventDefault();
    if (busy.current || !allowed || !types.includes(type) || !photo) return;
    busy.current = true; setSaving(true); setError(''); setMessage('');
    try {
      // Reuse a successful upload if attachment fails and the same photo/type is retried.
      let mediaId = pendingMedia.current?.photo === photo && pendingMedia.current?.type === type ? pendingMedia.current.mediaId : null;
      if (!mediaId) {
        mediaId = await uploadAdminEvidence(photo,type);
        pendingMedia.current = { photo,type,mediaId };
      }
      await attachAdminEvidence(complaint.id,{type,mediaId,note:note.trim()});
      pendingMedia.current = null;
      setPhoto(''); setNote(''); setMessage('Evidence saved successfully.');
      setReload(n => n+1);
    } catch(e) { setError(e.message || 'Unable to save evidence.'); }
    finally { busy.current = false; setSaving(false); }
  }

  async function submitReview(e) {
    e.preventDefault();
    if (busy.current || !allowed || complaint.status !== 'In progress' || !completionNote.trim() || loading || loadError) return;
    if (!items.some(x => x.type === 'AFTER')) { setError('Save an AFTER photograph first.'); return; }
    if (!window.confirm('Submit this repair for Officer approval? This completes the assignment and releases the worker.')) return;
    busy.current = true; setSaving(true); setError(''); setMessage('');
    try {
      await requestAdminReview(complaint.id,completionNote.trim());
      setCompletionNote(''); refreshComplaint();
    } catch(e) { setError(e.message || 'Unable to request review.'); }
    finally { busy.current = false; setSaving(false); }
  }

  return <section className="cf-panel c2-stack">
    <h2>Work evidence</h2>
    {loading ? <p role="status">Loading evidence...</p> : loadError ? <><p className="cf-error" role="alert">{loadError}</p><button className="c2-outline" onClick={() => setReload(n => n+1)}>Retry</button></> : items.length ? <div className="c2-grid">
      {items.map(item => <article key={item.id} className="cf-panel c2-stack"><h3>{item.type}</h3><SecurePhoto photoId={item.mediaId} className="c2-evidence-img"/><p>{item.note || 'No note provided.'}</p><small>{item.uploadedAt ? new Date(item.uploadedAt).toLocaleString() : ''}</small></article>)}
    </div> : <p className="cf-muted">No evidence uploaded yet.</p>}
    {error && <p className="cf-error" role="alert">{error}</p>}
    {message && <p className="cf-success" role="status">{message}</p>}
    {allowed && <form className="cf-form" onSubmit={saveEvidence}>
      <h3>Add repair evidence</h3>
      <fieldset disabled={saving} style={{border:0,padding:0,minWidth:0}}>
        <label>Evidence type<select value={type} onChange={e => {setType(e.target.value);pendingMedia.current=null;}}>{types.map(t => <option key={t}>{t}</option>)}</select></label>
        <EvidencePicker value={photo} onChange={value => {setPhoto(value);pendingMedia.current=null;}} label="Repair photograph"/>
        <label>Evidence note (optional)<textarea rows={3} maxLength={1000} value={note} onChange={e => setNote(e.target.value)}/></label>
      </fieldset>
      <button className="cf-button" type="submit" disabled={saving || !photo}>{saving ? 'Processing...' : 'Save evidence'}</button>
    </form>}
    {allowed && complaint.status === 'In progress' && <form className="cf-form" onSubmit={submitReview}>
      <h3>Submit completed repair</h3>
      <p className="cf-notice">An AFTER photograph for the current assignment is required. The server verifies this before accepting the review.</p>
      <label>Completion remarks<textarea required rows={4} maxLength={2000} value={completionNote} disabled={saving} onChange={e => setCompletionNote(e.target.value)}/></label>
      <button className="cf-button" type="submit" disabled={saving || loading || !!loadError || !completionNote.trim() || !items.some(x => x.type === 'AFTER')}>Send for Officer approval</button>
    </form>}
    {complaint.status === 'Awaiting approval' && <p className="cf-notice">Repair submitted for Officer approval. Waiting for a review decision.</p>}
  </section>;
}
