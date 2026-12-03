import { AdminComplaintDetails } from '../admin/AdminComplaints.jsx';
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import {
  visibleReports,
  effectiveReport,
  allReports,
  updateComplaint,
  priorities,
  closed
} from '../../services/complaintService.js';

import {
  getComplaintDetails,
  getComplaintHistory
} from '../../services/citizenService.js';

import {
  KEYS,
  readList
} from '../../services/storageService.js';

import StatusBadge from '../../components/common/StatusBadge';
import StatusTimeline from '../../components/citizen/StatusTimeline';
import EvidencePicker from '../../components/common/EvidencePicker';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';


// ==================== ROLE SELECTION ====================

export default function ComplaintDetails() {

  const { user } = useAuth();
  const { id } = useParams();

  if (!user) return null;

  if (user.role === 'citizen') {
    return (
      <CitizenDetails key={`${user.id}:${id}`} />
    );
  }

  if (user.role === 'admin') {
    return <AdminComplaintDetails key={`${user.id}:${id}`} />;
  }

  return <ExistingComplaintDetails />;
}


// ==================== CITIZEN BACKEND INTEGRATION ====================

function CitizenDetails() {

  const { id } = useParams();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [photo, setPhoto] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [reload, setReload] = useState(0);


  // Fetch actual complaint details from backend
  useEffect(() => {

    let active = true;

    setLoading(true);
    setError('');
    setHistoryError('');
    setComplaint(null);
    setHistory([]);

    async function loadComplaint() {

      try {

        const data = await getComplaintDetails(id);

        if (!data?.id) {
          throw new Error('Complaint not found.');
        }

        if (active) {
          setComplaint(data);
        }

        // Fetch progress timeline
        try {

          const timeline = await getComplaintHistory(id);

          if (!Array.isArray(timeline)) {
            throw new Error('Invalid timeline response.');
          }

          if (active) {
            setHistory(timeline);
          }

        } catch (e) {

          if (active) {
            setHistoryError(e.message);
          }

        }

      } catch (e) {

        if (active) {
          setError(
            e.message || 'Unable to load complaint.'
          );
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }
    }

    loadComplaint();

    return () => {
      active = false;
    };

  }, [id, user.id, reload]);


  // Fetch secure photograph from backend
  useEffect(() => {

    let active = true;
    let objectUrl;

    const controller = new AbortController();

    setPhoto('');
    setPhotoError('');

    if (!complaint?.photoId) return;

    async function loadPhoto() {

      try {

        const token = localStorage.getItem('token');

        if (!token) {
          throw new Error('Please sign in again.');
        }

        const response = await fetch(
          `${API_BASE_URL}/media/${encodeURIComponent(complaint.photoId)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        if (!response.ok) {
          throw new Error('Unable to load photograph.');
        }

        const blob = await response.blob();

        if (!blob.type.startsWith('image/')) {
          throw new Error('Invalid image response.');
        }

        if (!active) return;

        objectUrl = URL.createObjectURL(blob);

        setPhoto(objectUrl);

      } catch (e) {

        if (active && e.name !== 'AbortError') {
          setPhotoError(e.message);
        }

      }
    }

    loadPhoto();

    return () => {

      active = false;

      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }

    };

  }, [complaint?.photoId, user.id]);


  // Loading state
  if (loading) {

    return (
      <div className="cf-panel c2-empty">
        <h2>Loading complaint details...</h2>
      </div>
    );

  }


  // Error state
  if (error || !complaint) {

    return (

      <div className="cf-panel c2-empty">

        <h2>Unable to load complaint</h2>

        <p className="cf-error" role="alert">
          {error || 'Complaint not found.'}
        </p>

        <button
          className="cf-button"
          onClick={() => setReload(n => n + 1)}
        >
          Retry
        </button>

        <Link
          className="c2-link"
          to="/citizen/complaints"
        >
          Return to complaints
        </Link>

      </div>

    );

  }

  const c = complaint;

  return (

    <>

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          COMPLAINT DETAILS
        </span>

        <h1>{c.category}</h1>

        <p className="c2-id">{c.id}</p>

        <div className="c2-actions">

          <StatusBadge value={c.status} />

          <StatusBadge value={c.priority} />

        </div>

      </div>


      <div className="c2-grid">

        {/* Reported issue */}

        <section className="cf-panel c2-stack">

          <h2>Reported issue</h2>

          {photo && (

            <img
              className="c2-evidence-img"
              src={photo}
              alt="Original complaint evidence"
            />

          )}

          {photoError && (

            <p className="cf-muted">
              {photoError}
            </p>

          )}

          <p>{c.description}</p>

          <dl className="c2-details">

            <dt>Location</dt>
            <dd>{c.address}</dd>

            <dt>Department</dt>
            <dd>{c.department}</dd>

            <dt>Severity</dt>
            <dd>{c.severity || 'Not available'}</dd>

            <dt>Priority score</dt>
            <dd>
              {c.score != null
                ? `${c.score}/100`
                : 'Not available'}
            </dd>

            <dt>Assessment method</dt>
            <dd>{c.method || 'Not available'}</dd>

            <dt>Submitted on</dt>
            <dd>
              {c.createdAt
                ? new Date(c.createdAt).toLocaleString()
                : 'Not available'}
            </dd>

            <dt>Initial action deadline</dt>
            <dd>
              {c.deadline
                ? new Date(c.deadline).toLocaleString()
                : 'Not available'}
            </dd>

            <dt>Assigned worker</dt>
            <dd>
              {c.workerName || 'Not available'}
            </dd>

            {c.coords && (

              <>

                <dt>GPS coordinates</dt>

                <dd>
                  {c.coords.lat}, {c.coords.lng}
                </dd>

              </>

            )}

          </dl>


          {c.masterId && (

            <p className="cf-notice">
              Your report is linked to an existing issue.
              Updates are shared.
            </p>

          )}


          {c.resolvedAt && (

            <p className="cf-success">

              Resolved on{' '}

              {new Date(
                c.resolvedAt
              ).toLocaleString()}

            </p>

          )}

        </section>


        {/* Progress timeline */}

        <section className="cf-panel c2-stack">

          <h2>Progress timeline</h2>

          {historyError ? (

            <p className="cf-error" role="alert">
              {historyError}
            </p>

          ) : history.length ? (

            <StatusTimeline
              history={history.map(event => ({
                ...event,
                status: event.status || event.toStatus,
                at: event.at || event.createdAt,
                actor: event.actor || event.actorRole || 'System',
                photo: ''
              }))}
            />

          ) : (

            <p className="cf-muted">
              No progress updates available yet.
            </p>

          )}

        </section>

      </div>


      {/* Resolution feedback */}

      {c.status === 'Resolved' && (

        <section className="cf-panel c2-stack">

          <h2>Resolution feedback</h2>

          <p className="cf-notice">
            Feedback and reopening functionality
            are pending backend integration.
          </p>

        </section>

      )}

    </>

  );

}


// ==================== ADMIN AND OFFICER ====================
// Existing functionality retained until their integration.

function ExistingComplaintDetails() {

  const { id } = useParams();
  const { user } = useAuth();

  const [, refresh] = useState(0);

  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState('');
  const [workerId, setWorker] = useState('');
  const [priority, setPriority] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const r = visibleReports(user).find(
    c => c.id === id
  );

  if (!r) {

    return (

      <div className="cf-panel">

        Complaint not found.{' '}

        <Link to={`/${user.role}/complaints`}>
          Return to complaints
        </Link>

      </div>

    );

  }

  const c = effectiveReport(r);

  function act(action) {

    try {

      updateComplaint(
        user,
        c.masterId || c.id,
        action,
        {
          note,
          photo,
          workerId,
          priority: priority || c.priority
        }
      );

      setNote('');
      setPhoto('');
      setError('');
      setMessage('Complaint updated.');

      refresh(v => v + 1);

    } catch (e) {

      setError(e.message);
      setMessage('');

    }

  }

  const assigned =
    user.role === 'admin' &&
    c.adminId === user.id &&
    [
      'Assigned',
      'In progress',
      'Returned'
    ].includes(c.status);

  return (

    <>

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          COMPLAINT DETAILS
        </span>

        <h1>{c.category}</h1>

        <p className="c2-id">{c.id}</p>

        <div className="c2-actions">

          <StatusBadge value={c.status} />

          <StatusBadge value={c.priority} />

        </div>

      </div>


      <div className="c2-grid">

        <section className="cf-panel c2-stack">

          <h2>Reported issue</h2>

          {c.photo && (

            <img
              className="c2-evidence-img"
              src={c.photo}
              alt="Original complaint evidence"
            />

          )}

          <p>{c.description}</p>

          <dl className="c2-details">

            <dt>Location</dt>
            <dd>{c.address}</dd>

            <dt>Department</dt>
            <dd>{c.department}</dd>

            <dt>Severity</dt>
            <dd>{c.severity}</dd>

            <dt>Priority score</dt>
            <dd>
              {c.score}/100
              {c.overrideReason &&
                ' (priority overridden)'}
            </dd>

            <dt>Initial action deadline</dt>
            <dd>
              {new Date(c.deadline).toLocaleString()}
            </dd>

            <dt>Assigned worker</dt>
            <dd>
              {c.workerName || 'Not assigned'}
            </dd>

          </dl>

          {c.overrideReason && (

            <p className="cf-notice">
              Officer priority override:
              {' '}{c.overrideReason}
            </p>

          )}

          {c.masterId && (

            <p className="cf-notice">
              Your report is linked to an existing issue.
              Updates are shared.
            </p>

          )}

          {c.afterPhoto && (

            <>

              <h3>After repair</h3>

              <img
                className="c2-evidence-img"
                src={c.afterPhoto}
                alt="Repair evidence"
              />

            </>

          )}

        </section>

        <section className="cf-panel c2-stack">

          <h2>Progress timeline</h2>

          <StatusTimeline history={c.history} />

        </section>

      </div>


      {/* Linked complaints */}

      {allReports().some(x => x.masterId === c.id) && (

        <section className="cf-panel c2-stack">

          <h2>Linked citizen reports</h2>

          <p>
            These reports share a single work assignment.
            Review evidence before treating them as one issue.
          </p>

          <div className="c2-grid">

            {allReports()
              .filter(x => x.masterId === c.id)
              .map(x => (

                <article
                  key={x.id}
                  className="c2-stack"
                >

                  <small className="c2-id">
                    {x.id}
                  </small>

                  {x.photo && (

                    <img
                      className="c2-evidence-img"
                      src={x.photo}
                      alt="Linked report evidence"
                    />

                  )}

                  <p>{x.description}</p>

                  <p>{x.address}</p>

                </article>

              ))}

          </div>

        </section>

      )}


      <section className="cf-panel cf-form c2-form">

        <h2>Complaint actions</h2>


        {/* Admin worker assignment */}

        {user.role === 'admin' &&
          ['Submitted', 'Assigned'].includes(c.status) &&
          (!c.adminId || c.adminId === user.id) && (

            <>

              <label>

                Assign worker

                <select
                  value={workerId}
                  onChange={e =>
                    setWorker(e.target.value)
                  }
                >

                  <option value="">
                    Choose worker
                  </option>

                  {readList(KEYS.workers)
                    .filter(w =>
                      w.active &&
                      w.department === c.department
                    )
                    .map(w => (

                      <option
                        key={w.id}
                        value={w.id}
                      >

                        {w.name} · {w.department}

                      </option>

                    ))}

                </select>

              </label>

              <button
                className="cf-button"
                onClick={() => act('assign')}
              >
                Assign worker
              </button>

            </>

          )}


        {/* Admin progress and evidence */}

        {assigned && (

          <>

            <label>

              Work update

              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                rows={3}
              />

            </label>

            <EvidencePicker
              value={photo}
              onChange={setPhoto}
              label="Work evidence"
            />

            <div className="c2-actions">

              <button
                className="c2-outline"
                onClick={() => act('progress')}
              >
                Save progress
              </button>

              <button
                className="cf-button"
                onClick={() => act('review')}
              >
                Send for officer approval
              </button>

            </div>

          </>

        )}


        {/* Officer actions */}

        {user.role === 'officer' && !closed(c) && (

          <>

            <label>

              Priority override

              <select
                value={priority || c.priority}
                onChange={e => setPriority(e.target.value)}
              >

                {priorities.map(p => (

                  <option key={p}>
                    {p}
                  </option>

                ))}

              </select>

            </label>

            <label>

              Reason for change or return

              <textarea
                rows={3}
                value={note}
                onChange={e => setNote(e.target.value)}
              />

            </label>

            <button
              className="c2-outline"
              onClick={() => act('priority')}
            >
              Update priority
            </button>

            {c.status === 'Awaiting approval' && (

              <div className="c2-actions">

                <button
                  className="cf-button"
                  onClick={() => act('approve')}
                >
                  Approve resolution
                </button>

                <button
                  className="c2-outline"
                  onClick={() => act('return')}
                >
                  Return for further work
                </button>

              </div>

            )}

          </>

        )}


        {error && (

          <p role="alert" className="cf-error">
            {error}
          </p>

        )}

        {message && (

          <p role="status" className="cf-success">
            {message}
          </p>

        )}

      </section>

    </>

  );

}
