import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, ArrowRight } from 'lucide-react';
import PublicLayout from '../../components/common/PublicLayout';
import { useAuth } from '../../context/AuthContext';
import { dashboardPath } from '../../services/authService';
export default function CitizenLogin() {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [show,setShow]=useState(false);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const {user,login}=useAuth();
  const navigate=useNavigate();
  const location=useLocation();
  if(user) return <Navigate to={dashboardPath(user.role)} replace/>;
  async function submit(e){
    e.preventDefault();setError('');setBusy(true);
    try {
      const account=await login({email,password});
      const from=location.state?.from;
      navigate(typeof from==='string' && from.startsWith(`/${account.role}/`) ? from : dashboardPath(account.role),{replace:true});
    } catch(e){setError(e.message || 'Unable to sign in.');} finally{setBusy(false);}
  }
  return <PublicLayout><div className="cf-auth-wrap">
    <aside className="cf-auth-intro"><span className="cf-eyebrow">SMART CIVIC SERVICES</span><h1>Better cities begin with you.</h1><p>One connected platform for reporting, managing and resolving civic issues.</p><div className="cf-intro-note"><ShieldCheck size={26}/><div><strong>Connected civic services</strong><p>Report local concerns and stay informed about their progress.</p></div></div></aside>
    <section className="cf-auth-panel"><span className="cf-eyebrow">WELCOME BACK</span><h2>Sign in to CiviFix AI</h2><p className="cf-muted">Enter your account details to continue.</p>
      {location.state?.registered && <p className="cf-success" role="status">Account created successfully. Sign in to continue.</p>}
      <form className="cf-form" onSubmit={submit}>
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Enter your email address" autoComplete="username" required/></label>
        <label htmlFor="cf-login-password">Password</label><div className="cf-password"><input id="cf-login-password" type={show?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" maxLength={128} autoComplete="current-password" required/><button type="button" className="cf-icon-button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>
        <div className="cf-auth-help"><Link to="/forgot-password">Forgot password?</Link></div>
        {error&&<p className="cf-error" role="alert">{error}</p>}
        <button className="cf-button cf-full" disabled={busy}>{busy?'Signing in…':'Sign in'}<ArrowRight size={18}/></button>
      </form><p className="cf-muted">New to CiviFix AI? <Link to="/register">Create an account</Link></p>
      <p className="cf-small">Accounts currently stay in this browser. Use test-only credentials until secure server authentication is connected.</p>
    </section></div></PublicLayout>;
}
