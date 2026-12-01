import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { KEYS, readList } from '../../services/storageService.js';
import { departments, saveWorker, masterReports, closed } from '../../services/complaintService.js';
export default function Workers() {
  const {
    user
  } = useAuth();
  const [name, setName] = useState(''),
    [department, setDepartment] = useState(Object.values(departments)[0]),
    [error, setError] = useState(''),
    [, refresh] = useState(0);
  const workers = readList(KEYS.workers);
  function submit(e) {
    e.preventDefault();
    try {
      saveWorker(user, name, department);
      setName('');
      setError('');
      refresh(n => n + 1);
    } catch (e) {
      setError(e.message);
    }
  }
  return <><div className="cf-page-heading"><h1>Workers & assignments</h1><p>Maintain your field workforce. Workers do not require a separate login.</p></div><form className="cf-panel cf-form c2-form" onSubmit={submit}><h2>Add field worker</h2><label>Name<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label><label>Department<select value={department} onChange={e => setDepartment(e.target.value)}>{[...new Set(Object.values(departments))].map(d => <option key={d}>{d}</option>)}</select></label>{error && <p className="cf-error">{error}</p>}<button className="cf-button">Add worker</button></form><div className="c2-grid">{workers.map(w => <article key={w.id} className="cf-panel c2-stack"><h2>{w.name}</h2><p>{w.department}</p><strong>{masterReports().filter(c => c.workerId === w.id && !closed(c)).length} open assignments</strong></article>)}</div>{!workers.length && <p className="cf-muted">No workers added yet.</p>}</>;
}
