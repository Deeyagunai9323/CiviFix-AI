import { Link } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { effectiveReport, allReports } from '../../services/complaintService.js';
export default function ComplaintCard({
  report,
  role = 'citizen'
}) {
  const c = effectiveReport(report);
  return <article className="cf-panel c2-ticket">{c.photo && <img src={c.photo} alt="Reported civic issue" />}<div><div className="c2-actions"><StatusBadge value={c.status} /><StatusBadge value={c.priority} /></div><h3>{c.category}</h3><p><MapPin size={15} /> {c.address}</p><small className="c2-id">{c.id}</small>{role !== 'citizen' && <p>{allReports().filter(r => r.masterId === c.id).length + 1} linked report(s)</p>}<Link className="c2-link" to={`/${role}/complaints/${c.id}`}>View details <ArrowRight size={17} /></Link></div></article>;
}
