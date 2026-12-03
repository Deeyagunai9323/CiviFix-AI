import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import BackNav from './BackNav';
import '../../styles/public-auth-ui.css';

export default function PublicLayout({ children }) {
  const location = useLocation();
  const authPage = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password'
].includes(location.pathname);
  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname, location.hash]);
  return (
    <div className={`cf-site civic-public${authPage ? ' civic-public--auth' : ''}`}>
      <Navbar />
      <main className="cf-public-main" id="public-content">
        <div className="cf-public-frame">
          {location.pathname !== '/' && <BackNav fallback={location.pathname === '/forgot-password' ? '/login' : '/'} />}
          <div key={location.key} className="cf-public-page cf-page-enter">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}