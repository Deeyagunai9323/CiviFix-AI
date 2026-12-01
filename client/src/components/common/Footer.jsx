import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
export default function Footer({compact=false}) {
  const {user}=useAuth();
  return <footer className={`cf-site-footer ${compact?'cf-site-footer--compact':''}`}>
    <div className="cf-footer-shell">
      <div className="cf-footer-identity"><Link className="cf-footer-brand" to={compact && user?`/${user.role}/dashboard`:'/'}><ShieldCheck size={23}/><span>CiviFix <b>AI</b></span></Link>{!compact && <><p>Helping citizens and civic authorities build safer, cleaner and more accessible communities.</p><span className="cf-footer-location"><MapPin size={15}/> Pune · Pimpri-Chinchwad, Maharashtra</span></>}</div>
      <div className="cf-footer-group"><h3>{compact?'Workspace':'Explore'}</h3>{compact && user?<><Link to={`/${user.role}/dashboard`}>Overview</Link><Link to={`/${user.role}/profile`}>My profile</Link></>:<><Link to="/about">About CiviFix</Link><Link to="/contact">Help & contact</Link><Link to={user?`/${user.role}/dashboard`:'/login'}>{user?'My dashboard':'Sign in'}</Link></>}</div>
      {!compact && <div className="cf-footer-group"><h3>Citizen services</h3><Link to="/citizen/report">Report an issue</Link><Link to="/citizen/voice">Voice Grievance</Link><Link to="/citizen/complaints">My complaints</Link></div>}
    </div><div className="cf-footer-base"><span>© {new Date().getFullYear()} CiviFix AI</span><span>Independent civic technology project</span></div>
  </footer>;
}
