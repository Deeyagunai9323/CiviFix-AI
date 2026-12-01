import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { visibleReports, effectiveReport, overdue } from '../../services/complaintService.js';
import ComplaintCard from '../../components/citizen/ComplaintCard';
export default function MyComplaints({
  mode = 'all'
}) {
  const {
    user
  } = useAuth();
  const [query, setQuery] = useState(''),
    [status, setStatus] = useState(''),
    [priority, setPriority] = useState('');
  let reports = visibleReports(user);
  if (mode === 'approvals') reports = reports.filter(c => c.status === 'Awaiting approval');
  if (mode === 'escalations') reports = reports.filter(overdue);
  const list = reports.filter(r => {
    const c = effectiveReport(r);
    return (!status || c.status === status) && (!priority || c.priority === priority) && `${c.category} ${c.address} ${c.description} ${c.id}`.toLowerCase().includes(query.toLowerCase());
  }).sort((a, b) => user.role === 'citizen' ? b.createdAt.localeCompare(a.createdAt) : ({
    'Critical': 4,
    'High': 3,
    'Medium': 2,
    'Low': 1
  }[b.priority] || 0) - ({
    'Critical': 4,
    'High': 3,
    'Medium': 2,
    'Low': 1
  }[a.priority] || 0));
  return <><div className="cf-page-heading"><span className="cf-eyebrow">COMPLAINT WORKSPACE</span><h1>{mode === 'approvals' ? 'Review evidence' : mode === 'escalations' ? 'Escalated issues' : user.role === 'citizen' ? 'My complaints' : 'Manage complaints'}</h1><p>Review reported issues and their current progress.</p>{user.role === 'citizen' && <Link className="cf-button" to="/citizen/report">Report an issue</Link>}</div><div className="cf-panel c2-filter cf-form"><label>Search<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Category, location or complaint ID" /></label><label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{['Submitted', 'Assigned', 'In progress', 'Awaiting approval', 'Returned', 'Resolved'].map(s => <option key={s}>{s}</option>)}</select></label><label>Priority<select value={priority} onChange={e => setPriority(e.target.value)}><option value="">All priorities</option>{['Critical', 'High', 'Medium', 'Low'].map(p => <option key={p}>{p}</option>)}</select></label></div><p className="cf-muted">{list.length} complaint(s)</p>{list.length ? <div className="c2-ticket-grid">{list.map(r => <ComplaintCard key={r.id} report={r} role={user.role} />)}</div> : <div className="cf-panel c2-empty"><h2>No matching complaints</h2><p>New reports or matching results will appear here.</p></div>}</>;
}
