
import { useEffect, useState } from "react";

import {
  BarChart3,
  RefreshCw,
  ClipboardList,
  CheckCircle2,
  Clock3,
  AlertTriangle
} from "lucide-react";

import {
  getOfficerAnalytics
} from "../../services/officerAnalyticsService.js";

const priorities = [
  "Critical",
  "High",
  "Medium",
  "Low"
];

const colors = {
  Critical: "#dc2626",
  High: "#ea580c",
  Medium: "#ca8a04",
  Low: "#16a34a"
};

const statuses = [
  { key: "submitted", label: "Submitted", color: "#64748b" },
  { key: "assigned", label: "Assigned", color: "#2563eb" },
  { key: "inProgress", label: "In progress", color: "#0891b2" },
  { key: "awaitingApproval", label: "Awaiting approval", color: "#ca8a04" },
  { key: "returned", label: "Returned", color: "#ea580c" },
  { key: "resolved", label: "Resolved / Closed", color: "#16a34a" },
  { key: "rejected", label: "Rejected", color: "#dc2626" }
];

const gridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
  gap: "16px"
};

// ==================== PERCENTAGE ====================

function percentage(value, total) {
  return total > 0
    ? Math.round((value / total) * 100)
    : 0;
}

// ==================== STAT CARD ====================

function StatCard({ title, value, icon: Icon, color }) {

  return (
    <article
      className="cf-panel cf-stat"
      style={{ borderTop: `4px solid ${color}` }}
    >
      <Icon size={24} style={{ color }} />

      <span>{title}</span>

      <strong>{value}</strong>
    </article>
  );
}

// ==================== CHART BAR ====================

function ChartBar({ label, value, total, color }) {

  const percent = percentage(value, total);

  return (
    <div className="c2-stack">

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px"
        }}
      >
        <strong>{label}</strong>

        <span>
          {value} ({percent}%)
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{
          width: "100%",
          height: "12px",
          background: "#e2e8e8",
          borderRadius: "20px",
          overflow: "hidden"
        }}
      >
        <div
          style={{
            width: `${percent}%`,
            height: "100%",
            background: color,
            borderRadius: "20px",
            transition: "width 0.5s ease"
          }}
        />
      </div>

    </div>
  );
}

// ==================== ANALYTICS PAGE ====================

