
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

import {
  getCitizenNotifications,
  markCitizenNotificationRead,
  markAllCitizenNotificationsRead
} from '../../services/citizenService.js';

import {
  notificationsFor,
  readNotifications,
  markNotifications
} from '../../services/complaintService.js';

export default function Notifications() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <NotificationPage
      key={user.id}
      user={user}
    />
  );
}

function NotificationPage({ user }) {
  const isCitizen = user.role === 'citizen';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function loadNotifications() {
    setLoading(true);
    setError('');

    try {
      if (isCitizen) {
        const data = await getCitizenNotifications();

        if (!Array.isArray(data)) {
          throw new Error('Invalid notification response.');
        }

        setItems(data);
      } else {
        const seen = readNotifications(user);

        setItems(
          notificationsFor(user).map(item => ({
            ...item,
            title: `${item.category} · ${item.status}`,
            message: item.note,
            createdAt: item.at,
            isRead: seen.includes(item.id)
          }))
        );
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, [user.id, user.role]);

  async function mark(ids) {
    if (busy || !ids.length) return;

    setBusy(true);
    setError('');

    try {
      if (isCitizen) {
        if (ids.length === 1) {
          await markCitizenNotificationRead(ids[0]);
        } else {
          await markAllCitizenNotificationsRead(ids);
        }
      } else {
        markNotifications(user, ids);
      }

      setItems(previous =>
        previous.map(item =>
          ids.includes(item.id)
            ? { ...item, isRead: true }
            : item
        )
      );
    } catch (e) {
      const message = e.message;
      await loadNotifications();
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  const unread = items.filter(
    item => !item.isRead
  );

  return (
    <>
      <div className="cf-page-heading">
        <h1>Notifications</h1>

        <p>
          Stay up to date with complaint activity.
        </p>

        <p>
          {items.length} notifications ·
          {' '}{unread.length} unread
        </p>
      </div>

      <button
        className="c2-outline"
        disabled={busy || loading || !unread.length}
        onClick={() =>
          mark(unread.map(item => item.id))
        }
      >
        {busy ? 'Updating...' : 'Mark all as read'}
      </button>

      {error && (
        <>
          <p className="cf-error">{error}</p>

          <button
            className="c2-outline"
            onClick={loadNotifications}
            disabled={busy || loading}
          >
            Retry
          </button>
        </>
      )}

      <section className="cf-panel c2-stack">

        {loading ? (
          <p>Loading notifications...</p>
        ) : items.length ? (

          items.map(item => (

            <article
              key={item.id}
              className={`c2-notification ${
                item.isRead ? '' : 'unread'
              }`}
            >

              <Bell size={21} />

              <div>

                <strong>{item.title}</strong>

                <p>{item.message}</p>

                <small>
                  {new Date(
                    item.createdAt
                  ).toLocaleString()}
                </small>

                <div className="c2-actions">

                  {item.complaintId && (

                    <Link
                      to={`/${user.role}/complaints/${encodeURIComponent(item.complaintId)}`}
                      onClick={() => {
                        if (!item.isRead) {
                          mark([item.id]);
                        }
                      }}
                    >
                      View complaint
                    </Link>

                  )}

                  {!item.isRead && (

                    <button
                      className="c2-link"
                      disabled={busy}
                      onClick={() => mark([item.id])}
                    >
                      Mark read
                    </button>

                  )}

                </div>

              </div>

            </article>

          ))

        ) : (
          <p>
            {error
              ? 'Unable to load notifications.'
              : 'No notifications yet.'}
          </p>
        )}

      </section>
    </>
  );
}
