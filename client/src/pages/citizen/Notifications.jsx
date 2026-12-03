
import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

import {
  getCitizenNotifications,
  markCitizenNotificationRead,
  markAllCitizenNotificationsRead
} from '../../services/citizenService.js';

import {
  getAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead
} from '../../services/adminService.js';

import {
  notificationsFor,
  readNotifications,
  markNotifications
} from '../../services/complaintService.js';


// ==================== ROLE SELECTION ====================

export default function Notifications() {

  const { user } = useAuth();

  if (!user) return null;

  return (
    <NotificationPage
      key={`${user.id}:${user.role}`}
      user={user}
    />
  );

}


// ==================== NOTIFICATIONS PAGE ====================

function NotificationPage({ user }) {

  const isCitizen = user.role === 'citizen';
  const isAdmin = user.role === 'admin';

  const usesBackend = isCitizen || isAdmin;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const busyRef = useRef(false);
  const requestRef = useRef(0);
  const mountedRef = useRef(false);


  // ==================== LOAD NOTIFICATIONS ====================

  const loadNotifications = useCallback(async (
    showLoading = true
  ) => {

    const request = ++requestRef.current;

    if (showLoading) {
      setLoading(true);
    }

    setError('');

    try {

      let data;

      // Citizen backend notifications

      if (isCitizen) {

        data = await getCitizenNotifications();

      }

      // Admin backend notifications

      else if (isAdmin) {

        data = await getAdminNotifications();

      }

      // Existing Officer functionality

      else {

        const seen = readNotifications(user);

        data = notificationsFor(user).map(item => ({

          ...item,

          title: `${item.category} · ${item.status}`,

          message: item.note,

          createdAt: item.at,

          isRead: seen.includes(item.id)

        }));

      }


      // Validate API response

      if (!Array.isArray(data)) {

        throw new Error(
          'Invalid notification response.'
        );

      }


      if (
        mountedRef.current &&
        request === requestRef.current
      ) {

        setItems(data);

      }

    } catch (e) {

      if (
        mountedRef.current &&
        request === requestRef.current
      ) {

        setError(
          e.message ||
          'Unable to retrieve notifications.'
        );

      }

    } finally {

      if (
        mountedRef.current &&
        request === requestRef.current
      ) {

        setLoading(false);

      }

    }

  }, [isCitizen, isAdmin, user]);


  // ==================== AUTOMATIC REFRESH ====================

  useEffect(() => {

    mountedRef.current = true;

    loadNotifications();

    function refreshNotifications() {

      if (!busyRef.current) {

        loadNotifications(false);

      }

    }

    window.addEventListener(
      'focus',
      refreshNotifications
    );

    const interval = usesBackend

      ? setInterval(
          refreshNotifications,
          30000
        )

      : null;


    return () => {

      mountedRef.current = false;

      requestRef.current++;

      if (interval !== null) {

        clearInterval(interval);

      }

      window.removeEventListener(
        'focus',
        refreshNotifications
      );

    };

  }, [loadNotifications, usesBackend]);


  // ==================== MARK NOTIFICATIONS AS READ ====================

  async function mark(ids) {

    if (
      busyRef.current ||
      !ids.length
    ) return;

    busyRef.current = true;

    requestRef.current++;

    setBusy(true);
    setError('');

    try {

      // Citizen notification APIs

      if (isCitizen) {

        if (ids.length === 1) {

          await markCitizenNotificationRead(
            ids[0]
          );

        } else {

          await markAllCitizenNotificationsRead(
            ids
          );

        }

      }

      // Admin notification APIs

      else if (isAdmin) {

        if (ids.length === 1) {

          await markAdminNotificationRead(
            ids[0]
          );

        } else {

          await markAllAdminNotificationsRead(
            ids
          );

        }

      }

      // Existing Officer localStorage functionality

      else {

        markNotifications(user, ids);

      }


      if (mountedRef.current) {

        setItems(previous =>

          previous.map(item =>

            ids.includes(item.id)

              ? {
                  ...item,
                  isRead: true
                }

              : item

          )

        );

      }


      // Refresh header and sidebar counts

      if (usesBackend) {

        window.dispatchEvent(
          new Event('civifix:notifications')
        );

      }

    } catch (e) {

      const message =
        e.message ||
        'Unable to update notifications.';

      if (mountedRef.current) {

        // Reload actual database status in case
        // some notifications were already updated.

        await loadNotifications(false);

        if (mountedRef.current) {

          setError(message);

        }

      }

      if (usesBackend) {

        window.dispatchEvent(
          new Event('civifix:notifications')
        );

      }

    } finally {

      busyRef.current = false;

      if (mountedRef.current) {

        setBusy(false);

      }

    }

  }


  // ==================== UNREAD COUNT ====================

  const unread = items.filter(
    item => !item.isRead
  );


  // ==================== USER INTERFACE ====================

  return (

    <>

      <div className="cf-page-heading">

        <h1>Notifications</h1>

        <p>
          Stay up to date with complaint activity.
        </p>

        <p>

          {loading

            ? 'Loading notification count...'

            : `${items.length} notifications · ${unread.length} unread`}

        </p>

      </div>


      {/* Notification actions */}

      <div className="c2-actions">

        <button

          className="c2-outline"

          disabled={
            busy ||
            loading ||
            !unread.length
          }

          onClick={() =>

            mark(
              unread.map(item => item.id)
            )

          }

        >

          {busy

            ? 'Updating...'

            : 'Mark all as read'}

        </button>


        <button

          className="c2-outline"

          disabled={busy || loading}

          onClick={() => loadNotifications()}

        >

          Refresh notifications

        </button>

      </div>


      {/* Error handling */}

      {error && (

        <>

          <p
            className="cf-error"
            role="alert"
          >

            {error}

          </p>

          <button

            className="c2-outline"

            onClick={() => loadNotifications()}

            disabled={busy || loading}

          >

            Retry

          </button>

        </>

      )}


      {/* Notification listing */}

      <section className="cf-panel c2-stack">

        {loading ? (

          <p role="status">

            Loading notifications...

          </p>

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

                <strong>

                  {item.title}

                </strong>

                <p>

                  {item.message}

                </p>

                <small>

                  {item.createdAt

                    ? new Date(
                        item.createdAt
                      ).toLocaleString()

                    : 'Date unavailable'}

                </small>


                <div className="c2-actions">

                  {item.complaintId && (

                    <Link

                      to={`/${user.role}/complaints/${encodeURIComponent(item.complaintId)}`}

                      onClick={() => {

                        if (
                          !item.isRead &&
                          !busyRef.current
                        ) {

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

                      disabled={busy || loading}

                      onClick={() =>
                        mark([item.id])
                      }

                    >

                      Mark read

                    </button>

                  )}

                </div>

              </div>

            </article>

          ))

        ) : (

          <div className="c2-empty">

            <Bell size={36} />

            <h2>

              {error

                ? 'Unable to load notifications'

                : 'No notifications yet'}

            </h2>

            <p>

              {error

                ? 'Retry to retrieve your notifications.'

                : 'New complaint updates and notifications will appear here.'}

            </p>

          </div>

        )}

      </section>

      {usesBackend && items.length === 200 && (

        <p className="cf-muted">

          Showing up to 200 notifications returned
          by the server.

        </p>

      )}

    </>

  );

}
