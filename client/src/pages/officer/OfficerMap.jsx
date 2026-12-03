
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import {
  MapPin,
  RefreshCw,
  ArrowRight,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import {
  getOfficerMap
} from "../../services/officerMapService.js";

import {
  getDepartments,
  getOfficerWards
} from "../../services/officerService.js";

// ==================== CONSTANTS ====================

const LIMIT = 200;

const DEFAULT_CENTER = [18.6298, 73.7997];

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
  "Returned",
  "Resolved",
  "Closed",
  "Rejected"
];

const colors = {
  Critical: "#dc2626",
  High: "#ea580c",
  Medium: "#ca8a04",
  Low: "#16a34a"
};

// ==================== AUTOMATIC MAP POSITION ====================

function FitMap({ complaints }) {
  const map = useMap();

  useEffect(() => {

    map.invalidateSize();

    if (complaints.length === 0) {
      map.setView(DEFAULT_CENTER, 12);
      return;
    }

    if (complaints.length === 1) {
      map.setView(
        [
          complaints[0].latitude,
          complaints[0].longitude
        ],
        15
      );
      return;
    }

    map.fitBounds(
      complaints.map(item => [
        item.latitude,
        item.longitude
      ]),
      {
        padding: [40, 40],
        maxZoom: 15
      }
    );

  }, [map, complaints]);

  return null;
}

// ==================== OFFICER MAP ====================

