import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin, Menu, X, ArrowRight, Camera, ClipboardCheck, CheckCircle2,
  Mic, ShieldCheck, Trash2, Droplets, Lightbulb, Construction,
  Users, HeartHandshake, Accessibility, Leaf, MessageSquare, ChevronDown,
  Check, Building2, MapPinned, ListChecks, Route,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { dashboardPath } from './services/authService';
import cityArt from './assets/civifix-city.webp';
import './styles/landing-ui.css';

const nav = [ ['home','Home'], ['how-it-works','How It Works'], ['civic-issues','Civic Issues'], ['about','About'] ];
const benefits = [
  { icon: Camera, title: 'Report issues', text: 'Share a concern using a photograph, a description or your voice.', tone: 'sage' },
  { icon: MapPin, title: 'Follow progress', text: 'See updates on your own complaints after signing in.', tone: 'blue' },
  { icon: Users, title: 'Work together', text: 'Help civic teams understand local problems and plan their response.', tone: 'sand' },
  { icon: Leaf, title: 'A better city', text: 'Take small steps towards a cleaner, safer neighbourhood.', tone: 'sage' },
];
const steps = [
  { icon: Camera, title: 'Report the issue', text: 'Capture or upload a photo, describe the problem and confirm its location. You can also use Voice Grievance.' },
  { icon: ClipboardCheck, title: 'Review & submit', text: 'Check the details, suggested severity and priority. Similar reports may be linked to one work ticket.' },
  { icon: Building2, title: 'Work is assigned', text: 'An administrator reviews the complaint, assigns a field worker and posts progress evidence.' },
  { icon: ShieldCheck, title: 'Verify & resolve', text: 'An officer reviews the repair evidence. View the outcome and share feedback or request reopening.' },
];
const issues = [
  { icon: Route, title: 'Potholes', text: 'Unsafe road surfaces and potholes.' },
  { icon: Trash2, title: 'Garbage', text: 'Overflowing bins and waste buildup.' },
  { icon: Droplets, title: 'Water leakage', text: 'Leaks and damaged water infrastructure.' },
  { icon: Lightbulb, title: 'Streetlights', text: 'Broken or non-working streetlights.' },
  { icon: MapPinned, title: 'Waterlogging', text: 'Standing water in public areas.' },
  { icon: Construction, title: 'Public infrastructure', text: 'Damaged roads and public facilities.' },
];
const people = [
  { icon: Users, title: 'Everyday citizens', text: 'Report a concern when you notice it and follow its progress in your own account.' },
  { icon: Accessibility, title: 'More accessible reporting', text: 'Voice and text options help people who find typing difficult or prefer a familiar language.' },
  { icon: Building2, title: 'Civic teams', text: 'Organized locations, priorities and linked reports can help teams coordinate work.' },
];
const actions = [ 'Keep public spaces clean and use designated waste bins.', 'Report hazards with accurate details and photos taken safely.', 'Respect public property and conserve water.', 'Check for a similar report before submitting and share constructive feedback.' ];
const faq = [
  ['Can I report an issue without typing?', 'Yes. Voice Grievance lets you speak your concern in English, Hindi or Marathi, review the transcript and complete the report. A text alternative is available. Speech recognition depends on browser support and permissions.'],
  ['How do I check my complaint?', 'Sign in with your citizen account and open My Complaints. You can view progress, notifications and resolution evidence there.'],
  ['What happens when several people report the same issue?', 'The system suggests possible duplicate reports using available details such as category and location. Related reports can be linked to a single master work ticket.'],
  ['Does AI verify every problem automatically?', 'The current prototype provides preliminary rule-based suggestions. A trained AI model and independent authenticity checks are planned; suggestions are not proof of a real problem.'],
  ['Is CiviFix AI an official municipal service?', 'CiviFix AI is an independent academic civic technology project for Pune and Pimpri-Chinchwad. The current prototype stores records in the browser and does not send reports to a government authority. For urgent hazards, use the appropriate official reporting or emergency channel.'],
];

