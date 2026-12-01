import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Info } from 'lucide-react';
import PublicLayout from '../../components/common/PublicLayout';
import AuthIntro from './AuthIntro';
import { useAuth } from '../../context/AuthContext';
import PhotoPicker from '../../components/common/PhotoPicker';
import { dashboardPath } from '../../services/authService';

export default function CitizenRegister() {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '', avatar: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const { user, register } = useAuth();
  const navigate = useNavigate();
  if (user) return <Navigate to={dashboardPath(user.role)} replace />;

  function field(key) { return { value: form[key], onChange: e => setForm(old => ({ ...old, [key]: e.target.value })) }; }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try { await register(form); navigate('/login', { replace: true, state: { registered: true } }); }
    catch (err) { setError(err.message || 'Unable to create account.'); }
    finally { setBusy(false); }
  }

  return (
    <PublicLayout>
      <div className="cf-auth-wrap civic-auth-card civic-auth-register">
        <AuthIntro mode="register" />
        <section className="cf-auth-panel" aria-labelledby="register-heading">
          <div className="civic-auth-heading">
            <span className="cf-eyebrow">CITIZEN REGISTRATION</span>
            <h2 id="register-heading">Create your account.</h2>
            <p className="cf-muted">A few details to start your civic journey.</p>
          </div>
          <form className="cf-form civic-auth-form" onSubmit={submit} aria-busy={busy}>
            <PhotoPicker name={form.fullName} value={form.avatar} onChange={avatar => setForm(old => ({ ...old, avatar }))} />
            <div className="civic-auth-fields">
              <label className="civic-auth-wide">Full name<input {...field('fullName')} autoComplete="name" minLength={2} maxLength={80} required placeholder="Enter your full name" /></label>
              <label className="civic-auth-wide">Email address<input {...field('email')} type="email" autoComplete="email" required placeholder="Enter your email address" /></label>
              <label className="civic-auth-wide"><span>Contact number <small>Optional</small></span><input {...field('phone')} type="tel" autoComplete="tel" maxLength={20} placeholder="Enter your contact number" /></label>
              <div className="civic-auth-field"><label htmlFor="cf-register-password">Password</label><div className="civic-auth-input civic-auth-password"><input id="cf-register-password" {...field('password')} type={show ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={128} required placeholder="At least 8 characters" /><button type="button" className="cf-icon-button" aria-label={show ? 'Hide passwords' : 'Show passwords'} aria-pressed={show} onClick={() => setShow(v => !v)}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></div>
              <label>Confirm password<input {...field('confirmPassword')} type={show ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={128} required placeholder="Re-enter password" /></label>
            </div>
            {error && <p className="cf-error" role="alert">{error}</p>}
            <button type="submit" className="cf-button cf-full civic-auth-submit" disabled={busy}>{busy ? 'Signing up…' : 'Sign up'}<ArrowRight size={18} /></button>
          </form>
          <p className="civic-auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
          
        </section>
      </div>
    </PublicLayout>
  );
}