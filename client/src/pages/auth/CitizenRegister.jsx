import {useState} from 'react';
import {Link,Navigate,useNavigate} from 'react-router-dom';
import {Users,ArrowRight,Eye,EyeOff} from 'lucide-react';
import PublicLayout from '../../components/common/PublicLayout';
import {useAuth} from '../../context/AuthContext';
import PhotoPicker from '../../components/common/PhotoPicker';
import {dashboardPath} from '../../services/authService';
export default function CitizenRegister(){
  const [form,setForm]=useState({fullName:'',email:'',phone:'',password:'',confirmPassword:'',avatar:''});
  const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [show,setShow]=useState(false);
  const {user,register}=useAuth();const navigate=useNavigate();
  if(user) return <Navigate to={dashboardPath(user.role)} replace/>;
  function field(key){return {value:form[key],onChange:e=>setForm(old=>({...old,[key]:e.target.value}))};}
  async function submit(e){e.preventDefault();setError('');setBusy(true);try{await register(form);navigate('/login',{replace:true,state:{registered:true}});}catch(e){setError(e.message || 'Unable to create account.');}finally{setBusy(false);}}
  return <PublicLayout><div className="cf-auth-wrap">
    <aside className="cf-auth-intro"><span className="cf-eyebrow">JOIN YOUR COMMUNITY</span><h1>Be the change in your neighbourhood.</h1><p>Report civic issues, follow their progress and help improve your city.</p><div className="cf-intro-note"><Users size={28}/><div><strong>Citizen services</strong><p>Create your account and take part in building better communities.</p></div></div></aside>
    <section className="cf-auth-panel"><span className="cf-eyebrow">CITIZEN REGISTRATION</span><h2>Create your account</h2><p className="cf-muted">Enter your details to get started.</p><form className="cf-form" onSubmit={submit}>
      <PhotoPicker name={form.fullName} value={form.avatar} onChange={avatar=>setForm(old=>({...old,avatar}))}/>
      <label>Full name<input {...field('fullName')} autoComplete="name" minLength={2} maxLength={80} required placeholder="Enter your full name"/></label>
      <label>Email address<input {...field('email')} type="email" autoComplete="email" required placeholder="Enter your email address"/></label>
      <label>Contact number (optional)<input {...field('phone')} type="tel" autoComplete="tel" maxLength={20} placeholder="Enter your contact number"/></label>
      <label htmlFor="cf-register-password">Password</label><div className="cf-password"><input id="cf-register-password" {...field('password')} type={show?'text':'password'} autoComplete="new-password" minLength={8} maxLength={128} required placeholder="At least 8 characters"/><button type="button" className="cf-icon-button" aria-label={show?'Hide passwords':'Show passwords'} onClick={()=>setShow(!show)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>
      <label>Confirm password<input {...field('confirmPassword')} type={show?'text':'password'} autoComplete="new-password" minLength={8} maxLength={128} required placeholder="Re-enter your password"/></label>
      {error&&<p className="cf-error" role="alert">{error}</p>}
      <button className="cf-button cf-full" disabled={busy}>{busy?'Creating account…':'Create account'}<ArrowRight size={18}/></button>
    </form><p className="cf-muted">Already registered? <Link to="/login">Sign in</Link></p><p className="cf-small">Registration is for citizens. Accounts currently stay in this browser; use test-only information until the backend is connected.</p></section></div></PublicLayout>;
}
