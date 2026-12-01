import { useState } from 'react';
import { Camera, Upload, Trash2 } from 'lucide-react';
import { prepareEvidence } from '../../services/evidenceService.js';
export default function EvidencePicker({
  value,
  onChange,
  label = 'Issue photograph'
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await prepareEvidence(file));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return <div className="c2-evidence"><strong>{label}</strong>{value ? <img className="c2-evidence-img" src={value} alt={label} /> : <div className="c2-upload-empty"><Camera size={32} /><span>Capture or upload a clear photograph</span></div>}<div className="c2-actions"><label className="c2-outline"><Camera size={18} /> Capture<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={pick} disabled={busy} /></label><label className="c2-outline"><Upload size={18} /> Upload<input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} disabled={busy} /></label>{value && <button type="button" className="c2-outline" onClick={() => onChange('')} disabled={busy}><Trash2 size={17} /> Remove</button>}</div>{busy && <p role="status">Preparing image…</p>}{error && <p className="cf-error" role="alert">{error}</p>}</div>;
}
