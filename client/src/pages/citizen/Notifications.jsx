import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { notificationsFor, readNotifications, markNotifications } from '../../services/complaintService.js';
export default function Notifications() {
  const {
    user
  } = useAuth();
  const [seen, setSeen] = useState(() => readNotifications(user));
  const [error, setError] = useState('');
  const items = notificationsFor(user);
  function mark(ids) {
    try {
      markNotifications(user, ids);
      setSeen(readNotifications(user));
    } catch (e) {
      setError(e.message);
    }
  }
  return <><div className="cf-page-heading"><h1>Notifications</h1><p>Stay up to date with complaint activity.</p></div><button className="c2-outline" onClick={() => mark(items.map(e => e.id))}>Mark all as read</button>{error && <p className="cf-error">{error}</p>}<section className="cf-panel c2-stack">{items.length ? items.map(e => <article key={e.id} className={`c2-notification ${seen.includes(e.id) ? '' : 'unread'}`}><Bell size={21} /><div><strong>{e.category} · {e.status}</strong><p>{e.note}</p><small>{new Date(e.at).toLocaleString()}</small><div className="c2-actions"><Link to={`/${user.role}/complaints/${e.complaintId}`} onClick={() => mark([e.id])}>View complaint</Link>{!seen.includes(e.id) && <button className="c2-link" onClick={() => mark([e.id])}>Mark read</button>}</div></div></article>) : <p>No notifications yet.</p>}</section></>;
}
