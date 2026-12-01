import { Building2 } from 'lucide-react';
import { departments } from '../../services/complaintService.js';
export default function AuthorityPanel() {
  return <><div className="cf-page-heading"><h1>Authority panel</h1><p>Understand which department is responsible for each type of issue.</p></div><div className="c2-grid">{[...new Set(Object.values(departments))].map(d => <article key={d} className="cf-panel c2-stack"><Building2 size={26} /><h2>{d}</h2><p>{Object.keys(departments).filter(c => departments[c] === d).join(' · ')}</p></article>)}</div><p className="cf-notice">Department routing is a proposed configuration. This platform is not yet connected to a municipal authority.</p></>;
}
