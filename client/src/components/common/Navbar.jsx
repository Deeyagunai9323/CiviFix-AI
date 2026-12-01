import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { MapPin, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { dashboardPath } from '../../services/authService';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  return (
    <header className="cf-navbar" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
      <div className="cf-navbar-inner">
        <Link className="cf-brand civic-public-brand" to="/" onClick={() => setOpen(false)} aria-label="CiviFix AI home">
          <span className="civic-public-logo"><MapPin size={25} strokeWidth={1.9} /></span>
          <span><strong>CiviFix <b>AI</b></strong><small>Smart Civic Services</small></span>
        </Link>
        <button type="button" className="cf-icon-button cf-nav-toggle" onClick={() => setOpen(!open)} aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="cf-public-nav">{open ? <X /> : <Menu />}</button>
        <nav id="cf-public-nav" className={`cf-public-nav ${open ? 'is-open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end onClick={() => setOpen(false)}>Home</NavLink>
          <NavLink to="/about" onClick={() => setOpen(false)}>About</NavLink>
          <NavLink to="/contact" onClick={() => setOpen(false)}>Contact</NavLink>
          {user ? <Link className="cf-button" to={dashboardPath(user.role)} onClick={() => setOpen(false)}>Open workspace</Link> : <>
            <NavLink className="cf-nav-signin" to="/login" onClick={() => setOpen(false)}>Sign in</NavLink>
            <NavLink className="cf-button" to="/register" onClick={() => setOpen(false)}>Sign up</NavLink>
          </>}
        </nav>
      </div>
    </header>
  );
}