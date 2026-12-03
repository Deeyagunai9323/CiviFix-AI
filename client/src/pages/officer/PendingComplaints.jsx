
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Clock3,
  RefreshCw,
  ArrowRight,
  MapPin,
  Building2,
  UserRound,
  AlertTriangle,
  ClipboardList,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import {
  getOfficerPending
} from "../../services/officerPendingService.js";

import {
  getDepartments,
  getOfficerWards
} from "../../services/officerService.js";

const LIMIT = 20;

const priorities = [
  "Critical",
  "High",
  "Medium",
  "Low"
];

const statuses = [
  "Submitted",
  "Assigned",
  "In progress",
  "Awaiting approval",
  "Returned"
];

const colors = {
  Critical: "#C84C4C",
  High: "#C77D26",
  Medium: "#A88B28",
  Low: "#42866A"
};

// ==================== FORMAT COMPLAINT AGE ====================

function formatAge(minutes) {
  const total = Math.max(0, Number(minutes) || 0);

  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const mins = total % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;

  return `${mins} min`;
}

// ==================== PENDING COMPLAINTS ====================

export default function PendingComplaints() {

  const [complaints, setComplaints] = useState([]);

  const [departments, setDepartments] = useState([]);
  const [wards, setWards] = useState([]);

  const [priority, setPriority] = useState("");
  const [status, setStatus] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [wardId, setWardId] = useState("");

  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [reload, setReload] = useState(0);

  // ==================== LOAD FILTER OPTIONS ====================

  useEffect(() => {
    let active = true;

    async function loadFilters() {
      try {
        const [departmentData, wardData] =
          await Promise.all([
            getDepartments(),
            getOfficerWards()
          ]);

        if (active) {
          setDepartments(departmentData);
          setWards(wardData);
        }

      } catch (err) {
        if (active) {
          setFilterError(
            err.message || "Unable to load filter options."
          );
        }
      }
    }

    loadFilters();

    return () => {
      active = false;
    };

  }, []);

  // ==================== FETCH PENDING COMPLAINTS ====================

  useEffect(() => {
    let active = true;

    async function loadComplaints() {

      setLoading(true);
      setError("");

      try {

        const response = await getOfficerPending({
          priority,
          status,
          departmentId,
          wardId,
          limit: LIMIT,
          offset
        });

        if (!Array.isArray(response?.data)) {
          throw new Error("Invalid complaint response.");
        }

        if (active) {
          setComplaints(response.data);

          setHasMore(
            Boolean(response.pagination?.hasMore)
          );
        }

      } catch (err) {

        if (active) {
          setError(
            err.message || "Unable to load pending complaints."
          );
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

  }, [
    priority,
    status,
    departmentId,
    wardId,
    offset,
    reload
  ]);

  function changeFilter(setter, value) {
    setter(value);
    setOffset(0);
  }

  function clearFilters() {
    setPriority("");
    setStatus("");
    setDepartmentId("");
    setWardId("");
    setOffset(0);
  }

  // ==================== USER INTERFACE ====================

  return (

    <div
      className="cf-page-enter c2-stack"
      style={{ minWidth: 0 }}
    >

      {/* PAGE HEADING */}

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          OFFICER / COMPLAINT SUPERVISION
        </span>

        <h1>Pending complaints</h1>

        <p className="cf-muted">
          Monitor unresolved civic issues according
          to their priority and current status.
        </p>

      </div>

      {/* FILTERS */}

      <section className="cf-panel">

        <div className="cf-admin-toolbar">

          <h2>Filter pending complaints</h2>

          <button
            type="button"
            className="cf-button"
            disabled={loading}
            onClick={() => setReload(n => n + 1)}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>

        {filterError && (
          <p className="cf-error">
            {filterError}
          </p>
        )}

        <div className="cf-form cf-admin-form">

          <label>

            Priority

            <select
              value={priority}
              onChange={e =>
                changeFilter(setPriority, e.target.value)
              }
            >
              <option value="">All priorities</option>

              {priorities.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}

            </select>

          </label>

          <label>

            Complaint status

            <select
              value={status}
              onChange={e =>
                changeFilter(setStatus, e.target.value)
              }
            >
              <option value="">All pending statuses</option>

              {statuses.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}

            </select>

          </label>

          <label>

            Department

            <select
              value={departmentId}
              onChange={e =>
                changeFilter(
                  setDepartmentId,
                  e.target.value
                )
              }
            >
              <option value="">All departments</option>

              {departments.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}

            </select>

          </label>

          <label>

            Municipal ward

            <select
              value={wardId}
              onChange={e =>
                changeFilter(setWardId, e.target.value)
              }
            >
              <option value="">All wards</option>

              {wards.map(item => (
                <option key={item.id} value={item.id}>
                  {item.wardName}
                </option>
              ))}

            </select>

          </label>

          <button
            type="button"
            className="cf-button cf-admin-wide"
            onClick={clearFilters}
          >
            Clear filters
          </button>

        </div>

      </section>

      {/* COMPLAINT LIST */}

      {loading ? (

        <section className="cf-panel cf-empty">

          <RefreshCw size={28} />

          <p role="status">
            Loading pending complaints...
          </p>

        </section>

      ) : error ? (

        <section className="cf-panel cf-empty">

          <AlertTriangle size={30} />

          <p className="cf-error" role="alert">
            {error}
          </p>

          <button
            className="cf-button"
            onClick={() => setReload(n => n + 1)}
          >
            Try again
          </button>

        </section>

      ) : complaints.length === 0 ? (

        <section className="cf-panel cf-empty">

          <ClipboardList size={38} />

          <h2>No pending complaints found</h2>

          <p>
            No unresolved complaints match your filters.
          </p>

        </section>

      ) : (

        <>

          <p className="cf-muted">

            Showing {offset + 1}–
            {offset + complaints.length} complaints

          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
              gap: "16px"
            }}
          >

            {complaints.map(item => (

              <article
                className="cf-panel c2-stack"
                key={item.id}
                style={{
                  borderLeft: `4px solid ${
                    colors[item.priority] || "#49747A"
                  }`,
                  overflowWrap: "anywhere"
                }}
              >

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px"
                  }}
                >

                  <strong
                    style={{
                      color: colors[item.priority]
                    }}
                  >
                    {item.priority} priority
                  </strong>

                  <span>{item.status}</span>

                </div>

                <h3>{item.department}</h3>

                <small>{item.id}</small>

                <p>{item.description}</p>

                <p>
                  <MapPin size={16} />
                  {" "}{item.address || "Address unavailable"}
                </p>

                <p>
                  <Building2 size={16} />
                  {" "}{item.ward || "Ward not assigned"}
                </p>

                <p>
                  <UserRound size={16} />
                  {" "}{item.adminName || "Admin not assigned"}
                </p>

                <p>
                  <Clock3 size={16} />
                  {" "}Pending for {formatAge(item.ageMinutes)}
                </p>

                <p>
                  <strong>Priority score:</strong>{" "}
                  {item.score ?? "Unavailable"}
                </p>

                <Link
                  className="cf-button"
                  to={`/officer/complaints/${encodeURIComponent(
                    item.id
                  )}`}
                >
                  View complaint
                  <ArrowRight size={17} />
                </Link>

              </article>

            ))}

          </div>

        </>

      )}

      {/* PAGINATION */}

      {!loading && !error && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            gap: "15px"
          }}
        >

          <button
            type="button"
            className="cf-button"
            disabled={offset === 0}
            onClick={() =>
              setOffset(n => Math.max(0, n - LIMIT))
            }
          >
            <ChevronLeft size={17} />
            Previous
          </button>

          <span>
            Page {Math.floor(offset / LIMIT) + 1}
          </span>

          <button
            type="button"
            className="cf-button"
            disabled={!hasMore}
            onClick={() => setOffset(n => n + LIMIT)}
          >
            Next
            <ChevronRight size={17} />
          </button>

        </div>
      )}

    </div>

  );
}
