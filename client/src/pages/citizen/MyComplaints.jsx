
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import {
  visibleReports,
  effectiveReport,
  overdue
} from '../../services/complaintService.js';

import {
  getMyComplaints
} from '../../services/citizenService.js';

import ComplaintCard from '../../components/citizen/ComplaintCard';

export default function MyComplaints({ mode = 'all' }) {

  const { user } = useAuth();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');

  const [serverReports, setServerReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  const isCitizen = user?.role === 'citizen';

  // Retrieve actual Citizen complaints
  useEffect(() => {

    if (!isCitizen) return;

    let active = true;

    setLoading(true);
    setError('');

    async function loadComplaints() {

      try {

        const data = await getMyComplaints();

        if (!Array.isArray(data)) {
          throw new Error('Invalid complaint response.');
        }

        if (active) {
          setServerReports(data);
        }

      } catch (e) {

        if (active) {
          setError(e.message || 'Unable to load complaints.');
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadComplaints();

    return () => {
      active = false;
    };

  }, [isCitizen, user?.id, reload]);

  if (!user) return null;

  // Citizen uses backend, other roles remain unchanged
  let reports = isCitizen
    ? serverReports
    : visibleReports(user);

  if (mode === 'approvals') {
    reports = reports.filter(
      c => c.status === 'Awaiting approval'
    );
  }

  if (mode === 'escalations') {
    reports = reports.filter(overdue);
  }

  const priorities = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1
  };

  const list = reports.filter(r => {

    const c = isCitizen
      ? r
      : effectiveReport(r);

    return (
      (!status || c.status === status) &&
      (!priority || c.priority === priority) &&
      `${c.category} ${c.address} ${c.description} ${c.id}`
        .toLowerCase()
        .includes(query.toLowerCase())
    );

  }).sort((a, b) =>

    isCitizen

      ? Date.parse(b.createdAt) -
        Date.parse(a.createdAt)

      : (priorities[b.priority] || 0) -
        (priorities[a.priority] || 0)

  );

  return (
    <>

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          COMPLAINT WORKSPACE
        </span>

        <h1>
          {mode === 'approvals'
            ? 'Review evidence'
            : mode === 'escalations'
              ? 'Escalated issues'
              : isCitizen
                ? 'My complaints'
                : 'Manage complaints'}
        </h1>

        <p>
          Review reported issues and their current progress.
        </p>

        {isCitizen && (
          <Link
            className="cf-button"
            to="/citizen/report"
          >
            Report an issue
          </Link>
        )}

      </div>

      <div className="cf-panel c2-filter cf-form">

        <label>
          Search

          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Category, location or complaint ID"
          />

        </label>

        <label>
          Status

          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
          >

            <option value="">All statuses</option>

            {[
              'Submitted',
              'Assigned',
              'In progress',
              'Awaiting approval',
              'Returned',
              'Resolved',
              'Closed',
              'Rejected'
            ].map(s => (
              <option key={s}>{s}</option>
            ))}

          </select>

        </label>

        <label>
          Priority

          <select
            value={priority}
            onChange={e => setPriority(e.target.value)}
          >

            <option value="">All priorities</option>

            {[
              'Critical',
              'High',
              'Medium',
              'Low'
            ].map(p => (
              <option key={p}>{p}</option>
            ))}

          </select>

        </label>

      </div>

      {isCitizen && loading ? (

        <div className="cf-panel c2-empty">
          <p>Loading your complaints...</p>
        </div>

      ) : isCitizen && error ? (

        <div className="cf-panel c2-empty">

          <p className="cf-error" role="alert">
            {error}
          </p>

          <button
            className="cf-button"
            onClick={() => setReload(n => n + 1)}
          >
            Retry
          </button>

        </div>

      ) : (

        <>

          <p className="cf-muted">
            {list.length} complaint(s)
          </p>

          {list.length ? (

            <div className="c2-ticket-grid">

              {list.map(r => (

                <ComplaintCard
                  key={r.id}
                  report={r}
                  role={user.role}
                />

              ))}

            </div>

          ) : (

            <div className="cf-panel c2-empty">

              <h2>No matching complaints</h2>

              <p>
                New reports or matching results will appear here.
              </p>

            </div>

          )}

        </>

      )}

    </>
  );
}
