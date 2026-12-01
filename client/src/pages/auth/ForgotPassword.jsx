import { Link } from 'react-router-dom';
import { KeyRound, ArrowRight, Info } from 'lucide-react';
import PublicLayout from '../../components/common/PublicLayout';
import AuthIntro from './AuthIntro';

export default function ForgotPassword() {
  return (
    <PublicLayout>
      <div className="cf-auth-wrap civic-auth-card civic-auth-recovery">
        <AuthIntro mode="recovery" />
        <section className="cf-auth-panel" aria-labelledby="recovery-heading">
          <div className="civic-recovery-icon"><KeyRound size={28} /></div>
          <div className="civic-auth-heading"><span className="cf-eyebrow">ACCOUNT ASSISTANCE</span><h2 id="recovery-heading">Password assistance</h2><p className="cf-muted">Need help getting back into your account?</p></div>
          <p className="cf-muted">If you know your current password, sign in and open My Profile to change it.</p>
          <div className="civic-auth-disclosure"><Info size={19} /><p>Secure email-based recovery requires the connected authentication service. It is not available in this local-only version, and no reset email will be sent.</p></div>
          <Link className="cf-button cf-full civic-auth-submit" to="/login">Back to sign in <ArrowRight size={18} /></Link>
          <p className="civic-auth-switch">Need more help? <Link to="/contact">Contact & help</Link></p>
        </section>
      </div>
    </PublicLayout>
  );
}