import { Link } from 'react-router-dom';
import { Camera, Mic, ClipboardList, CheckCircle2, Clock3, Users, ShieldCheck, MapPin, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getUsers } from '../../services/authService';
import { visibleReports, effectiveReport, closed, overdue } from '../../services/complaintService.js';
import ComplaintCard from '../../components/citizen/ComplaintCard';
export default function PortalOverview() {
  const {
      user
    } = useAuth(),
    role = user.role;
  const reports = visibleReports(user),
    all = reports.map(c => effectiveReport(c)),
    resolved = all.filter(closed).length;
  const stats = [['Total complaints', all.length, ClipboardList], ['Open complaints', all.length - resolved, Clock3], ['Resolved', resolved, CheckCircle2]];
  if (role === 'officer') stats.push(['Active admins', getUsers().filter(u => u.role === 'admin' && u.active).length, Users]);
  if (role !== 'citizen') stats.push(['Overdue initial actions', all.filter(overdue).length, Clock3]);
  const actions = role === 'citizen' ? [['report', 'Report an issue', 'Capture evidence and confirm the location.', Camera], ['voice', 'Voice grievance', 'Speak in English, Hindi or Marathi.', Mic], ['complaints', 'My complaints', 'View the progress of your reports.', ClipboardList]] : role === 'admin' ? [['complaints', 'Manage complaints', 'Review and assign civic issues.', ClipboardList], ['workers', 'Manage workers', 'Organize field work.', Users], ['map', 'Live issue map', 'Explore reported locations.', MapPin]] : [['admins', 'Manage admins', 'Manage authorized accounts.', Users], ['approvals', 'Review evidence', 'Review and approve repair work.', ShieldCheck], ['escalations', 'Escalations', 'Monitor overdue complaints.', Clock3]];
  return <><div className="cf-page-heading cf-overview-hero"><span className="cf-eyebrow">YOUR CIVIC WORKSPACE</span><h1>Welcome, {user.fullName}.</h1><p>{role === 'citizen' ? 'Your neighbourhood, your voice. Report local concerns and follow their resolution.' : 'Monitor civic issues and keep work moving.'}</p><Link className="cf-button" to={`/${role}/${actions[0][0]}`}>{actions[0][1]} <ArrowRight size={18} /></Link></div><div className="cf-stat-grid">{stats.map(([t, v, Icon]) => <article key={t} className="cf-panel cf-stat"><span className="cf-stat-icon"><Icon size={23} /></span><span>{t}</span><strong>{v}</strong></article>)}</div><div className="cf-section-heading"><h2>Quick actions</h2></div><div className="cf-action-grid">{actions.map(([path, title, desc, Icon], i) => <Link key={path} to={`/${role}/${path}`} className={`cf-panel cf-action ${i === 0 ? 'cf-action-primary' : ''}`}><Icon size={26} /><h3>{title}</h3><p>{desc}</p><span>Open workspace →</span></Link>)}</div><div className="c2-actions c2-between"><h2>Recent complaints</h2><Link className="c2-link" to={`/${role}/complaints`}>View all</Link></div>{reports.length ? <div className="c2-ticket-grid">{reports.slice(0, 3).map(c => <ComplaintCard key={c.id} report={c} role={role} />)}</div> : <div className="cf-panel c2-empty"><ClipboardList size={32} /><h2>No complaints yet</h2><p>{role === 'citizen' ? 'Your submitted reports will appear here.' : 'New citizen reports will appear here.'}</p></div>}</>;
}