export default function OfficerMap() {

  const [complaints, setComplaints] = useState([]);

  const [departments, setDepartments] = useState([]);
  const [wards, setWards] = useState([]);

  const [priority, setPriority] = useState("");
  const [status, setStatus] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [wardId, setWardId] = useState("");
  const [pending, setPending] = useState("");

  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [reload, setReload] = useState(0);

  // ==================== LOAD DEPARTMENTS AND WARDS ====================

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
            err.message || "Unable to load filters."
          );
        }

      }
    }

    loadFilters();

    return () => {
      active = false;
    };

  }, []);

  // ==================== LOAD ACTUAL GPS DATA ====================

  useEffect(() => {

    let active = true;

    async function loadMap() {

      setLoading(true);
      setError("");

      try {

        const response = await getOfficerMap({
          priority,
          status,
          departmentId,
          wardId,
          pending,
          limit: LIMIT,
          offset
        });

        if (!Array.isArray(response?.data)) {
          throw new Error("Invalid map response.");
        }

        const validComplaints = response.data.filter(
          item =>
            Number.isFinite(item.latitude) &&
            Number.isFinite(item.longitude) &&
            Math.abs(item.latitude) <= 90 &&
            Math.abs(item.longitude) <= 180
        );

        if (active) {

          setComplaints(validComplaints);

          setHasMore(
            Boolean(response.pagination?.hasMore)
          );

        }

      } catch (err) {

        if (active) {

          setError(
            err.message || "Unable to load map data."
          );

          setComplaints([]);
          setHasMore(false);

        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }
    }

    loadMap();

    return () => {
      active = false;
    };

  }, [
    priority,
    status,
    departmentId,
    wardId,
    pending,
    offset,
    reload
  ]);

  // ==================== FILTER HANDLING ====================

  function changeFilter(setter, value) {
    setter(value);
    setOffset(0);
  }

  function clearFilters() {

    setPriority("");
    setStatus("");
    setDepartmentId("");
    setWardId("");
    setPending("");
    setOffset(0);

  }

  function countPriority(value) {
    return complaints.filter(
      item => item.priority === value
    ).length;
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
          OFFICER / GEOSPATIAL INTELLIGENCE
        </span>

        <h1>City issue map</h1>

        <p className="cf-muted">
          Monitor civic complaints geographically
          using their recorded GPS locations.
        </p>

      </div>

      {/* PRIORITY SUMMARY */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(130px, 1fr))",
          gap: "12px"
        }}
      >

        {priorities.map(item => (

          <article
            key={item}
            className="cf-panel"
            style={{
              borderTop: `4px solid ${colors[item]}`
            }}
          >

            <p style={{ color: colors[item] }}>
              {item}
            </p>

            <h2>{loading ? "—" : countPriority(item)}</h2>

            <small>Mapped complaints on this page</small>

          </article>

        ))}

      </div>

      {/* MAP FILTERS */}

      <section className="cf-panel">

        <div className="cf-admin-toolbar">

          <h2>Map filters</h2>

          <button
            type="button"
            className="cf-button"
            disabled={loading}
            onClick={() => setReload(n => n + 1)}
          >

            <RefreshCw size={17} />
            Refresh map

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

            Status

            <select
              value={status}
              onChange={e =>
                changeFilter(setStatus, e.target.value)
              }
            >

              <option value="">All statuses</option>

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

          <label className="cf-admin-wide">

            Complaint type

            <select
              value={pending}
              onChange={e =>
                changeFilter(setPending, e.target.value)
              }
            >

              <option value="">All complaints</option>

              <option value="true">
                Pending complaints only
              </option>

              <option value="false">
                Completed or rejected complaints
              </option>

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

      {/* CITY MAP */}

      <section className="cf-panel c2-stack">

        <div className="cf-admin-toolbar">

          <h2>
            <MapPin size={22} />
            {" "}Complaint locations
          </h2>

          <span className="cf-muted">

            {loading
              ? "Loading..."
              : `${complaints.length} mapped complaints`}

          </span>

        </div>

        {error && (

          <p className="cf-error" role="alert">

            <AlertTriangle size={18} />
            {" "}{error}

          </p>

        )}

        <div
          className="c2-map"
          style={{
            height: "clamp(320px, 55vh, 560px)",
            borderRadius: "12px",
            overflow: "hidden",
            isolation: "isolate"
          }}
        >

          <MapContainer
            center={DEFAULT_CENTER}
            zoom={12}
            scrollWheelZoom={false}
            style={{
              height: "100%",
              width: "100%"
            }}
          >

            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <FitMap complaints={complaints} />

            {!loading && complaints.map(item => (

              <CircleMarker
                key={item.id}
                center={[
                  item.latitude,
                  item.longitude
                ]}
                radius={10}
                pathOptions={{
                  color:
                    colors[item.priority] || "#305C64",
                  fillColor:
                    colors[item.priority] || "#305C64",
                  fillOpacity: 0.8,
                  weight: 2
                }}
              >

                <Popup>

                  <div style={{ minWidth: "180px" }}>

                    <h3>
                      {item.category || "Civic complaint"}
                    </h3>

                    <p>
                      <strong>ID:</strong>{" "}
                      {item.id}
                    </p>

                    <p>
                      <strong>Priority:</strong>{" "}
                      {item.priority}
                    </p>

                    <p>
                      <strong>Status:</strong>{" "}
                      {item.status}
                    </p>

                    <p>
                      <strong>Department:</strong>{" "}
                      {item.department}
                    </p>

                    <p>
                      <strong>Ward:</strong>{" "}
                      {item.ward || "Unassigned"}
                    </p>

                    <p>
                      <strong>Address:</strong>{" "}
                      {item.address}
                    </p>

                    <Link
                      to={`/officer/complaints/${encodeURIComponent(
                        item.id
                      )}`}
                    >

                      View complaint

                    </Link>

                  </div>

                </Popup>

              </CircleMarker>

            ))}

          </MapContainer>

        </div>

        {/* MAP LEGEND */}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "20px"
          }}
        >

          {priorities.map(item => (

            <span
              key={item}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px"
              }}
            >

              <span
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  background: colors[item]
                }}
              />

              {item}

            </span>

          ))}

        </div>

        {!loading && !error && complaints.length === 0 && (

          <p className="cf-muted">

            No complaints with valid GPS coordinates
            match the selected filters.

          </p>

        )}

      </section>

      {/* MAPPED COMPLAINT LIST */}

      {!loading && !error && complaints.length > 0 && (

        <section className="cf-panel c2-stack">

          <h2>Mapped complaints</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 270px), 1fr))",
              gap: "15px"
            }}
          >

            {complaints.map(item => (

              <article
                key={item.id}
                className="cf-panel c2-stack"
                style={{
                  borderLeft: `4px solid ${
                    colors[item.priority] || "#305C64"
                  }`,
                  overflowWrap: "anywhere"
                }}
              >

                <strong
                  style={{
                    color: colors[item.priority]
                  }}
                >

                  {item.priority} priority

                </strong>

                <h3>{item.category}</h3>

                <small>{item.id}</small>

                <p>{item.address}</p>

                <p>

                  <strong>Status:</strong>{" "}
                  {item.status}

                </p>

                <p>

                  <strong>Department:</strong>{" "}
                  {item.department}

                </p>

                <p>

                  <strong>Ward:</strong>{" "}
                  {item.ward || "Unassigned"}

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

        </section>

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
