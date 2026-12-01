import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Mic, ClipboardList, CheckCircle2, Clock3, Users, ShieldCheck, MapPin, ArrowRight, BarChart3, AlertTriangle, Building2, Layers, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getUsers } from '../../services/authService';
import { visibleReports, effectiveReport, closed, overdue, allReports } from '../../services/complaintService.js';
import { KEYS, readList } from '../../services/storageService.js';
import StatusBadge from '../../components/common/StatusBadge';
import '../../styles/dashboard-ui.css';

function Panel({ title, description, link, children, className = '' }) {
  return <section className={`rt-panel ${className}`}><div className="rt-panel-head"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{link && <Link className="rt-link" to={link}>View all <ArrowRight size={16}/></Link>}</div>{children}</section>;
}
function Empty({ text = 'No records yet.' }) { return <div className="rt-empty"><ClipboardList size={27}/><p>{text}</p></div>; }
function Tickets({ items, role }) {
  return items.length ? <div className="rt-tickets">{items.map(c => <Link className="rt-ticket" key={c.id} to={`/${role}/complaints/${c.id}`}>
    {c.photo ? <img src={c.photo} alt="" loading="lazy"/> : <span className="rt-thumb"><ClipboardList size={23}/></span>}
    <div className="rt-ticket-info"><strong>{c.category}</strong><small><MapPin size={13}/>{c.address}</small><small>{c.id}</small></div>
    <div className="rt-badges"><StatusBadge value={c.status}/>{role !== 'citizen' && <StatusBadge value={c.priority}/>}</div><ArrowRight size={17} className="rt-arrow"/>
  </Link>)}</div> : <Empty text="No complaints to display yet."/>;
}
function Stats({ items }) { return <div className="rt-stats">{items.map(([label,value,Icon,tone],i) => <article className={`rt-stat rt-${tone}`} key={label} style={{'--rt-delay':`${i*45}ms`}}><span className="rt-stat-icon"><Icon size={23}/></span><div><p>{label}</p><strong>{value}</strong></div></article>)}</div>; }
function Actions({ role, items }) { return <div className="rt-actions">{items.map(([path,title,description,Icon]) => <Link key={path} to={`/${role}/${path}`}><Icon size={24}/><strong>{title}</strong><small>{description}</small><ArrowRight size={16}/></Link>)}</div>; }
function Resolution({ reports }) {
  const done = reports.filter(closed).length, total = reports.length, rate = total ? Math.round(done/total*100) : 0;
  const groups = [['Resolved',closed],['Work underway',c=>['Assigned','In progress','Returned'].includes(c.status)],['Awaiting approval',c=>c.status==='Awaiting approval'],['Submitted',c=>c.status==='Submitted']];
  return <div className="rt-resolution"><div className="rt-ring" style={{'--rate':`${rate}%`}} role="img" aria-label={`${rate}% resolved`}><div><strong>{rate}%</strong><small>Resolved</small></div></div><div className="rt-legend">{groups.map(([label,test],i)=><div key={label}><span className={`rt-dot rt-dot-${i}`}/><span>{label}</span><strong>{reports.filter(test).length}</strong></div>)}</div></div>;
}
function Trend({ reports }) {
  const days = Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);return d;});
  const rows=days.map(d=>{const next=new Date(d);next.setDate(next.getDate()+1);const within=v=>Date.parse(v)>=+d&&Date.parse(v)<+next;return {label:d.toLocaleDateString(undefined,{weekday:'short'}),received:reports.filter(c=>within(c.createdAt)).length,resolved:reports.filter(c=>closed(c)&&within(c.resolvedAt)).length};});
  const max=Math.max(1,...rows.flatMap(r=>[r.received,r.resolved]));
  return <><div className="rt-chart-key"><span><i/>Submitted</span><span><i/>Resolved</span></div><div className="rt-chart">{rows.map((r,i)=><div key={i} className="rt-chart-day"><div className="rt-chart-bars"><span style={{height:`${r.received/max*100}%`}} aria-label={`${r.label}: ${r.received} submitted`} title={`${r.received} submitted`}/><span style={{height:`${r.resolved/max*100}%`}} aria-label={`${r.label}: ${r.resolved} resolved`} title={`${r.resolved} resolved`}/></div><small>{r.label}</small><small>{r.received}/{r.resolved}</small></div>)}</div><p className="rt-note">Daily counts · last 7 days · current browser records</p></>;
}
export default function PortalOverview() {
  const {user}=useAuth(), role=user.role;
  const [,refresh]=useState(0);
  useEffect(()=>{const sync=()=>refresh(n=>n+1);const events=['storage','civifix:storage','focus'];events.forEach(e=>window.addEventListener(e,sync));return()=>events.forEach(e=>window.removeEventListener(e,sync));},[]);
  const reports=visibleReports(user).map(c=>effectiveReport(c));
  const done=reports.filter(closed), open=reports.filter(c=>!closed(c)), late=reports.filter(overdue), pending=reports.filter(c=>c.status==='Awaiting approval');
  const recent=[...reports].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,4);
  const queue=[...open].sort((a,b)=>({Critical:4,High:3,Medium:2,Low:1}[b.priority]||0)-({Critical:4,High:3,Medium:2,Low:1}[a.priority]||0)||(b.score||0)-(a.score||0)).slice(0,4);
  const first=user.fullName?.trim().split(/\s+/)[0]||'there';
  const stats=[['Total complaints',reports.length,ClipboardList,'primary'],['Open complaints',open.length,Clock3,'amber'],['Resolved',done.length,CheckCircle2,'green']];
  const header=<div className="rt-heading"><div><span className="rt-eyebrow">{role==='admin'?'MUNICIPAL OPERATIONS':'MUNICIPAL SUPERVISION'}</span><h1>{role==='admin'?'Operations overview':'Officer command centre'}</h1><p>Welcome, {first}. {role==='admin'?'Manage civic work and field assignments.':'Review resolutions and monitor civic performance.'}</p></div><span className="rt-date">{new Date().toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})}</span></div>;
  if(role==='citizen') return <div className="rt-dashboard rt-citizen"><div className="rt-citizen-top"><section className="rt-welcome"><div><span className="rt-eyebrow">CITIZEN SERVICES</span><p>Welcome, {first}</p><h1>Your neighbourhood,<br/>your voice.</h1><p>Report civic issues, follow progress and help build a better city.</p><Link className="rt-primary" to="/citizen/report">Report an issue <ArrowRight size={18}/></Link></div><Building2 className="rt-welcome-art" strokeWidth={.8} aria-hidden="true"/></section><Stats items={[...stats,['Awaiting approval',pending.length,ShieldCheck,'warm']]}/></div><div className="rt-middle"><Panel title="Quick actions" description="Your civic services in one place."><Actions role={role} items={ [['report','Report issue','Capture a civic problem',Camera],['voice','Voice grievance','English, Hindi or Marathi',Mic],['complaints','My complaints','Follow your reports',ClipboardList],['contact','Help & support','Get assistance',MessageSquare]] }/></Panel><Panel title="Resolution overview" description="Progress of your submitted complaints."><Resolution reports={reports}/></Panel></div><Panel title="Recent complaints" link="/citizen/complaints"><Tickets items={recent} role={role}/></Panel></div>;
  if(role==='admin') {
    const workers=readList(KEYS.workers).filter(w=>w.active), assigned=workers.filter(w=>open.some(c=>c.workerId===w.id));
    const clusters=reports.filter(c=>allReports().some(r=>r.masterId===c.id));
    return <div className="rt-dashboard rt-admin">{header}<Stats items={[...stats,['Overdue',late.length,AlertTriangle,'red']]}/><div className="rt-main-grid"><Panel title="Priority complaint queue" description="Open work tickets, highest priority first." link="/admin/complaints"><Tickets items={queue} role={role}/></Panel><Panel title="Operations snapshot"><div className="rt-summary"><span><Users size={21}/><span>Active workers</span><strong>{workers.length}</strong></span><span><Layers size={21}/><span>Master tickets with linked reports</span><strong>{clusters.length}</strong></span><span><MapPin size={21}/><span>Geotagged work tickets</span><strong>{reports.filter(c=>Number.isFinite(c.coords?.lat)&&Number.isFinite(c.coords?.lng)).length}</strong></span></div><Link className="rt-primary" to="/admin/map">Open issue map <ArrowRight size={17}/></Link></Panel></div><div className="rt-three"><Panel title="Worker assignments" link="/admin/workers"><div className="rt-summary"><span><span>With open work</span><strong>{assigned.length}</strong></span><span><span>Without open work</span><strong>{workers.length-assigned.length}</strong></span></div></Panel><Panel title="Complaint activity"><Trend reports={reports}/></Panel><Panel title="Quick actions"><Actions role={role} items={ [['complaints','Manage complaints','Review and assign work',ClipboardList],['workers','Workers','Manage field workforce',Users]] }/></Panel></div></div>;
  }
  const admins=getUsers().filter(u=>u.role==='admin');
  const evidence=pending[0];
  return <div className="rt-dashboard rt-officer">{header}<Stats items={[stats[0],['Pending approvals',pending.length,Clock3,'amber'],stats[2],['Escalated issues',late.length,AlertTriangle,'warm']]}/><div className="rt-three rt-officer-top"><Panel title="Resolution trend"><Trend reports={reports}/></Panel><Panel title="Complaint status"><Resolution reports={reports}/></Panel><Panel title="Evidence for review" link="/officer/approvals">{evidence?<><div className="rt-evidence">{[['Before',evidence.photo],['After',evidence.afterPhoto]].map(([label,src])=><figure key={label}>{src?<img src={src} alt={`${label} repair`}/>:<div className="rt-empty">No photo</div>}<figcaption>{label}</figcaption></figure>)}</div><strong>{evidence.category}</strong><Link className="rt-primary" to={`/officer/complaints/${evidence.id}`}>Review evidence <ArrowRight size={16}/></Link></>:<Empty text="No evidence awaiting approval."/>}</Panel></div><div className="rt-main-grid"><Panel title="Administrator performance" link="/officer/analytics">{admins.length?<div className="rt-admin-list">{admins.map(a=>{const assigned=reports.filter(c=>c.adminId===a.id), count=assigned.filter(closed).length;return <div key={a.id}><span><strong>{a.fullName}</strong><small>{count}/{assigned.length} resolved · {a.active?'Active':'Inactive'}</small></span><progress max={Math.max(1,assigned.length)} value={count} aria-label={`${a.fullName} resolution rate`}/></div>})}</div>:<Empty text="No administrators created yet."/>}<Link className="rt-link" to="/officer/admins">Manage admins <ArrowRight size={16}/></Link></Panel><Panel title="Escalation alerts" link="/officer/escalations"><Tickets items={late.slice(0,3)} role={role}/></Panel></div></div>;
}
