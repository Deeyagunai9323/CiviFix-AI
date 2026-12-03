
import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import {
  getAdminWorkers,
  getAdminScopes,
  getAdminAssignments,
  createAdminWorker,
  updateAdminWorker,
  updateAdminWorkerStatus
} from '../../services/adminService.js';

const EMPTY_FORM = {
  fullName: '',
  phone: '',
  departmentId: '',
  specialization: ''
};

export default function Workers() {

  const { user } = useAuth();

  return user
    ? <WorkerWorkspace key={user.id} />
    : null;
}

function WorkerWorkspace() {

  const [workers, setWorkers] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [reload, setReload] = useState(0);

  const busyRef = useRef(false);

  // ==================== LOAD BACKEND DATA ====================

  useEffect(() => {

    let active = true;
    let requestNumber = 0;

    async function loadData() {

      const request = ++requestNumber;

      setLoading(true);
      setLoadError('');

      try {

        const [workerData, scopeData, assignmentData] =
          await Promise.all([
            getAdminWorkers(),
            getAdminScopes(),
            getAdminAssignments()
          ]);

        if (
          !Array.isArray(workerData) ||
          !Array.isArray(scopeData) ||
          !Array.isArray(assignmentData)
        ) {
          throw new Error('Invalid server response.');
        }

        if (!active || request !== requestNumber) return;

        setWorkers(workerData);
        setScopes(scopeData);
        setAssignments(assignmentData);

        setForm(previous => ({

          ...previous,

          departmentId: scopeData.some(
            s => String(s.departmentId) ===
              String(previous.departmentId)
          )
            ? previous.departmentId
            : scopeData.length
              ? String(scopeData[0].departmentId)
              : ''

        }));

      } catch (e) {

        if (active && request === requestNumber) {
          setLoadError(
            e.message || 'Unable to load workers.'
          );
        }

      } finally {

        if (active && request === requestNumber) {
          setLoading(false);
        }

      }

    }

    loadData();

    return () => {
      active = false;
    };

  }, [reload]);


  // ==================== DEPARTMENT OPTIONS ====================

  const departments = Array.from(

    new Map(

      scopes.map(s => [
        s.departmentId,
        {
          id: s.departmentId,
          name: s.department
        }
      ])

    ).values()

  );

  function departmentName(id) {

    return departments.find(
      d => Number(d.id) === Number(id)
    )?.name || `Department ${id}`;

  }


  // ==================== FORM HANDLING ====================

  function changeField(e) {

    const { name, value } = e.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));

  }

  async function submit(e) {

    e.preventDefault();

    if (busyRef.current) return;

    setError('');
    setMessage('');

    if (!form.fullName.trim()) {
      setError('Worker name is required.');
      return;
    }

    if (
      !/^\+?[0-9 ()-]{7,20}$/.test(
        form.phone.trim()
      )
    ) {
      setError('Enter a valid contact number.');
      return;
    }

    if (!departments.some(
      d => Number(d.id) === Number(form.departmentId)
    )) {
      setError('Select an authorized department.');
      return;
    }

    busyRef.current = true;
    setSaving(true);

    try {

      await createAdminWorker({

        fullName: form.fullName.trim(),

        phone: form.phone.trim(),

        departmentId: Number(form.departmentId),

        specialization: form.specialization.trim()

      });

      setMessage('Worker added successfully.');

      setForm(previous => ({
        ...EMPTY_FORM,
        departmentId: previous.departmentId
      }));

      setReload(n => n + 1);

    } catch (e) {

      setError(
        e.message || 'Unable to create worker.'
      );

    } finally {

      busyRef.current = false;
      setSaving(false);

    }

  }


  // ==================== EDIT WORKER ====================

  function beginEdit(worker) {

    setError('');
    setMessage('');

    setEditing({

      id: worker.id,
      fullName: worker.fullName,
      phone: worker.phone,
      specialization: worker.specialization || ''

    });

  }

  async function saveEdit(e) {

    e.preventDefault();

    if (!editing || busyRef.current) return;

    if (!editing.fullName.trim()) {
      setError('Worker name is required.');
      return;
    }

    if (!/^\+?[0-9 ()-]{7,20}$/.test(
      editing.phone.trim()
    )) {
      setError('Enter a valid contact number.');
      return;
    }

    busyRef.current = true;
    setSaving(true);
    setError('');
    setMessage('');

    try {

      await updateAdminWorker(editing.id, {

        fullName: editing.fullName.trim(),

        phone: editing.phone.trim(),

        specialization: editing.specialization.trim()

      });

      setEditing(null);
      setMessage('Worker information updated.');
      setReload(n => n + 1);

    } catch (e) {

      setError(
        e.message || 'Unable to update worker.'
      );

    } finally {

      busyRef.current = false;
      setSaving(false);

    }

  }


  // ==================== WORKER STATUS ====================

  async function changeStatus(id, data) {

    if (busyRef.current) return;

    busyRef.current = true;
    setSaving(true);
    setError('');
    setMessage('');

    try {

      await updateAdminWorkerStatus(id, data);

      setMessage('Worker status updated.');
      setReload(n => n + 1);

    } catch (e) {

      setError(
        e.message || 'Unable to update worker status.'
      );

    } finally {

      busyRef.current = false;
      setSaving(false);

    }

  }


  // ==================== ACTIVE ASSIGNMENTS ====================

  const activeAssignments = assignments.filter(
    a => ['Assigned', 'In progress'].includes(a.status)
  );

  const activeWorkers = workers.filter(
    w => Boolean(w.active)
  );

  const availableWorkers = activeWorkers.filter(
    w => w.availability === 'Available'
  );

  const busyWorkers = activeWorkers.filter(
    w => w.availability === 'Busy'
  );


  // ==================== LOADING AND ERROR ====================

  if (loading) {

    return (
      <div className="cf-panel c2-empty">
        <h2>Loading workers...</h2>
        <p>Retrieving workforce information.</p>
      </div>
    );

  }

  if (loadError) {

    return (
      <div className="cf-panel c2-empty">

        <h2>Unable to load workers</h2>

        <p className="cf-error" role="alert">
          {loadError}
        </p>

        <button
          className="cf-button"
          onClick={() => setReload(n => n + 1)}
        >
          Retry
        </button>

      </div>
    );

  }


  // ==================== USER INTERFACE ====================

  return (

    <>

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          WORKFORCE MANAGEMENT
        </span>

        <h1>Workers &amp; assignments</h1>

        <p>
          Maintain your field workforce.
          Workers do not require a separate login.
        </p>

        <button
          className="c2-outline"
          disabled={saving}
          onClick={() => setReload(n => n + 1)}
        >
          Refresh
        </button>

      </div>


      {/* Workforce statistics */}

      <div className="c2-grid">

        <article className="cf-panel c2-stack">
          <p>Total workers returned</p>
          <h2>{workers.length}</h2>
        </article>

        <article className="cf-panel c2-stack">
          <p>Available workers</p>
          <h2>{availableWorkers.length}</h2>
        </article>

        <article className="cf-panel c2-stack">
          <p>Busy workers</p>
          <h2>{busyWorkers.length}</h2>
        </article>

        <article className="cf-panel c2-stack">
          <p>Active assignments returned</p>
          <h2>{activeAssignments.length}</h2>
        </article>

      </div>


      {/* Operation messages */}

      {error && (
        <p className="cf-error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="cf-success" role="status">
          {message}
        </p>
      )}


      {/* Add worker form */}

      <form
        className="cf-panel cf-form c2-form"
        onSubmit={submit}
      >

        <h2>Add field worker</h2>

        <label>

          Full name

          <input
            name="fullName"
            required
            maxLength={100}
            value={form.fullName}
            onChange={changeField}
            placeholder="Enter worker name"
            disabled={saving}
          />

        </label>

        <label>

          Contact number

          <input
            name="phone"
            type="tel"
            required
            maxLength={20}
            value={form.phone}
            onChange={changeField}
            placeholder="Enter contact number"
            disabled={saving}
          />

        </label>

        <label>

          Department

          <select
            name="departmentId"
            required
            value={form.departmentId}
            onChange={changeField}
            disabled={saving}
          >

            <option value="">
              Select department
            </option>

            {departments.map(d => (

              <option key={d.id} value={d.id}>
                {d.name}
              </option>

            ))}

          </select>

        </label>

        <label>

          Specialization (optional)

          <input
            name="specialization"
            maxLength={100}
            value={form.specialization}
            onChange={changeField}
            placeholder="Example: Road repair"
            disabled={saving}
          />

        </label>

        {!departments.length && (
          <p className="cf-notice">
            No authorized departments are available.
            Contact the Officer.
          </p>
        )}

        <button
          className="cf-button"
          disabled={saving || !departments.length}
        >
          {saving ? 'Processing...' : 'Add worker'}
        </button>

      </form>


      {/* Existing workers */}

      <div className="cf-page-heading">

        <h2>Existing workers</h2>

        <p>
          Manage worker details and availability.
        </p>

      </div>

      {workers.length === 200 && (
        <p className="cf-muted">
          Showing up to 200 workers returned by the API.
        </p>
      )}

      <div className="c2-grid">

        {workers.map(worker => {

          const isBusy =
            worker.availability === 'Busy';

          const workload = activeAssignments.filter(
            a => a.worker_id === worker.id
          );

          return (

            <article
              key={worker.id}
              className="cf-panel c2-stack"
            >

              <h2>{worker.fullName}</h2>

              <p>
                {departmentName(worker.departmentId)}
              </p>

              <dl className="c2-details">

                <dt>Contact number</dt>
                <dd>{worker.phone}</dd>

                <dt>Specialization</dt>
                <dd>
                  {worker.specialization || 'Not specified'}
                </dd>

                <dt>Availability</dt>
                <dd>{worker.availability}</dd>

                <dt>Account status</dt>
                <dd>
                  {worker.active ? 'Active' : 'Inactive'}
                </dd>

              </dl>

              <strong>
                {workload.length} visible open assignment(s)
              </strong>


              {/* Assigned complaints */}

              {workload.map(a => (

                <div key={a.id}>

                  <p>{a.status}</p>

                  <Link
                    className="c2-link"
                    to={`/admin/complaints/${encodeURIComponent(a.complaint_id)}`}
                  >
                    {a.complaint_id}
                  </Link>

                  <p className="cf-muted">
                    Due: {a.due_at
                      ? new Date(a.due_at).toLocaleString()
                      : 'Not specified'}
                  </p>

                </div>

              ))}


              {/* Availability */}

              <label>

                Availability

                <select
                  value={worker.availability}
                  disabled={
                    saving || isBusy || !worker.active
                  }
                  onChange={e => changeStatus(
                    worker.id,
                    { availability: e.target.value }
                  )}
                >

                  <option value="Available">
                    Available
                  </option>

                  <option value="On leave">
                    On leave
                  </option>

                  <option value="Busy" disabled>
                    Busy
                  </option>

                </select>

              </label>

              {isBusy && (
                <p className="cf-muted">
                  Availability is managed automatically
                  while the worker has an active assignment.
                </p>
              )}


              {/* Worker actions */}

              <div className="c2-actions">

                <button
                  className="c2-outline"
                  disabled={saving}
                  onClick={() => beginEdit(worker)}
                >
                  Edit details
                </button>

                <button
                  className="c2-outline"
                  disabled={saving || isBusy}
                  onClick={() => changeStatus(
                    worker.id,
                    { active: !Boolean(worker.active) }
                  )}
                >

                  {worker.active
                    ? 'Deactivate'
                    : 'Activate'}

                </button>

              </div>


              {/* Edit form */}

              {editing?.id === worker.id && (

                <form
                  className="cf-form"
                  onSubmit={saveEdit}
                >

                  <label>

                    Full name

                    <input
                      required
                      maxLength={100}
                      disabled={saving}
                      value={editing.fullName}
                      onChange={e => setEditing({
                        ...editing,
                        fullName: e.target.value
                      })}
                    />

                  </label>

                  <label>

                    Contact number

                    <input
                      required
                      type="tel"
                      maxLength={20}
                      disabled={saving}
                      value={editing.phone}
                      onChange={e => setEditing({
                        ...editing,
                        phone: e.target.value
                      })}
                    />

                  </label>

                  <label>

                    Specialization

                    <input
                      maxLength={100}
                      disabled={saving}
                      value={editing.specialization}
                      onChange={e => setEditing({
                        ...editing,
                        specialization: e.target.value
                      })}
                    />

                  </label>

                  <div className="c2-actions">

                    <button
                      className="cf-button"
                      disabled={saving}
                      type="submit"
                    >
                      Save changes
                    </button>

                    <button
                      className="c2-outline"
                      disabled={saving}
                      type="button"
                      onClick={() => setEditing(null)}
                    >
                      Cancel
                    </button>

                  </div>

                </form>

              )}

            </article>

          );

        })}

      </div>

      {!workers.length && (
        <div className="cf-panel c2-empty">
          <h2>No workers added yet</h2>
          <p>Create your first field worker above.</p>
        </div>
      )}


      {/* Assignment records */}

      <section className="cf-panel c2-stack">

        <h2>Assignment records</h2>

        {assignments.length === 200 && (
          <p className="cf-muted">
            Showing the latest 200 accessible assignments.
          </p>
        )}

        {!assignments.length ? (

          <p className="cf-muted">
            No assignments available.
          </p>

        ) : assignments.map(a => (

          <article
            className="cf-panel c2-stack"
            key={a.id}
          >

            <h3>

              {workers.find(
                w => w.id === a.worker_id
              )?.fullName || 'Worker details unavailable'}

            </h3>

            <dl className="c2-details">

              <dt>Complaint ID</dt>
              <dd>{a.complaint_id}</dd>

              <dt>Status</dt>
              <dd>{a.status}</dd>

              <dt>Instructions</dt>
              <dd>
                {a.instructions || 'Not specified'}
              </dd>

              <dt>Assigned on</dt>
              <dd>
                {a.assigned_at
                  ? new Date(a.assigned_at).toLocaleString()
                  : 'Not available'}
              </dd>

              <dt>Repair deadline</dt>
              <dd>
                {a.due_at
                  ? new Date(a.due_at).toLocaleString()
                  : 'Not specified'}
              </dd>

            </dl>

            <Link
              className="c2-link"
              to={`/admin/complaints/${encodeURIComponent(a.complaint_id)}`}
            >
              View complaint
            </Link>

          </article>

        ))}

      </section>

    </>

  );

}
