import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Mail, LockKeyhole, Info } from 'lucide-react';
import PublicLayout from '../../components/common/PublicLayout';
import AuthIntro from './AuthIntro';
import { useAuth } from '../../context/AuthContext';
import { dashboardPath } from '../../services/authService';

export default function CitizenLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  if (user) return <Navigate to={dashboardPath(user.role)} replace />;

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError(''); setBusy(true);
    try {
      const account = await login({ email, password });
      const from = location.state?.from;
      navigate(typeof from === 'string' && from.startsWith(`/${account.role}/`) ? from : dashboardPath(account.role), { replace: true });
    } catch (err) { setError(err.message || 'Unable to sign in.'); }
    finally { setBusy(false); }
  }

  return (
    <PublicLayout>
      <div className="cf-auth-wrap civic-auth-card civic-auth-login">
        <AuthIntro />
        <section className="cf-auth-panel" aria-labelledby="login-heading">
          <div className="civic-auth-heading">
            <span className="cf-eyebrow">YOUR CIVIC WORKSPACE</span>
            <h2 id="login-heading">Welcome back.</h2>
            <p className="cf-muted">Sign in to continue making a difference.</p>
          </div>
          {location.state?.registered && <p className="cf-success" role="status">Account created successfully. Sign in to continue.</p>}
          <form className="cf-form civic-auth-form" onSubmit={submit} aria-busy={busy}>
            <label htmlFor="cf-login-email">Email address</label>
            <div className="civic-auth-input"><Mail size={18} aria-hidden="true" /><input id="cf-login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email address" autoComplete="username" required /></div>
            <label htmlFor="cf-login-password">Password</label>
            <div className="civic-auth-input civic-auth-password"><LockKeyhole size={18} aria-hidden="true" /><input id="cf-login-password" type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" maxLength={128} autoComplete="current-password" required /><button type="button" className="cf-icon-button" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(v => !v)}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
            <div className="cf-auth-help"><Link to="/forgot-password">Forgot password?</Link></div>
            {error && <p className="cf-error" role="alert">{error}</p>}
            <button type="submit" className="cf-button cf-full civic-auth-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<ArrowRight size={18} /></button>
          </form>
          <p className="civic-auth-switch">New to CiviFix AI? <Link to="/register">Sign up</Link></p>
          
        </section>
      </div>
    </PublicLayout>
  );
}