import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import BackNav from './BackNav';
export default function PublicLayout({ children }) {
  const location=useLocation();
  return <div className="cf-site"><Navbar/><main className="cf-public-main"><div className="cf-public-frame">{location.pathname!=='/' && <BackNav fallback={location.pathname==='/forgot-password'?'/login':'/'}/>}<div key={location.key} className="cf-public-page cf-page-enter">{children}</div></div></main><Footer/></div>;
}
