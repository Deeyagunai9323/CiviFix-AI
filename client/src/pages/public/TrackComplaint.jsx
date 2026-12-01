import { useState } from "react";
import PublicLayout from "../../components/common/PublicLayout";
import StatusBadge from "../../components/common/StatusBadge";
import { KEYS, readList } from "../../services/storageService";
export default function TrackComplaint() {
  const [id, setId] = useState(""); const [result, setResult] = useState(undefined);
  function track(event) { event.preventDefault(); const query = id.trim().toLowerCase(); setResult(query ? readList(KEYS.complaints).find(c => String(c.publicId ?? "").toLowerCase() === query) ?? null : null); }
  return <PublicLayout><section className="cf-panel cf-public-card"><span className="cf-eyebrow">COMPLAINT TRACKING</span><h1>Track a complaint</h1><p>Enter the public tracking reference. Only the status is displayed.</p><form className="cf-form" onSubmit={track}><label>Tracking reference<input value={id} onChange={e => { setId(e.target.value); setResult(undefined); }} placeholder="CVF-00001" required /></label><button className="cf-button">Track complaint</button></form>{result === null && <p className="cf-notice" role="status">No matching complaint was found in this browser.</p>}{result && <div className="cf-notice"><strong>{result.publicId}</strong> <StatusBadge value={result.status} /></div>}<p className="cf-small">Local demo only. New complaints cannot be submitted until the reporting module is ready.</p></section></PublicLayout>;
}
