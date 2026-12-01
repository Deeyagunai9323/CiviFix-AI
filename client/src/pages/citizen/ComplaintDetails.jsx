import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { visibleReports, effectiveReport, allReports, updateComplaint, priorities, closed, saveFeedback } from '../../services/complaintService.js';
import { KEYS, readList } from '../../services/storageService.js';
import StatusBadge from '../../components/common/StatusBadge';
import StatusTimeline from '../../components/citizen/StatusTimeline';
import EvidencePicker from '../../components/common/EvidencePicker';
export default function ComplaintDetails() {
  const {
      id
    } = useParams(),
    {
      user
    } = useAuth();
  const [, refresh] = useState(0),
    [note, setNote] = useState(''),
    [photo, setPhoto] = useState(''),
    [workerId, setWorker] = useState(''),
    [priority, setPriority] = useState(''),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [rating, setRating] = useState('5');
  const r = visibleReports(user).find(c => c.id === id);
  if (!r) return <div className="cf-panel">Complaint not found. <Link to={`/${user.role}/complaints`}>Return to complaints</Link></div>;
  const c = effectiveReport(r);
  function act(action) {
    try {
      updateComplaint(user, c.masterId || c.id, action, {
        note,
        photo,
        workerId,
        priority: priority || c.priority
      });
      setNote('');
      setPhoto('');
      setError('');
      setMessage('Complaint updated.');
      refresh(v => v + 1);
    } catch (e) {
      setError(e.message);
      setMessage('');
    }
  }
  const assigned = user.role === 'admin' && c.adminId === user.id && ['Assigned', 'In progress', 'Returned'].includes(c.status);
  return <><div className="cf-page-heading"><span className="cf-eyebrow">COMPLAINT DETAILS</span><h1>{c.category}</h1><p className="c2-id">{c.id}</p><div className="c2-actions"><StatusBadge value={c.status} /><StatusBadge value={c.priority} /></div></div><div className="c2-grid"><section className="cf-panel c2-stack"><h2>Reported issue</h2>{c.photo && <img className="c2-evidence-img" src={c.photo} alt="Original complaint evidence" />}<p>{c.description}</p><dl className="c2-details"><dt>Location</dt><dd>{c.address}</dd><dt>Department</dt><dd>{c.department}</dd><dt>Severity</dt><dd>{c.severity}</dd><dt>Priority score</dt><dd>{c.score}/100 {c.overrideReason && '(priority overridden)'}</dd><dt>Initial action deadline</dt><dd>{new Date(c.deadline).toLocaleString()}</dd><dt>Assigned worker</dt><dd>{c.workerName || 'Not assigned'}</dd></dl>{c.overrideReason && <p className="cf-notice">Officer priority override: {c.overrideReason}</p>}{c.masterId && <p className="cf-notice">Your report is linked to an existing issue. Updates are shared.</p>}{c.afterPhoto && <><h3>After repair</h3><img className="c2-evidence-img" src={c.afterPhoto} alt="Repair evidence" /></>}</section><section className="cf-panel c2-stack"><h2>Progress timeline</h2><StatusTimeline history={c.history} /></section></div>{user.role !== 'citizen' && allReports().some(x => x.masterId === c.id) && <section className="cf-panel c2-stack"><h2>Linked citizen reports</h2><p>These reports share a single work assignment. Review evidence before treating them as one issue.</p><div className="c2-grid">{allReports().filter(x => x.masterId === c.id).map(x => <article key={x.id} className="c2-stack"><small className="c2-id">{x.id}</small>{x.photo && <img className="c2-evidence-img" src={x.photo} alt="Linked report evidence" />}<p>{x.description}</p><p>{x.address}</p></article>)}</div></section>}{(user.role !== 'citizen' || c.status === 'Resolved') && <section className="cf-panel cf-form c2-form"><h2>{user.role === 'citizen' ? 'Resolution feedback' : 'Complaint actions'}</h2>{user.role === 'admin' && ['Submitted', 'Assigned'].includes(c.status) && (!c.adminId || c.adminId === user.id) && <><label>Assign worker<select value={workerId} onChange={e => setWorker(e.target.value)}><option value="">Choose worker</option>{readList(KEYS.workers).filter(w => w.active && w.department === c.department).map(w => <option key={w.id} value={w.id}>{w.name} · {w.department}</option>)}</select></label><button className="cf-button" onClick={() => act('assign')}>Assign worker</button></>}{assigned && <><label>Work update<textarea value={note} onChange={e => setNote(e.target.value)} rows={3} /></label><EvidencePicker value={photo} onChange={setPhoto} label="Work evidence" /><div className="c2-actions"><button className="c2-outline" onClick={() => act('progress')}>Save progress</button><button className="cf-button" onClick={() => act('review')}>Send for officer approval</button></div></>}{user.role === 'officer' && !closed(c) && <><label>Priority override<select value={priority || c.priority} onChange={e => setPriority(e.target.value)}>{priorities.map(p => <option key={p}>{p}</option>)}</select></label><label>Reason for change or return<textarea rows={3} value={note} onChange={e => setNote(e.target.value)} /></label><button className="c2-outline" onClick={() => act('priority')}>Update priority</button>{c.status === 'Awaiting approval' && <div className="c2-actions"><button className="cf-button" onClick={() => act('approve')}>Approve resolution</button><button className="c2-outline" onClick={() => act('return')}>Return for further work</button></div>}</>}{user.role === 'citizen' && c.status === 'Resolved' && <><label>Satisfaction rating<select value={rating} onChange={e => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></label><button className="cf-button" onClick={() => {
          try {
            saveFeedback(user, r.id, Number(rating), note);
            setMessage('Feedback saved.');
            setError('');
            refresh(v => v + 1);
          } catch (e) {
            setError(e.message);
          }
        }}>{r.feedback ? 'Update rating' : 'Submit rating'}</button>{r.feedback && <p className="cf-success">Your rating: {r.feedback.rating}/5</p>}<label>Issue still unresolved?<textarea rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="Explain what remains unresolved" /></label><button className="c2-outline" onClick={() => act('reopen')}>Request reopening</button></>}{error && <p role="alert" className="cf-error">{error}</p>}{message && <p role="status" className="cf-success">{message}</p>}</section>}</>;
}
