import { useEffect, useState } from 'react';
import { UserPlus, Users, RefreshCw } from 'lucide-react';
import { getOfficerAdmins, createOfficerAdmin, updateOfficerAdminStatus } from '../../services/officerService.js';
import AdminScopes from './AdminScopes';

const empty = { fullName: '', email: '', password: '', confirmPassword: '' };

export default function ManageAdmins() {
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState(empty);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');

  async function loadAdmins() {
    setLoading(true);
    setLoadError('');
    try {
      const data = await getOfficerAdmins();
      if (!Array.isArray(data)) throw new Error('Invalid administrator list.');
      setAdmins(data);
    } catch (err) {
      setLoadError(err.message || 'Unable to load administrators.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAdmins(); }, []);

  function field(key) {
    return { value: form[key], onChange: e => setForm(old => ({ ...old, [key]: e.target.value })) };
  }

  async function submit(e) {
    e.preventDefault();
    if (busy || loading) return;
    setError('');
    setMessage('');
    if (form.fullName.trim().length < 2) { setError('Enter a valid full name.'); return; }
    if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return; }
    if (form.password.length < 8 || new TextEncoder().encode(form.password).length > 72) {
      setError('Password must contain at least 8 characters and not exceed 72 bytes.'); return;
    }
    setBusy(true);
    try {
      await createOfficerAdmin(form);
      setForm(empty);
      setOpen(false);
      setMessage('Administrator created successfully. A temporary password change is required after signing in.');
      await loadAdmins();
    } catch (err) {
      setError(err.message || 'Unable to create administrator.');
    } finally { setBusy(false); }
  }

  async function toggle(admin) {
    if (busy || loading) return;
    const active = !admin.active;
    if (!window.confirm(`${active ? 'Reactivate' : 'Deactivate'} ${admin.fullName}?`)) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateOfficerAdminStatus(admin.id, active);
      setMessage(active ? 'Administrator reactivated.' : 'Administrator deactivated. Previous records remain available.');
      await loadAdmins();
    } catch (err) {
      setError(err.message || 'Unable to update administrator.');
    } finally { setBusy(false); }
  }

  return <>
    <div className="cf-page-heading"><span className="cf-eyebrow">OFFICER / ACCOUNT MANAGEMENT</span><h1>Manage administrators</h1><p>Create and manage authorized administrator accounts.</p></div>
    <div className="cf-admin-toolbar">
      <span>{loading || loadError ? 'Administrator accounts' : `${admins.filter(a => a.active).length} active administrators`}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" className="cf-button" onClick={loadAdmins} disabled={loading || busy}><RefreshCw size={17}/> Refresh</button>
        <button type="button" className="cf-button" onClick={() => { setOpen(!open); setError(''); setMessage(''); if (open) setForm(empty); }} disabled={busy || loading || !!loadError}><UserPlus size={18}/>{open ? 'Cancel' : 'Create admin'}</button>
      </div>
    </div>
    {loadError && <p className="cf-error" role="alert">{loadError} — use Refresh to retry.</p>}
    {error && <p className="cf-error" role="alert">{error}</p>}
    {message && <p className="cf-success" role="status">{message}</p>}
    {open && <section className="cf-panel cf-page-enter"><h2>Create administrator</h2>
      <form className="cf-form cf-admin-form" onSubmit={submit}>
        <label>Full name<input {...field('fullName')} required minLength={2} maxLength={80} disabled={busy}/></label>
        <label>Email address<input {...field('email')} type="email" required maxLength={254} autoComplete="off" disabled={busy}/></label>
        <label>Temporary password<input {...field('password')} type="password" required minLength={8} maxLength={72} autoComplete="new-password" disabled={busy}/></label>
        <label>Confirm password<input {...field('confirmPassword')} type="password" required minLength={8} maxLength={72} autoComplete="new-password" disabled={busy}/></label>
        <p className="cf-small cf-admin-wide">Share temporary credentials securely. The account is stored in the municipal database.</p>
        <button type="submit" className="cf-button cf-admin-wide" disabled={busy || loading || !!loadError}>{busy ? 'Creating…' : 'Create administrator'}</button>
      </form>
    </section>}
    {loading ? <section className="cf-panel cf-empty" role="status"><RefreshCw size={28}/><p>Loading administrators…</p></section> : loadError ? null : !admins.length ? <section className="cf-panel cf-empty"><Users size={38}/><h2>No administrators yet</h2><p>Create the first administrator account to begin managing civic operations.</p></section> : <section className="cf-action-grid" aria-label="Administrator accounts">
      {admins.map(admin => <article className="cf-panel cf-admin-card" key={admin.id}>
        <div className="cf-admin-toolbar"><span className="cf-avatar">{(admin.fullName || 'A')[0].toUpperCase()}</span><span className={admin.active ? 'cf-success' : 'cf-small'}>{admin.active ? 'Active' : 'Inactive'}</span></div>
        <h3>{admin.fullName}</h3><p className="cf-muted" style={{overflowWrap:'anywhere'}}>{admin.email}</p>
        <button type="button" className="cf-button cf-admin-toggle" disabled={busy || loading} onClick={() => toggle(admin)}>{admin.active ? 'Deactivate' : 'Reactivate'}</button>
      </article>)}
    </section>}
    <AdminScopes admins={admins}/>
  </>;
}
