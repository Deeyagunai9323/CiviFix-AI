import { CheckCircle2 } from 'lucide-react';
export default function StatusTimeline({
  history = []
}) {
  return <ol className="c2-timeline">{[...history].reverse().map(e => <li key={e.id}><CheckCircle2 size={20} /><div><strong>{e.status}</strong><small>{new Date(e.at).toLocaleString()} · {e.actor}</small><p>{e.note}</p>{e.photo && <img className="c2-evidence-img" src={e.photo} alt="Progress evidence" />}</div></li>)}</ol>;
}
