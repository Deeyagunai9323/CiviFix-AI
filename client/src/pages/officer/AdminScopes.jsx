
import { useEffect, useState } from "react";

import {
  Building2,
  MapPin,
  ShieldCheck,
  RefreshCw,
  Plus,
  CheckCircle2
} from "lucide-react";

import {
  getDepartments,
  getOfficerWards,
  getAdminScopes,
  createAdminScope,
  updateAdminScope
} from "../../services/officerService.js";

const emptyForm = {
  adminId: "",
  departmentId: "",
  wardId: ""
};

export default function AdminScopes({ admins = [] }) {

  const [departments, setDepartments] = useState([]);
  const [wards, setWards] = useState([]);
  const [scopes, setScopes] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ==================== FETCH DATA ====================

  async function loadData() {

    setLoading(true);
    setError("");

    try {

      const [departmentData, wardData, scopeData] =
        await Promise.all([
          getDepartments(),
          getOfficerWards(),
          getAdminScopes()
        ]);

      setDepartments(departmentData);
      setWards(wardData);
      setScopes(scopeData);

    } catch (err) {

      setError(
        err.message || "Unable to load admin assignments."
      );

    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // ==================== HANDLE FORM ====================

  function field(key) {
    return {
      value: form[key],

      onChange: e =>
        setForm(previous => ({
          ...previous,
          [key]: e.target.value
        }))
    };
  }

  // ==================== CREATE ASSIGNMENT ====================

  async function submit(e) {

    e.preventDefault();

    if (busy || loading) return;

    setError("");
    setMessage("");

    if (
      !form.adminId ||
      !form.departmentId ||
      !form.wardId
    ) {
      setError(
        "Please select an administrator, department and ward."
      );
      return;
    }

    const existing = scopes.find(scope =>
      scope.adminId === form.adminId &&
      Number(scope.departmentId) ===
        Number(form.departmentId) &&
      Number(scope.wardId) ===
        Number(form.wardId)
    );

    if (existing) {
      setError(
        existing.active
          ? "This assignment already exists."
          : "This assignment is inactive. Reactivate it from the list below."
      );
      return;
    }

    setBusy(true);

    try {

      await createAdminScope(form);

      setForm(emptyForm);

      setMessage(
        "Department and ward assigned successfully."
      );

      await loadData();

    } catch (err) {

      setError(
        err.message || "Unable to assign administrator."
      );

    } finally {
      setBusy(false);
    }
  }

  // ==================== CHANGE ASSIGNMENT STATUS ====================

  async function toggleScope(scope) {

    if (busy || loading) return;

    const nextStatus = !scope.active;

    const confirmed = window.confirm(
      nextStatus
        ? "Reactivate this assignment?"
        : "Deactivate this assignment?"
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {

      await updateAdminScope(scope.id, nextStatus);

      setMessage(
        nextStatus
          ? "Assignment reactivated successfully."
          : "Assignment deactivated successfully."
      );

      await loadData();

    } catch (err) {

      setError(
        err.message || "Unable to update assignment."
      );

    } finally {
      setBusy(false);
    }
  }

  const activeAdmins = admins.filter(
    admin => admin.active
  );

  const activeWards = wards.filter(
    ward => ward.active
  );

  // ==================== USER INTERFACE ====================

  return (

    <div
      className="cf-page-enter"
      style={{
        display: "grid",
        gap: "20px",
        minWidth: 0
      }}
    >

      {/* Page heading */}

      <div className="cf-admin-toolbar">

        <div>

          <span className="cf-eyebrow">
            MUNICIPAL RESPONSIBILITIES
          </span>

          <h2>Department and ward assignments</h2>

          <p className="cf-muted">
            Define which departments and wards
            each administrator can manage.
          </p>

        </div>

        <button
          type="button"
          className="cf-button"
          onClick={loadData}
          disabled={loading || busy}
        >
          <RefreshCw size={17} />
          Refresh
        </button>

      </div>

      {/* Statistics */}

      <div className="cf-stat-grid">

        <article className="cf-panel cf-stat">

          <Building2 size={24} />

          <span>Departments</span>

          <strong>
            {loading ? "—" : departments.length}
          </strong>

        </article>

        <article className="cf-panel cf-stat">

          <MapPin size={24} />

          <span>Available wards</span>

          <strong>
            {loading ? "—" : activeWards.length}
          </strong>

        </article>

        <article className="cf-panel cf-stat">

          <ShieldCheck size={24} />

          <span>Active assignments</span>

          <strong>
            {loading
              ? "—"
              : scopes.filter(s => s.active).length}
          </strong>

        </article>

      </div>

      {/* Messages */}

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

      {/* Assignment form */}

      <section className="cf-panel">

        <h2>Assign administrator responsibilities</h2>

        <form
          className="cf-form cf-admin-form"
          onSubmit={submit}
        >

          <label className="cf-admin-wide">

            Select administrator

            <select
              {...field("adminId")}
              required
              disabled={loading || busy}
            >

              <option value="">
                Choose an administrator
              </option>

              {activeAdmins.map(admin => (

                <option
                  key={admin.id}
                  value={admin.id}
                >
                  {admin.fullName} — {admin.email}
                </option>

              ))}

            </select>

          </label>

          <label>

            Department

            <select
              {...field("departmentId")}
              required
              disabled={loading || busy}
            >

              <option value="">
                Select department
              </option>

              {departments.map(department => (

                <option
                  key={department.id}
                  value={department.id}
                >
                  {department.name}
                </option>

              ))}

            </select>

          </label>

          <label>

            Municipal ward

            <select
              {...field("wardId")}
              required
              disabled={loading || busy}
            >

              <option value="">
                Select ward
              </option>

              {activeWards.map(ward => (

                <option
                  key={ward.id}
                  value={ward.id}
                >
                  {ward.wardName} — {ward.wardCode}
                </option>

              ))}

            </select>

          </label>

          <p className="cf-small cf-admin-wide">

            Administrators can manage complaints
            within their authorized department
            and geographical ward.

          </p>

          <button
            type="submit"
            className="cf-button cf-admin-wide"
            disabled={
              loading ||
              busy ||
              !activeAdmins.length
            }
          >

            <Plus size={18} />

            {busy
              ? "Saving assignment..."
              : "Assign department and ward"}

          </button>

        </form>

      </section>

      {/* Existing assignments */}

      <section>

        <h2>Existing assignments</h2>

        {loading ? (

          <div className="cf-panel cf-empty" role="status">

            <RefreshCw size={28} />

            <p>Loading assignments...</p>

          </div>

        ) : scopes.length === 0 ? (

          <div className="cf-panel cf-empty">

            <ShieldCheck size={32} />

            <h3>No assignments found</h3>

            <p>
              Assign a department and ward to an administrator.
            </p>

          </div>

        ) : (

          <div className="cf-action-grid">

            {scopes.map(scope => (

              <article
                className="cf-panel cf-admin-card"
                key={scope.id}
              >

                <div className="cf-admin-toolbar">

                  <CheckCircle2 size={23} />

                  <span
                    className={
                      scope.active
                        ? "cf-success"
                        : "cf-small"
                    }
                  >

                    {scope.active
                      ? "Active"
                      : "Inactive"}

                  </span>

                </div>

                <h3>{scope.adminName}</h3>

                <p className="cf-muted">

                  <Building2 size={16} />{" "}

                  {scope.department}

                </p>

                <p className="cf-muted">

                  <MapPin size={16} />{" "}

                  {scope.ward}

                </p>

                <p className="cf-small">
                  Assignment ID: {scope.id}
                </p>

                <button
                  type="button"
                  className="cf-button cf-admin-toggle"
                  onClick={() => toggleScope(scope)}
                  disabled={busy || loading}
                >

                  {scope.active
                    ? "Deactivate assignment"
                    : "Reactivate assignment"}

                </button>

              </article>

            ))}

          </div>

        )}

      </section>

    </div>
  );
}
