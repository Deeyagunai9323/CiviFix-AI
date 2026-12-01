import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, MapPin, Sparkles, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { KEYS, readStorage, writeStorage } from '../../services/storageService.js';
import { categories, analyzeIssue, matches, submitComplaint } from '../../services/complaintService.js';
import LocationPicker from '../../components/common/LocationPicker';
import EvidencePicker from '../../components/common/EvidencePicker';
import StatusBadge from '../../components/common/StatusBadge';
const blank = {
  photo: '',
  category: '',
  description: '',
  address: '',
  coords: null,
  impact: 'Moderate',
  locationImpact: 'Normal',
  hazard: false,
  source: 'photo'
};
export default function ReportIssue({
  voiceDraft
}) {
  const {
    user
  } = useAuth();
  const navigate = useNavigate();
  const [d, setD] = useState(() => ({
    ...blank,
    ...(voiceDraft ? {} : readStorage(KEYS.drafts, {})[user.id]),
    ...voiceDraft
  }));
  const [step, setStep] = useState(0),
    [error, setError] = useState(''),
    [locating, setLocating] = useState(false),
    [linked, setLinked] = useState('');
  const set = (key, value) => {
    setD(p => ({
      ...p,
      [key]: value
    }));
    setLinked('');
    setError('');
  };
  useEffect(() => {
    try {
      writeStorage(KEYS.drafts, {
        ...readStorage(KEYS.drafts, {}),
        [user.id]: d
      });
    } catch (e) {
      setError(e.message);
    }
  }, [d, user.id]);
  const analysis = analyzeIssue(d);
  const similar = step >= 2 ? matches(d) : [];
  function locate() {
    if (!navigator.geolocation) {
      setError('Location unavailable. Enter an address.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(p => {
      set('coords', {
        lat: p.coords.latitude,
        lng: p.coords.longitude
      });
      setLocating(false);
    }, () => {
      setError('Location permission unavailable. Enter the address manually.');
      setLocating(false);
    }, {
      timeout: 10000,
      enableHighAccuracy: true
    });
  }
  function next(e) {
    e.preventDefault();
    setError('');
    if (step === 0 && (!d.photo || !d.category || !d.description.trim())) {
      setError('Add a photograph, category and description.');
      return;
    }
    if (step === 1 && !d.address.trim()) {
      setError('Enter the exact issue location or landmark.');
      return;
    }
    if (step === 3) {
      try {
        const r = submitComplaint(user, d, linked || null);
        const drafts = readStorage(KEYS.drafts, {});
        delete drafts[user.id];
        try {
          writeStorage(KEYS.drafts, drafts);
        } catch {}
        navigate(`/citizen/complaints/${r.id}`, {
          replace: true
        });
      } catch (e) {
        setError(e.message);
      }
      return;
    }
    setStep(s => s + 1);
  }
  return <><div className="cf-page-heading"><span className="cf-eyebrow">CITIZEN SERVICES</span><h1>Report a civic issue</h1><p>Provide the evidence and location. Review the details before submission.</p></div><div className="c2-steps">{[[Camera, 'Capture'], [MapPin, 'Location'], [Sparkles, 'Review'], [CheckCircle2, 'Submit']].map(([Icon, t], i) => <div key={t} className={i === step ? 'current' : i < step ? 'complete' : ''}><span>{i < step ? <CheckCircle2 size={20} /> : <Icon size={20} />}</span><strong>{t}</strong></div>)}</div><form className="cf-panel cf-form c2-form" onSubmit={next}>{step === 0 && <><div className="c2-actions c2-between"><h2>Tell us what happened</h2><button type="button" className="c2-link" onClick={() => {
            if (window.confirm("Discard this draft?")) {
              setD({
                ...blank
              });
              setLinked("");
              setError("");
            }
          }}>Clear draft</button></div><EvidencePicker value={d.photo} onChange={v => set('photo', v)} /><label>Issue category<select required value={d.category} onChange={e => set('category', e.target.value)}><option value="">Select category</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>Description<textarea required maxLength={1500} rows={4} value={d.description} onChange={e => set('description', e.target.value)} placeholder="Describe the problem and how it affects people." /></label></>}{step === 1 && <><h2>Confirm the location</h2><button type="button" className="c2-outline" onClick={locate} disabled={locating}><MapPin size={18} />{locating ? 'Getting location…' : 'Use current location'}</button>{d.coords && <p className="cf-success">GPS: {d.coords.lat.toFixed(5)}, {d.coords.lng.toFixed(5)} <button type="button" className="c2-link" onClick={() => set('coords', null)}>Clear</button></p>}<p className="cf-small">Tap the map to adjust the pin. A written address is still required.</p><LocationPicker coords={d.coords} onChange={v => set('coords', v)} /><label>Issue address or landmark<input required maxLength={250} value={d.address} onChange={e => set('address', e.target.value)} placeholder="Street, area, landmark" /></label><p className="cf-small">Confirm the issue location, not your home address. GPS alone does not prove the report is genuine.</p><label>Visible extent<select value={d.impact} onChange={e => set('impact', e.target.value)}>{['Minor', 'Moderate', 'Severe'].map(x => <option key={x}>{x}</option>)}</select></label><label>Location impact<select value={d.locationImpact} onChange={e => set('locationImpact', e.target.value)}><option>Normal</option><option>Sensitive</option></select><small>Choose Sensitive for locations near schools, hospitals or busy roads.</small></label><label className="c2-check"><input type="checkbox" checked={d.hazard} onChange={e => set('hazard', e.target.checked)} /> Immediate public safety concern</label></>}{step === 2 && <><h2>Preliminary assessment</h2><p className="cf-notice">Rule-based estimate from your answers. Image AI and authenticity checks are not connected yet; authority review is required.</p><div className="c2-grid"><div className="c2-highlight"><small>Priority estimate</small><h2>{analysis.score}/100</h2><StatusBadge value={analysis.priority} /></div><div className="c2-highlight"><small>Severity</small><h2>{analysis.severity}</h2><p>{analysis.department}</p></div></div><ul>{analysis.reasons.map(r => <li key={r}>{r}</li>)}</ul><h3>Evidence consistency</h3><p className="cf-notice">Photo attached · {d.coords ? 'GPS provided' : 'Manual address provided'} · Category confirmed by citizen. Authenticity requires authority verification.</p><h3>Possible nearby duplicates</h3>{similar.length ? <><p>Link to an existing complaint only if it is the same issue.</p><label>Matching complaint<select value={linked} onChange={e => setLinked(e.target.value)}><option value="">Create a separate complaint</option>{similar.map(c => <option key={c.id} value={c.id}>{c.category} · {c.address}</option>)}</select></label>{linked && <img className="c2-evidence-img" src={similar.find(c => c.id === linked)?.photo} alt="Potential duplicate" />}</> : <p>No matching open report found in this browser.</p>}</>}{step === 3 && <><h2>Confirm your complaint</h2><img className="c2-evidence-img" src={d.photo} alt="Issue evidence" /><dl className="c2-details"><dt>Category</dt><dd>{d.category}</dd><dt>Description</dt><dd>{d.description}</dd><dt>Location</dt><dd>{d.address}</dd><dt>Department</dt><dd>{analysis.department}</dd><dt>Priority</dt><dd>{analysis.priority}</dd><dt>Submission</dt><dd>{linked ? 'Link to existing issue' : 'New complaint'}</dd></dl><label className="c2-check"><input type="checkbox" required /> I confirm the report is accurate to the best of my knowledge.</label></>}{error && <p className="cf-error" role="alert">{error}</p>}<div className="c2-actions c2-between">{step > 0 && <button type="button" className="c2-outline" onClick={() => {
          setStep(s => s - 1);
          setError('');
        }}><ArrowLeft size={17} /> Previous</button>}<button className="cf-button" type="submit">{step === 3 ? 'Submit complaint' : 'Continue'} <ArrowRight size={17} /></button></div></form></>;
}
