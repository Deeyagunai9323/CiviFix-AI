import { Link } from "react-router-dom";
import { Camera, Mic, ClipboardList, CheckCircle2, Clock3, Users, ShieldCheck, MapPin } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { KEYS, readList } from "../../services/storageService";
import { getUsers } from "../../services/authService";
export default function PortalOverview() {
  const { user } = useAuth();
  const role = user.role;
  const all = readList(KEYS.complaints);
  const complaints = role === "citizen" ? all.filter(c => c.citizenId === user.id) : all;
  const resolved = complaints.filter(c => ["resolved", "closed"].includes(String(c.status).toLowerCase())).length;
  const cards = [["Total complaints", complaints.length, ClipboardList], ["Open complaints", complaints.length - resolved, Clock3], ["Resolved", resolved, CheckCircle2]];
  if (role === "officer") cards.push(["Active admins", getUsers().filter(u => u.role === "admin" && u.active).length, Users]);
  const actions = role === "citizen" ? [["report", "Report an issue", "Capture a civic issue and confirm its location.", Camera], ["voice", "Voice Grievance", "Report by speaking in your preferred language.", Mic], ["complaints", "My complaints", "View the progress of your reports.", ClipboardList]] : role === "admin" ? [["complaints", "Manage complaints", "Review the complaint queue.", ClipboardList], ["workers", "Worker assignments", "Organize field work and updates.", Users], ["map", "Live issue map", "Review geographic complaint clusters.", MapPin]] : [["admins", "Manage admins", "Oversee municipal admin accounts.", Users], ["approvals", "Review evidence", "Review repair progress and resolution evidence.", ShieldCheck], ["escalations", "Escalations", "Review overdue and urgent complaints.", Clock3]];
  return <><div className="cf-page-heading cf-overview-hero"><span className="cf-eyebrow">YOUR CIVIC WORKSPACE</span><h1>Welcome, {user.fullName}.</h1><p>View civic activity and manage your workspace.</p></div>
    
    <div className="cf-stat-grid">{cards.map(([title,value,Icon]) => <article className="cf-panel cf-stat" key={title}><span className="cf-stat-icon"><Icon size={23}/></span><span>{title}</span><strong>{value}</strong></article>)}</div>
    <div className="cf-section-heading"><h2>Quick actions</h2><p>Explore your role-specific workspace.</p></div><div className="cf-action-grid">{actions.map(([path,title,description,Icon]) => <Link key={path} to={`/${role}/${path}`} className={`cf-panel cf-action ${path==='report'||path==='admins'||path==='complaints'&&role==='admin'?'cf-action-primary':''}`}><Icon size={26}/><h3>{title}</h3><p>{description}</p><span>Open workspace →</span></Link>)}</div>
    <section className="cf-panel"><h2>Recent activity</h2><p className="cf-muted">{complaints.length ? `${complaints.length} complaint record(s).` : "No complaints yet. Complaint creation will be enabled in the citizen reporting module."}</p></section></>;
}
