
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ClipboardList,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Users,
  ShieldCheck,
  MapPin,
  ArrowRight,
  RefreshCw,
  Building2,
  Layers
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { getOfficerDashboard } from "../../services/officerService.js";

import "../../styles/dashboard-ui.css";

export default function OfficerDashboard() {
  const { user } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const data = await getOfficerDashboard();

        if (!data || typeof data.total !== "number") {
          throw new Error("Invalid dashboard response.");
        }

        if (active) {
          setDashboard(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to load dashboard."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [refreshKey, user?.id]);

  function refreshDashboard() {
    setRefreshKey(previous => previous + 1);
  }

  const header = (
    <div className="rt-heading">
      <div>
        <span className="rt-eyebrow">
          MUNICIPAL SUPERVISION
        </span>

        <h1>Officer Command Centre</h1>

        <p>
          Welcome, {user?.fullName || "Officer"}.
          Monitor complaints and supervise civic operations.
        </p>
      </div>

      <button
        type="button"
        className="cf-button"
        onClick={refreshDashboard}
        disabled={loading}
      >
        <RefreshCw size={17} />
        {loading ? "Loading..." : "Refresh"}
      </button>
    </div>
  );

  if (loading || error || !dashboard) {
    return (
      <div className="rt-dashboard rt-officer">
        {header}

        <section
          className="rt-panel"
          role={error ? "alert" : "status"}
        >
          <div className="rt-empty">
            {error ? (
              <>
                <AlertTriangle size={28} />
                <p>{error}</p>

                <button
                  className="cf-button"
                  onClick={refreshDashboard}
                >
                  Try again
                </button>
              </>
            ) : (
              <>
                <RefreshCw size={27} />
                <p>Loading municipal statistics...</p>
              </>
            )}
          </div>
        </section>
      </div>
    );
  }

  const stats = [
    [
      "Total complaints",
      dashboard.total,
      ClipboardList,
      "primary"
    ],
    [
      "Pending approvals",
      dashboard.awaitingApproval,
      Clock3,
      "amber"
    ],
    [
      "Resolved complaints",
      dashboard.resolved,
      CheckCircle2,
      "green"
    ],
    [
      "Critical complaints",
      dashboard.critical,
      AlertTriangle,
      "red"
    ]
  ];

  const statuses = [
    ["Submitted", dashboard.submitted],
    ["Assigned", dashboard.assigned],
    ["In progress", dashboard.inProgress],
    ["Awaiting approval", dashboard.awaitingApproval],
    ["Returned", dashboard.returned],
    ["Resolved / Closed", dashboard.resolved],
    ["Rejected", dashboard.rejected]
  ];

  const resolutionRate = dashboard.total
    ? Math.round(
        (dashboard.resolved / dashboard.total) * 100
      )
    : 0;

  const actions = [
    [
      "/officer/admins",
      "Manage administrators",
      "Create and manage administrator accounts.",
      Users
    ],
    [
      "/officer/complaints",
      "Monitor complaints",
      "View civic complaints and progress.",
      ClipboardList
    ],
    [
      "/officer/approvals",
      "Review evidence",
      "Inspect completed repair evidence.",
      ShieldCheck
    ],
    [
      "/officer/map",
      "City issue map",
      "View civic issue locations.",
      MapPin
    ],
    [
      "/officer/analytics",
      "Department analytics",
      "Monitor municipal performance.",
      Building2
    ]
  ];

  return (
    <div className="rt-dashboard rt-officer">
      {header}

      {/* Live dashboard statistics */}

      <div className="rt-stats">
        {stats.map(([label, value, Icon, tone], index) => (
          <article
            className={`rt-stat rt-${tone}`}
            key={label}
            style={{
              "--rt-delay": `${index * 45}ms`
            }}
          >
            <span className="rt-stat-icon">
              <Icon size={23} />
            </span>

            <div>
              <p>{label}</p>
              <strong>{value ?? "—"}</strong>
            </div>
          </article>
        ))}
      </div>

      <div className="rt-main-grid">

        {/* Complaint status */}

        <section className="rt-panel">
          <div className="rt-panel-head">
            <div>
              <h2>Resolution overview</h2>
              <p>Live complaint status statistics.</p>
            </div>
          </div>

          <div className="rt-resolution">
            <div
              className="rt-ring"
              style={{
                "--rate": `${resolutionRate}%`
              }}
              aria-label={`${resolutionRate}% resolved`}
            >
              <div>
                <strong>{resolutionRate}%</strong>
                <small>Resolved</small>
              </div>
            </div>

            <div className="rt-legend">
              {statuses.map(([label, value], index) => (
                <div key={label}>
                  <span
                    className={`rt-dot rt-dot-${index % 4}`}
                  />

                  <span>{label}</span>
                  <strong>{value ?? "—"}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Operations overview */}

        <section className="rt-panel">
          <div className="rt-panel-head">
            <div>
              <h2>Operations snapshot</h2>
              <p>Current municipal workload.</p>
            </div>
          </div>

          <div className="rt-summary">
            <span>
              <Clock3 size={21} />
              <span>Pending complaints</span>
              <strong>{dashboard.pending}</strong>
            </span>

            <span>
              <MapPin size={21} />
              <span>Complaints without ward</span>
              <strong>{dashboard.unrouted}</strong>
            </span>

            <span>
              <Layers size={21} />
              <span>Work in progress</span>
              <strong>{dashboard.inProgress}</strong>
            </span>

            <span>
              <AlertTriangle size={21} />
              <span>Returned complaints</span>
              <strong>{dashboard.returned}</strong>
            </span>
          </div>

          <Link
            className="rt-primary"
            to="/officer/complaints"
          >
            Monitor complaints
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>

      {/* Evidence awaiting approval */}

      <section className="rt-panel">
        <div className="rt-panel-head">
          <div>
            <h2>Evidence awaiting review</h2>
            <p>Verify completed civic repairs.</p>
          </div>

          <Link
            className="rt-link"
            to="/officer/approvals"
          >
            View approvals
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="rt-empty">
          <ShieldCheck size={32} />

          <h2>{dashboard.awaitingApproval}</h2>

          <p>
            {dashboard.awaitingApproval === 0
              ? "No evidence awaiting approval."
              : "Complaints are awaiting officer verification."}
          </p>
        </div>
      </section>

      {/* Quick actions */}

      <section className="rt-panel">
        <div className="rt-panel-head">
          <div>
            <h2>Quick actions</h2>
            <p>Access municipal management modules.</p>
          </div>
        </div>

        <div className="rt-actions">
          {actions.map(([path, title, description, Icon]) => (
            <Link to={path} key={path}>
              <Icon size={25} />

              <strong>{title}</strong>

              <small>{description}</small>

              <ArrowRight size={17} />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