function Brand({ onClick }) {
  return <a href="#home" className="cl-brand" onClick={onClick} aria-label="CiviFix AI home">
    <span className="cl-logo"><MapPin size={25} strokeWidth={1.9}/></span>
    <span><strong>CiviFix <b>AI</b></strong><small>Smart Civic Services</small></span>
  </a>;
}
function Heading({ label, title, children, id }) {
  return <div className="cl-heading" data-reveal><span className="cl-eyebrow">{label}</span><h2 id={id}>{title}</h2>{children && <p>{children}</p>}</div>;
}
function Feature({ icon: Icon, title, text, tone = 'sage' }) {
  return <article className={`cl-feature cl-${tone}`} data-reveal><span className="cl-icon"><Icon size={25} strokeWidth={1.7}/></span><div><h3>{title}</h3><p>{text}</p></div></article>;
}

export default function App() {
  const { user } = useAuth();
  const [menu, setMenu] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const page = useRef(null);
  const menuButton = useRef(null);
  const dashboard = dashboardPath(user?.role);
  const citizen = user?.role === 'citizen';
  const report = citizen ? '/citizen/report' : user ? dashboard : '/login';
  const voice = citizen ? '/citizen/voice' : user ? dashboard : '/login';
  const complaints = citizen ? '/citizen/complaints' : user ? dashboard : '/login';
  const loginState = path => user ? undefined : { from: path };
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('cl-arrived'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    page.current?.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  // Keep the navigation indicator aligned with the visible landing-page section.
  useEffect(() => {
    let frame = 0;
    function updateSection() {
      frame = 0;
      const offset = (page.current?.querySelector('.cl-header')?.offsetHeight || 80) + 35;
      let active = 'home';
      for (const [id] of nav) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= offset) active = id;
      }
      setActiveSection(active);
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(updateSection);
    }
    updateSection();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    if (!menu) return;
    const close = e => { if (e.key === 'Escape') { setMenu(false); menuButton.current?.focus(); } };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menu]);

  return <div className="cl-page" ref={page}>
    <a className="cl-skip" href="#cl-main">Skip to content</a>
    <header className="cl-header">
      <div className="cl-shell cl-nav-shell">
        <Brand onClick={() => setMenu(false)}/>
        <button ref={menuButton} className="cl-menu-toggle" type="button" aria-label={menu ? 'Close navigation' : 'Open navigation'} aria-expanded={menu} aria-controls="cl-nav" onClick={() => setMenu(v => !v)}>{menu ? <X/> : <Menu/>}</button>
        <nav id="cl-nav" className={`cl-nav ${menu ? 'cl-nav-open' : ''}`} aria-label="Main navigation">
          <div className="cl-nav-links">{nav.map(([id,label]) => <a key={id} href={`#${id}`} aria-current={activeSection === id ? 'location' : undefined} onClick={() => { setActiveSection(id); setMenu(false); }}>{label}</a>)}</div>
          <div className="cl-nav-actions">
            {user ? <Link className="cl-button cl-primary" to={dashboard} onClick={() => setMenu(false)}>Open workspace <ArrowRight size={17}/></Link> : <><Link className="cl-button cl-outline" to="/login" onClick={() => setMenu(false)}>Sign in</Link><Link className="cl-button cl-primary" to="/register" onClick={() => setMenu(false)}>Sign up</Link></>}
          </div>
        </nav>
      </div>
    </header>
    <main id="cl-main" tabIndex={-1}>
      <section id="home" className="cl-hero">
        <div className="cl-shell cl-hero-grid">
          <div className="cl-hero-copy">
            
            <h1>Make your city better,<br className="cl-desktop-break"/> one report at a time.</h1>
            <p className="cl-hero-lead">Every report helps build a better community.</p>
            <p className="cl-hero-body">Report potholes, garbage, water leaks and other civic concerns with a photo, location or your voice. Follow your complaint from submission to resolution.</p>
            <div className="cl-buttons">
              <Link className="cl-button cl-accent" to={report} state={loginState('/citizen/report')}>{user && !citizen ? 'Open workspace' : 'Report an issue'} <ArrowRight size={19}/></Link>
              <a href="#how-it-works" className="cl-button cl-outline"><ListChecks size={19}/> How it works</a>
            </div>
            <div className="cl-trust"><span><ShieldCheck size={19}/> Citizen friendly</span><span><MapPinned size={19}/> Location based</span><span><Mic size={19}/> Voice enabled</span></div>
          </div>
          <div className="cl-hero-art"><img src={cityArt} alt="Illustration of a clean, green neighbourhood with a civic building, public road, trees and streetlights" width="872" height="437" fetchPriority="high"/></div>
        </div>
      </section>
      <div className="cl-shell cl-benefits" aria-label="Platform benefits">{benefits.map(item => <Feature key={item.title} {...item}/>)}</div>
      <section id="how-it-works" className="cl-section cl-shell">
        <Heading label="Simple, connected reporting" title="How it works" id="cl-workflow">From a concern in your neighbourhood to a verified resolution, in four clear steps.</Heading>
        <ol className="cl-steps" aria-labelledby="cl-workflow">{steps.map(({icon:Icon,title,text},i) => <li key={title} data-reveal><div className="cl-step-top"><span className="cl-step-icon"><Icon size={28} strokeWidth={1.7}/></span><span className="cl-step-number">0{i+1}</span></div><div className="cl-step-copy"><h3>{title}</h3><p>{text}</p></div>{i < steps.length-1 && <ArrowRight className="cl-step-arrow" size={19} aria-hidden="true"/>}</li>)}</ol>
      </section>
      <section id="voice-grievance" className="cl-section cl-voice-section">
        <div className="cl-shell cl-voice-grid">
          <div className="cl-voice-copy" data-reveal><span className="cl-eyebrow">CiviVoice · Inclusive reporting</span><h2>Your voice deserves to be heard.</h2><p>Not everyone is comfortable typing a complaint. Speak naturally in English, Hindi or Marathi, then review and edit the converted text before submitting your grievance.</p><div className="cl-language-list"><span>English</span><span lang="hi">हिंदी</span><span lang="mr">मराठी</span></div><ul className="cl-checks"><li><Check size={18}/> Capture or upload a photo of the issue.</li><li><Check size={18}/> Speak your concern and confirm the location.</li><li><Check size={18}/> Review your transcript and submit when ready.</li></ul><Link className="cl-button cl-primary" to={voice} state={loginState('/citizen/voice')}>{user && !citizen ? 'Open workspace' : 'Try Voice Grievance'} <ArrowRight size={18}/></Link><small className="cl-note">Microphone permission and a supported browser are required for speech recognition. You can always type instead.</small></div>
          <div className="cl-voice-demo" data-reveal aria-label="Illustrative voice reporting preview, not an active recording">
            <div className="cl-voice-demo-head"><span className="cl-icon"><Mic size={23}/></span><div><strong>Voice Grievance</strong><small>Example of a voice report</small></div><span className="cl-demo-label">Preview</span></div>
            <div className="cl-bubble cl-bubble-bot">Tell us what is happening in your area.</div>
            <div className="cl-bubble cl-bubble-user" lang="mr">आमच्या रस्त्यावर मोठा खड्डा पडला आहे.</div>
            <div className="cl-transcript"><span><MessageSquare size={17}/> Example transcript meaning</span><p>There is a large pothole on our road.</p><small>Confirm your location and review before submitting.</small></div>
            <div className="cl-mic-preview"><span className="cl-mic"><Mic size={27}/></span><div><strong>Speak in your language</strong><div className="cl-wave" aria-hidden="true">{[10,18,26,15,32,21,12,23,14,9].map((h,i)=><i key={i} style={{'--bar':`${h}px`,'--delay':`${i*90}ms`}}/>)}</div></div></div>
          </div>
        </div>
      </section>
      <section id="civic-issues" className="cl-section cl-shell">
        <Heading label="What you can report" title="Small issues deserve attention too.">A clear photograph and accurate location can make a civic report more useful.</Heading>
        <div className="cl-issue-grid">{issues.map(({icon:Icon,title,text})=><article className="cl-issue" key={title} data-reveal><span className="cl-icon"><Icon size={25} strokeWidth={1.7}/></span><h3>{title}</h3><p>{text}</p></article>)}</div>
        <div className="cl-center"><Link className="cl-button cl-outline" to={report} state={loginState('/citizen/report')}>{user && !citizen ? 'Open workspace' : 'Start a report'} <ArrowRight size={18}/></Link></div>
      </section>
      <section id="about" className="cl-section cl-community">
        <div className="cl-shell"><Heading label="Built for the community" title="A city that works for everyone.">CiviFix AI connects citizen concerns with an organized complaint-management workflow, making participation easier and progress more transparent.</Heading>
          <div className="cl-people-grid">{people.map(item=><Feature key={item.title} {...item}/>)}</div>
          <div className="cl-good-work" data-reveal><div><span className="cl-eyebrow"><HeartHandshake size={19}/> Be part of the change</span><h2>Good citizenship begins with small actions.</h2><p>A cleaner street, a safer road and a better neighbourhood start with everyday choices. Thank you for caring about the place we call home.</p></div><ul className="cl-checks">{actions.map(action=><li key={action}><CheckCircle2 size={20}/>{action}</li>)}</ul></div>
        </div>
      </section>
      <section className="cl-section cl-shell cl-faq-section" id="faq"><Heading label="Need a little help?" title="Frequently asked questions"/><div className="cl-faq">{faq.map(([q,a])=><details key={q} data-reveal><summary>{q}<ChevronDown size={20}/></summary><p>{a}</p></details>)}</div></section>
      <section className="cl-shell cl-final-wrap"><div className="cl-final" data-reveal><div><span className="cl-eyebrow">Every contribution counts</span><h2>Let's build a better city, together.</h2><p>Your concern could be the first step towards a safer neighbourhood.</p></div><div className="cl-buttons"><Link className="cl-button cl-accent" to={report} state={loginState('/citizen/report')}>{user && !citizen ? 'Open workspace' : 'Report an issue'}<ArrowRight size={18}/></Link>{(!user || citizen) && <Link className="cl-button cl-light-outline" to={complaints} state={loginState('/citizen/complaints')}>My complaints</Link>}</div></div></section>
    </main>
    <footer className="cl-footer"><div className="cl-shell"><div className="cl-footer-grid"><div><Brand/><p>Helping citizens and civic teams build cleaner, safer and more accessible communities.</p><span className="cl-footer-place"><MapPin size={17}/> Pune , Maharashtra</span></div><div><h3>Explore</h3><a href="#how-it-works">How it works</a><a href="#civic-issues">Civic issues</a><a href="#about">Our purpose</a></div><div><h3>Citizen services</h3><Link to={report} state={loginState('/citizen/report')}>Report an issue</Link><Link to={voice} state={loginState('/citizen/voice')}>Voice Grievance</Link><Link to={complaints} state={loginState('/citizen/complaints')}>{user && !citizen ? 'My workspace' : 'My complaints'}</Link></div><div><h3>Support</h3><a href="#faq">FAQs</a><Link to="/contact">Contact & help</Link><Link to="/about">About CiviFix</Link></div></div><div className="cl-footer-bottom"><span>© {new Date().getFullYear()} CiviFix AI</span><span>Independent academic civic technology project · Not an official municipal service</span></div></div></footer>
  </div>;
}