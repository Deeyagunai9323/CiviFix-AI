import { masterReports, allReports, departments, closed, overdue } from '../../services/complaintService.js';
import { getUsers } from '../../services/authService';
export default function Analytics() {
  const all = masterReports();
  const resolved = all.filter(closed);
  const ratings = allReports().filter(c => c.feedback).map(c => c.feedback.rating);
  const percent = all.length ? Math.round(resolved.length / all.length * 100) : 0;
  return <><div className="cf-page-heading"><h1>Performance analytics</h1><p>Statistics calculated from complaints stored in this browser.</p></div><div className="cf-stat-grid">{[['Master complaints', all.length], ['Resolution rate', `${percent}%`], ['Overdue initial actions', all.filter(overdue).length], ['Citizen satisfaction', ratings.length ? `${(ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)}/5` : 'No ratings']].map(([t, v]) => <article className="cf-panel cf-stat" key={t}><span>{t}</span><strong>{v}</strong></article>)}</div><section className="cf-panel c2-stack"><h2>Department performance</h2>{[...new Set(Object.values(departments))].map(d => {
        const items = all.filter(c => c.department === d),
          done = items.filter(closed).length;
        return <div key={d} className="c2-metric"><div><strong>{d}</strong><span>{done}/{items.length} resolved</span></div><progress max={Math.max(1, items.length)} value={done} /></div>;
      })}</section><section className="cf-panel c2-stack"><h2>Admin workload</h2>{getUsers().filter(u => u.role === 'admin').map(u => {
        const items = all.filter(c => c.adminId === u.id);
        return <div className="c2-notification" key={u.id}><div><strong>{u.fullName}</strong><p>{items.length} assigned · {items.filter(closed).length} resolved · {items.filter(c => !closed(c)).length} open</p></div></div>;
      })}</section></>;
}
