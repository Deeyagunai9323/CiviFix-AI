import { Camera, Mic, CheckCircle2, MapPin } from 'lucide-react';
import cityArt from '../../assets/civifix-city.webp';

const copy = {
  login: { label: 'WELCOME TO CIVIFIX AI', heading: 'Better cities begin with you.', description: 'One small action can make a meaningful difference to the place we call home.' },
  register: { label: 'JOIN YOUR COMMUNITY', heading: 'Be part of a better city.', description: 'Your voice, your neighbourhood, your opportunity to make a difference.' },
  recovery: { label: 'WE ARE HERE TO HELP', heading: 'Every voice matters.', description: 'Find your way back to your civic workspace and continue contributing to your community.' },
};

export default function AuthIntro({ mode = 'login' }) {
  const { label, heading, description } = copy[mode];
  return (
    <aside className="cf-auth-intro civic-auth-intro">
      <div className="civic-auth-story">
        <span className="civic-auth-location"><MapPin size={15} /> Pune · Pimpri-Chinchwad</span>
        <span className="cf-eyebrow">{label}</span>
        <h1>{heading}</h1>
        <p>{description}</p>
        <div className="civic-auth-benefits">
          <span><Camera size={18} /> Report local issues</span>
          <span><Mic size={18} /> Speak in your language</span>
          <span><CheckCircle2 size={18} /> Follow the progress</span>
        </div>
      </div>
      <div className="civic-auth-art" aria-hidden="true"><img src={cityArt} alt="" /></div>
      <div className="civic-auth-thanks">Small actions. Stronger communities.</div>
    </aside>
  );
}