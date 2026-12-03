
import { useEffect, useState } from 'react';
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

import AdminComplaints from '../admin/AdminComplaints.jsx';


// ==================== STATUS AND PRIORITY ====================

const STATUSES = [
  'Submitted',
  'Assigned',
  'In progress',
  'Awaiting approval',
  'Returned',
  'Resolved',
  'Closed',
  'Rejected'
];

const PRIORITIES = [
  'Critical',
  'High',
  'Medium',
  'Low'
];

const PRIORITY_RANK = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1
};


// ==================== ROLE SELECTION ====================

export default function MyComplaints(props) {

  const { user } = useAuth();

  if (!user) return null;

  // Admin backend integration
  if (user.role === 'admin') {
    return (
      <AdminComplaints key={user.id} />
    );
  }

  // Citizen and Officer complaints
  return (
    <ExistingMyComplaints
      key={`${user.id}:${props.mode || 'all'}`}
      {...props}
      user={user}
    />
  );
}


// ==================== CITIZEN AND OFFICER ====================

function ExistingMyComplaints({
  mode = 'all',
  user
}) {

  const isCitizen = user.role === 'citizen';

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(isCitizen);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);


  // ==================== FETCH CITIZEN COMPLAINTS ====================

  useEffect(() => {

    if (!isCitizen) return;

    let active = true;
    let requestNumber = 0;

    async function loadComplaints() {

      const currentRequest = ++requestNumber;

      setLoading(true);
      setError('');

      try {

        const data = await getMyComplaints();

        if (!Array.isArray(data)) {
          throw new Error('Invalid complaints response.');
        }

        if (
          active &&
          currentRequest === requestNumber
        ) {
          setComplaints(data);
        }

      } catch (e) {

        if (
          active &&
          currentRequest === requestNumber
        ) {
          setComplaints([]);

          setError(
            e.message ||
            'Unable to retrieve complaints.'
          );
        }

      } finally {

        if (
          active &&
          currentRequest === requestNumber
        ) {
          setLoading(false);
        }

      }

    }

    loadComplaints();

    window.addEventListener(
      'focus',
      loadComplaints
    );

    return () => {

      active = false;

      window.removeEventListener(
        'focus',
        loadComplaints
      );

    };

  }, [isCitizen, user.id, reload]);


  // ==================== COMPLAINT DATA SOURCE ====================

  let reports = isCitizen
    ? complaints
    : visibleReports(user);


  // Officer evidence approval
  if (mode === 'approvals') {

    reports = reports.filter(
      c => c.status === 'Awaiting approval'
    );

  }


  // Officer escalated complaints
  if (mode === 'escalations') {

    reports = reports.filter(overdue);

  }


  // ==================== SEARCH AND FILTERS ====================

  const search = query.trim().toLowerCase();

  const list = reports

    .filter(report => {

      const c = isCitizen
        ? report
        : effectiveReport(report);

      const searchableText = `
        ${c.category || ''}
        ${c.address || ''}
        ${c.description || ''}
        ${c.id || ''}
        ${c.department || ''}
      `.toLowerCase();

      return (

        (!status || c.status === status) &&

        (!priority || c.priority === priority) &&

        searchableText.includes(search)

      );

    })

    .sort((a, b) => {

      if (isCitizen) {

        return (
          (Date.parse(b.createdAt) || 0) -
          (Date.parse(a.createdAt) || 0)
        );

      }

      return (

        (PRIORITY_RANK[b.priority] || 0) -

        (PRIORITY_RANK[a.priority] || 0)

      );

    });


  // ==================== PAGE TITLE ====================

  const title =

    mode === 'approvals'
      ? 'Review evidence'

      : mode === 'escalations'
        ? 'Escalated issues'

        : isCitizen
          ? 'My complaints'
          : 'Manage complaints';


  // ==================== USER INTERFACE ====================

  return (

    <>

      {/* Page heading */}

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          COMPLAINT WORKSPACE
        </span>

        <h1>{title}</h1>

        <p>
          Review reported issues and their
          current progress.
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


      {/* Search and filters */}

      <div className="cf-panel c2-filter cf-form">

        <label>

          Search

          <input
            value={query}
            onChange={e =>
              setQuery(e.target.value)
            }
            placeholder="Category, location or complaint ID"
          />

        </label>


        <label>

          Status

          <select
            value={status}
            onChange={e =>
              setStatus(e.target.value)
            }
          >

            <option value="">
              All statuses
            </option>

            {STATUSES.map(s => (

              <option
                key={s}
                value={s}
              >
                {s}
              </option>

            ))}

          </select>

        </label>


        <label>

          Priority

          <select
            value={priority}
            onChange={e =>
              setPriority(e.target.value)
            }
          >

            <option value="">
              All priorities
            </option>

            {PRIORITIES.map(p => (

              <option
                key={p}
                value={p}
              >
                {p}
              </option>

            ))}

          </select>

        </label>

      </div>


      {/* Loading state */}

      {loading ? (

        <div className="cf-panel c2-empty">

          <h2>Loading complaints...</h2>

          <p>
            Retrieving complaint records.
          </p>

        </div>

      ) : error ? (

        /* Error state */

        <div className="cf-panel c2-empty">

          <h2>Unable to load complaints</h2>

          <p
            className="cf-error"
            role="alert"
          >
            {error}
          </p>

          <button
            className="cf-button"
            onClick={() =>
              setReload(n => n + 1)
            }
          >
            Retry
          </button>

        </div>

      ) : (

        <>

          {/* Complaint count */}

          <p className="cf-muted">
            {list.length} complaint(s)
          </p>


          {/* Complaint cards */}

          {list.length ? (

            <div className="c2-ticket-grid">

              {list.map(report => (

                <ComplaintCard
                  key={report.id}
                  report={report}
                  role={user.role}
                />

              ))}

            </div>

          ) : (

            /* Empty state */

            <div className="cf-panel c2-empty">

              <h2>No matching complaints</h2>

              <p>
                New reports or matching results
                will appear here.
              </p>

            </div>

          )}

        </>

      )}

    </>

  );

}
