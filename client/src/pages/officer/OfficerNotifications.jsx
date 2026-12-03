
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Bell,
  BellRing,
  CheckCheck,
  RefreshCw,
  ArrowRight,
  AlertTriangle
} from "lucide-react";

import {
  getOfficerNotifications,
  markOfficerNotificationRead
} from "../../services/officerNotificationService.js";

export default function OfficerNotifications() {

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);

  // ==================== LOAD NOTIFICATIONS ====================

  useEffect(() => {

    let active = true;

    async function loadNotifications() {

      setLoading(true);
      setError("");

      try {

        const data = await getOfficerNotifications();

        if (!Array.isArray(data)) {
          throw new Error("Invalid notification response.");
        }

        if (active) {
          setItems(data);
        }

      } catch (err) {

        if (active) {
          setError(
            err.message || "Unable to load notifications."
          );
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadNotifications();

    return () => {
      active = false;
    };

  }, [reload]);

  // ==================== NOTIFICATION COUNTS ====================

  const unread = items.filter(
    item => !item.isRead
  );

  const read = items.filter(
    item => Boolean(item.isRead)
  );

  const visibleItems = items.filter(item => {

    if (filter === "unread") return !item.isRead;

    if (filter === "read") return Boolean(item.isRead);

    return true;

  });

  // ==================== MARK NOTIFICATIONS AS READ ====================

  async function markRead(ids) {

    if (busy || loading || !ids.length) return;

    setBusy(true);
    setError("");
    setMessage("");

    let failed = 0;
    let completed = 0;

    try {

      for (const id of [...new Set(ids)]) {

        try {

          await markOfficerNotificationRead(id);

          setItems(previous =>
            previous.map(item =>
              item.id === id
                ? { ...item, isRead: true }
                : item
            )
          );

          completed++;

        } catch {

          failed++;

        }

      }

      if (failed) {

        setError(
          `${completed} marked as read. ${failed} could not be updated. Please retry.`
        );

      } else {

        setMessage(
          ids.length === 1
            ? "Notification marked as read."
            : "All displayed notifications marked as read."
        );

      }

    } finally {

      setBusy(false);

    }

  }

  // ==================== USER INTERFACE ====================

  return (

    <div className="cf-page-enter c2-stack">

      {/* PAGE HEADING */}

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          OFFICER / ACTIVITY CENTRE
        </span>

        <h1>Notifications</h1>

        <p className="cf-muted">
          Stay informed about complaint activity,
          administrator updates and repair reviews.
        </p>

      </div>

      {/* SUMMARY CARDS */}

      <div className="cf-stat-grid">

        <article className="cf-panel cf-stat">

          <Bell size={25} />

          <span>Recent notifications</span>

          <strong>{loading ? "—" : items.length}</strong>

        </article>

        <article className="cf-panel cf-stat">

          <BellRing size={25} />

          <span>Unread</span>

          <strong>{loading ? "—" : unread.length}</strong>

        </article>

        <article className="cf-panel cf-stat">

          <CheckCheck size={25} />

          <span>Read</span>

          <strong>{loading ? "—" : read.length}</strong>

        </article>

      </div>

      {/* FILTER AND ACTIONS */}

      <section className="cf-panel cf-form">

        <label>

          Notification filter

          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            disabled={busy}
          >

            <option value="all">
              All notifications
            </option>

            <option value="unread">
              Unread notifications
            </option>

            <option value="read">
              Read notifications
            </option>

          </select>

        </label>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px"
          }}
        >

          <button
            type="button"
            className="cf-button"
            disabled={busy || loading}
            onClick={() => setReload(n => n + 1)}
          >

            <RefreshCw size={17} />

            Refresh

          </button>

          <button
            type="button"
            className="c2-outline"
            disabled={
              busy ||
              loading ||
              !unread.length
            }
            onClick={() =>
              markRead(unread.map(item => item.id))
            }
          >

            <CheckCheck size={17} />

            {busy
              ? "Updating..."
              : "Mark all as read"}

          </button>

        </div>

      </section>

      {/* SUCCESS AND ERROR MESSAGES */}

      {message && (

        <p className="cf-success" role="status">
          {message}
        </p>

      )}

      {error && (

        <p className="cf-error" role="alert">

          <AlertTriangle size={17} />

          {" "}{error}

        </p>

      )}

      {/* NOTIFICATION LIST */}

      <section className="cf-panel c2-stack">

        {loading ? (

          <p role="status">
            Loading notifications...
          </p>

        ) : visibleItems.length > 0 ? (

          visibleItems.map(item => (

            <article
              key={item.id}
              className={`c2-notification ${
                item.isRead ? "" : "unread"
              }`}
            >

              {item.isRead
                ? <Bell size={23} />
                : <BellRing size={23} />}

              <div style={{ overflowWrap: "anywhere" }}>

                <strong>{item.title}</strong>

                {!item.isRead && (

                  <span
                    style={{
                      marginLeft: "10px",
                      color: "#305C64",
                      fontSize: "12px",
                      fontWeight: "bold"
                    }}
                  >

                    NEW

                  </span>

                )}

                <p>{item.message}</p>

                <small>

                  {item.createdAt
                    ? new Date(item.createdAt)
                        .toLocaleString("en-IN")
                    : ""}

                </small>

                <div className="c2-actions">

                  {item.complaintId && (

                    <Link
                      to={`/officer/complaints/${encodeURIComponent(
                        item.complaintId
                      )}`}
                    >

                      View complaint

                      <ArrowRight size={15} />

                    </Link>

                  )}

                  {!item.isRead && (

                    <button
                      type="button"
                      className="c2-link"
                      disabled={busy}
                      onClick={() =>
                        markRead([item.id])
                      }
                    >

                      Mark as read

                    </button>

                  )}

                </div>

              </div>

            </article>

          ))

        ) : (

          <div className="cf-empty">

            <Bell size={38} />

            <h2>

              {error
                ? "Unable to load notifications"
                : "No notifications found"}

            </h2>

            <p className="cf-muted">

              {error
                ? "Refresh the page to try again."
                : "New municipal activity updates will appear here."}

            </p>

          </div>

        )}

      </section>

    </div>

  );

}
