import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ShieldCheck, Menu, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { dashboardPath } from "../../services/authService";
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  return <header className="cf-navbar"><div className="cf-navbar-inner">
    <Link className="cf-brand" to="/" onClick={() => setOpen(false)}><ShieldCheck size={29} /> CiviFix <b>AI</b></Link>
    <button className="cf-icon-button cf-nav-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="cf-public-nav">{open ? <X /> : <Menu />}</button>
    <nav id="cf-public-nav" className={`cf-public-nav ${open ? "is-open" : ""}`} aria-label="Main navigation">
      <NavLink to="/" end onClick={() => setOpen(false)}>Home</NavLink><NavLink to="/about" onClick={() => setOpen(false)}>About</NavLink><NavLink to="/contact" onClick={() => setOpen(false)}>Contact</NavLink>
      {user ? <Link className="cf-button" to={dashboardPath(user.role)} onClick={() => setOpen(false)}>Dashboard</Link> : <><Link className="cf-nav-signin" to="/login" onClick={() => setOpen(false)}>Sign in</Link><Link className="cf-button" to="/register" onClick={() => setOpen(false)}>Create account</Link></>}
    </nav>
  </div></header>;
}