export default function Analytics() {

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);

  // ==================== FETCH ANALYTICS ====================

  useEffect(() => {

    let active = true;

    async function loadAnalytics() {

      setLoading(true);
      setError("");

      try {

        const result = await getOfficerAnalytics();

        if (
          !Array.isArray(result?.byDepartment) ||
          !Array.isArray(result?.byPriority)
        ) {
          throw new Error("Invalid analytics response.");
        }

        if (active) {
          setData(result);
          setUpdatedAt(new Date());
        }

      } catch (err) {

        if (active) {
          setError(
            err.message || "Unable to load analytics."
          );
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }
    }

    loadAnalytics();

    return () => {
      active = false;
    };

  }, [reload]);

  const departments = data?.byDepartment || [];
  const priorityData = data?.byPriority || [];

  // ==================== CALCULATE TOTALS ====================

  function sum(key) {
    return departments.reduce(
      (total, item) => total + (Number(item[key]) || 0),
      0
    );
  }

  const total = sum("total");
  const resolved = sum("resolved");
  const pending = sum("pending");
  const critical = sum("critical");
  const rejected = sum("rejected");

  const resolutionRate = percentage(resolved, total);

  // ==================== USER INTERFACE ====================

  return (

    <div className="cf-page-enter c2-stack">

      {/* PAGE HEADING */}

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          OFFICER / PERFORMANCE INTELLIGENCE
        </span>

        <h1>Performance analytics</h1>

        <p className="cf-muted">
          Monitor municipal performance using actual
          complaint statistics from the database.
        </p>

      </div>

      {/* REFRESH */}

      <section className="cf-panel">

        <div className="cf-admin-toolbar">

          <div>

            <strong>Complaint analytics</strong>

            <p className="cf-muted">
              {updatedAt
                ? `Last updated: ${updatedAt.toLocaleString("en-IN")}`
                : "Connecting to server..."}
            </p>

          </div>

          <button
            type="button"
            className="cf-button"
            disabled={loading}
            onClick={() => setReload(n => n + 1)}
          >
            <RefreshCw size={17} />

            {loading ? "Loading..." : "Refresh analytics"}

          </button>

        </div>

      </section>

      {loading ? (

        <section className="cf-panel cf-empty">

          <BarChart3 size={35} />

          <p role="status">Loading analytics...</p>

        </section>

      ) : error ? (

        <section className="cf-panel cf-empty">

          <AlertTriangle size={32} />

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

      ) : (

        <>

          {/* SUMMARY CARDS */}

          <div className="cf-stat-grid">

            <StatCard
              title="Total complaints"
              value={total}
              icon={ClipboardList}
              color="#305C64"
            />

            <StatCard
              title="Resolved complaints"
              value={resolved}
              icon={CheckCircle2}
              color="#16a34a"
            />

            <StatCard
              title="Pending complaints"
              value={pending}
              icon={Clock3}
              color="#ea580c"
            />

            <StatCard
              title="Resolution rate"
              value={total ? `${resolutionRate}%` : "—"}
              icon={BarChart3}
              color="#2563eb"
            />

            <StatCard
              title="Critical pending complaints"
              value={critical}
              icon={AlertTriangle}
              color="#dc2626"
            />

            <StatCard
              title="Rejected complaints"
              value={rejected}
              icon={ClipboardList}
              color="#64748b"
            />

          </div>

          {total === 0 && (

            <section className="cf-panel">
              <p className="cf-muted">
                No complaints have been recorded yet.
              </p>
            </section>

          )}

          {/* PRIORITY AND STATUS CHARTS */}

          <div style={gridStyle}>

            <section className="cf-panel c2-stack">

              <h2>Priority distribution</h2>

              {priorities.map(priority => {

                const item = priorityData.find(
                  row => row.priority === priority
                );

                return (
                  <ChartBar
                    key={priority}
                    label={priority}
                    value={Number(item?.total) || 0}
                    total={total}
                    color={colors[priority]}
                  />
                );

              })}

            </section>

            <section className="cf-panel c2-stack">

              <h2>Complaint status distribution</h2>

              {statuses.map(item => (

                <ChartBar
                  key={item.key}
                  label={item.label}
                  value={sum(item.key)}
                  total={total}
                  color={item.color}
                />

              ))}

            </section>

          </div>

          {/* DEPARTMENT PERFORMANCE */}

          <section className="cf-panel c2-stack">

            <h2>Department-wise performance</h2>

            <p className="cf-muted">
              Review complaint resolution and workload
              across municipal departments.
            </p>

            {departments.length === 0 && (
              <p>No departments available.</p>
            )}

            <div style={gridStyle}>

              {departments.map(department => {

                const count = Number(department.total) || 0;
                const done = Number(department.resolved) || 0;
                const open = Number(department.pending) || 0;
                const urgent = Number(department.critical) || 0;

                return (

                  <article
                    key={department.id}
                    className="cf-panel c2-stack"
                  >

                    <h3>{department.name}</h3>

                    <p>
                      Total complaints: <strong>{count}</strong>
                    </p>

                    <p>
                      Resolved: <strong>{done}</strong>
                    </p>

                    <p>
                      Pending: <strong>{open}</strong>
                    </p>

                    <p style={{ color: "#dc2626" }}>
                      Critical pending: <strong>{urgent}</strong>
                    </p>

                    {count > 0 ? (

                      <ChartBar
                        label="Resolution rate"
                        value={done}
                        total={count}
                        color="#305C64"
                      />

                    ) : (

                      <p className="cf-muted">
                        No complaints recorded.
                      </p>

                    )}

                  </article>

                );

              })}

            </div>

          </section>

          {/* PERFORMANCE TABLE */}

          <section className="cf-panel c2-stack">

            <h2>Department performance summary</h2>

            <div style={{ overflowX: "auto" }}>

              <table
                style={{
                  width: "100%",
                  minWidth: "650px",
                  borderCollapse: "collapse",
                  textAlign: "left"
                }}
              >

                <thead>

                  <tr style={{ background: "#305C64", color: "white" }}>

                    {[
                      "Department",
                      "Total",
                      "Resolved",
                      "Pending",
                      "Rejected",
                      "Resolution rate"
                    ].map(label => (

                      <th
                        key={label}
                        scope="col"
                        style={{ padding: "12px" }}
                      >
                        {label}
                      </th>

                    ))}

                  </tr>

                </thead>

                <tbody>

                  {departments.map(item => (

                    <tr
                      key={item.id}
                      style={{
                        borderBottom: "1px solid #dce5e5"
                      }}
                    >

                      <td style={{ padding: "12px" }}>
                        {item.name}
                      </td>

                      <td style={{ padding: "12px" }}>
                        {item.total}
                      </td>

                      <td style={{ padding: "12px", color: "#16a34a" }}>
                        {item.resolved}
                      </td>

                      <td style={{ padding: "12px" }}>
                        {item.pending}
                      </td>

                      <td style={{ padding: "12px" }}>
                        {item.rejected}
                      </td>

                      <td style={{ padding: "12px" }}>
                        {item.total > 0
                          ? `${percentage(item.resolved, item.total)}%`
                          : "—"}
                      </td>

                    </tr>

                  ))}

                </tbody>

                <tfoot>

                  <tr style={{ fontWeight: "bold" }}>

                    <td style={{ padding: "12px" }}>Overall</td>

                    <td style={{ padding: "12px" }}>{total}</td>

                    <td style={{ padding: "12px" }}>{resolved}</td>

                    <td style={{ padding: "12px" }}>{pending}</td>

                    <td style={{ padding: "12px" }}>{rejected}</td>

                    <td style={{ padding: "12px" }}>
                      {total ? `${resolutionRate}%` : "—"}
                    </td>

                  </tr>

                </tfoot>

              </table>

            </div>

          </section>

          <p className="cf-muted">
            Statistics include master complaints only.
            Resolved counts include closed complaints.
            Priority represents urgency, not a deadline.
          </p>

        </>

      )}

    </div>

  );
}
