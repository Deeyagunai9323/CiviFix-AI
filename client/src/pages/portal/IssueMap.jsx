
import { useEffect, useState } from 'react';

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap
} from 'react-leaflet';

import 'leaflet/dist/leaflet.css';

import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import {
  masterReports,
  priorities
} from '../../services/complaintService.js';

import {
  getAdminMap
} from '../../services/adminService.js';

import StatusBadge from '../../components/common/StatusBadge';


// ==================== MAP CONFIGURATION ====================

const DEFAULT_CENTER = [18.6298, 73.7997];

const colors = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#ca8a04',
  Low: '#16a34a'
};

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


// ==================== MAP AUTO CENTER ====================

function MapAutoCenter({ pins }) {

  const map = useMap();

  useEffect(() => {

    if (pins.length === 1) {

      map.setView(
        [pins[0].coords.lat, pins[0].coords.lng],
        15
      );

    } else if (pins.length > 1) {

      map.fitBounds(

        pins.map(c => [
          c.coords.lat,
          c.coords.lng
        ]),

        {
          padding: [35, 35],
          maxZoom: 15
        }

      );

    } else {

      map.setView(DEFAULT_CENTER, 12);

    }

  }, [map, pins]);

  return null;

}


// ==================== GPS VALIDATION ====================

function validCoordinates(lat, lng) {

  return (

    Number.isFinite(lat) &&

    Number.isFinite(lng) &&

    lat >= -90 && lat <= 90 &&

    lng >= -180 && lng <= 180

  );

}


// ==================== ADMIN DATA NORMALIZATION ====================

function normalizeComplaint(complaint) {

  const hasCoordinates =

    complaint.latitude != null &&

    complaint.longitude != null &&

    String(complaint.latitude).trim() !== '' &&

    String(complaint.longitude).trim() !== '';

  const lat = hasCoordinates
    ? Number(complaint.latitude)
    : NaN;

  const lng = hasCoordinates
    ? Number(complaint.longitude)
    : NaN;

  return {

    ...complaint,

    coords: validCoordinates(lat, lng)

      ? { lat, lng }

      : null

  };

}


// ==================== ROLE SELECTION ====================

export default function IssueMap() {

  const { user } = useAuth();

  if (!user) return null;

  if (user.role === 'admin') {

    return (

      <AdminIssueMap key={user.id} />

    );

  }

  return <ExistingIssueMap />;

}


// ==================== ADMIN LIVE ISSUE MAP ====================

function AdminIssueMap() {

  const [reports, setReports] = useState([]);

  const [priority, setPriority] = useState('');

  const [status, setStatus] = useState('');

  const [query, setQuery] = useState('');

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [reload, setReload] = useState(0);


  // ==================== FETCH DATABASE RECORDS ====================

  useEffect(() => {

    let active = true;

    let requestNumber = 0;

    async function loadMap() {

      const currentRequest = ++requestNumber;

      setLoading(true);

      setError('');

      try {

        const data = await getAdminMap();

        if (!Array.isArray(data)) {

          throw new Error(
            'Invalid map response.'
          );

        }

        if (

          active &&

          currentRequest === requestNumber

        ) {

          setReports(
            data.map(normalizeComplaint)
          );

        }

      } catch (e) {

        if (

          active &&

          currentRequest === requestNumber

        ) {

          setReports([]);

          setError(
            e.message ||
            'Unable to retrieve issue locations.'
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

    loadMap();

    // Refresh when the browser regains focus
    window.addEventListener('focus', loadMap);

    return () => {

      active = false;

      window.removeEventListener(
        'focus',
        loadMap
      );

    };

  }, [reload]);


  // ==================== FILTER COMPLAINTS ====================

  const filteredReports = reports.filter(c => {

    const matchesPriority =
      !priority || c.priority === priority;

    const matchesStatus =
      !status || c.status === status;

    const searchableText = [

      c.id,

      c.category,

      c.address,

      c.department

    ].join(' ').toLowerCase();

    const matchesSearch = searchableText.includes(
      query.trim().toLowerCase()
    );

    return (

      matchesPriority &&

      matchesStatus &&

      matchesSearch

    );

  });


  const pins = filteredReports.filter(c =>

    c.coords &&

    validCoordinates(
      c.coords.lat,
      c.coords.lng
    )

  );


  // ==================== USER INTERFACE ====================

  return (

    <>

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          GEOSPATIAL MONITORING
        </span>

        <h1>Live issue map</h1>

        <p>

          Explore civic complaints within your
          authorized departments and wards.

        </p>

        <button

          className="c2-outline"

          disabled={loading}

          onClick={() => setReload(n => n + 1)}

        >

          {loading ? 'Refreshing...' : 'Refresh map'}

        </button>

      </div>


      {/* Map statistics */}

      <div className="c2-grid">

        <article className="cf-panel c2-stack">

          <p>Mapped complaints returned</p>

          <h2>
            {loading || error ? '—' : reports.length}
          </h2>

        </article>

        <article className="cf-panel c2-stack">

          <p>Visible map markers</p>

          <h2>
            {loading || error ? '—' : pins.length}
          </h2>

        </article>

        <article className="cf-panel c2-stack">

          <p>Visible critical issues</p>

          <h2>

            {loading || error

              ? '—'

              : pins.filter(
                  c => c.priority === 'Critical'
                ).length}

          </h2>

        </article>

      </div>


      {/* Search and filters */}

      <div className="cf-panel cf-form c2-stack">

        <div className="c2-filter">

          <label>

            Search location or complaint

            <input

              value={query}

              onChange={e => setQuery(e.target.value)}

              placeholder="Category, location or complaint ID"

            />

          </label>


          <label>

            Priority

            <select

              value={priority}

              onChange={e => setPriority(e.target.value)}

            >

              <option value="">
                All priorities
              </option>

              {priorities.map(p => (

                <option key={p} value={p}>
                  {p}
                </option>

              ))}

            </select>

          </label>


          <label>

            Status

            <select

              value={status}

              onChange={e => setStatus(e.target.value)}

            >

              <option value="">
                All statuses
              </option>

              {STATUSES.map(s => (

                <option key={s} value={s}>
                  {s}
                </option>

              ))}

            </select>

          </label>

        </div>


        {/* Loading and error states */}

        {loading ? (

          <div className="c2-empty">

            <h2>Loading issue locations...</h2>

            <p>
              Retrieving actual complaint coordinates.
            </p>

          </div>

        ) : error ? (

          <div className="c2-empty">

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

            {/* Interactive map */}

            <div className="c2-map">

              <MapContainer

                center={DEFAULT_CENTER}

                zoom={12}

                scrollWheelZoom={false}

              >

                <TileLayer

                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

                  url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"

                />

                <MapAutoCenter pins={pins} />


                {pins.map(c => (

                  <CircleMarker

                    key={c.id}

                    center={[
                      c.coords.lat,
                      c.coords.lng
                    ]}

                    radius={10}

                    pathOptions={{

                      color:
                        colors[c.priority] || '#1769d5',

                      fillColor:
                        colors[c.priority] || '#1769d5',

                      fillOpacity: 0.8,

                      weight: 3

                    }}

                  >

                    <Popup>

                      <div className="c2-stack">

                        <strong>{c.category}</strong>

                        <p>{c.address}</p>

                        <div className="c2-actions">

                          <StatusBadge value={c.priority} />

                          <StatusBadge value={c.status} />

                        </div>

                        <p>
                          Department: {c.department}
                        </p>

                        <p>

                          Score: {c.score ?? 'Not available'}

                          {c.score != null ? '/100' : ''}

                        </p>

                        <small>{c.id}</small>

                        <Link

                          to={`/admin/complaints/${encodeURIComponent(c.id)}`}

                        >

                          View complaint

                        </Link>

                      </div>

                    </Popup>

                  </CircleMarker>

                ))}

              </MapContainer>

            </div>


            {/* Priority legend */}

            <div className="c2-actions">

              {priorities.map(p => (

                <span key={p}>

                  <span

                    className="c2-dot"

                    style={{

                      background: colors[p]

                    }}

                  />

                  {' '}{p}

                </span>

              ))}

            </div>


            <p className="cf-muted">

              {pins.length} mapped issue(s)

              {' · '}

              {filteredReports.length - pins.length}

              {' invalid GPS record(s)'}

            </p>


            {!pins.length && (

              <div className="c2-empty">

                <h3>No matching locations</h3>

                <p>

                  No authorized complaints match
                  the selected filters.

                </p>

              </div>

            )}


            {reports.length === 200 && (

              <p className="cf-notice">

                Showing up to 200 accessible locations
                returned by the server.

              </p>

            )}

          </>

        )}

      </div>


      {/* Accessible complaint list */}

      {!loading && !error && pins.length > 0 && (

        <section className="cf-panel c2-stack">

          <h2>Mapped complaints</h2>

          {pins.map(c => (

            <article

              className="cf-panel c2-stack"

              key={c.id}

            >

              <h3>{c.category}</h3>

              <p>{c.address}</p>

              <div className="c2-actions">

                <StatusBadge value={c.priority} />

                <StatusBadge value={c.status} />

              </div>

              <p>{c.department}</p>

              <small className="c2-id">{c.id}</small>

              <p className="cf-muted">

                GPS: {c.coords.lat}, {c.coords.lng}

              </p>

              <Link

                className="c2-link"

                to={`/admin/complaints/${encodeURIComponent(c.id)}`}

              >

                View complaint details →

              </Link>

            </article>

          ))}

        </section>

      )}

    </>

  );

}


// ==================== EXISTING OFFICER MAP ====================
// Retained until Officer module integration.

function ExistingIssueMap() {

  const { user } = useAuth();

  const [filter, setFilter] = useState('');

  const reports = masterReports().filter(

    c => !filter || c.priority === filter

  );

  const pins = reports.filter(c =>

    c.coords &&

    Number.isFinite(c.coords.lat) &&

    Number.isFinite(c.coords.lng)

  );

  return (

    <>

      <div className="cf-page-heading">

        <h1>Live issue map</h1>

        <p>

          Explore reported locations
          and their priority levels.

        </p>

      </div>

      <div className="cf-panel cf-form c2-stack">

        <label>

          Priority

          <select

            value={filter}

            onChange={e => setFilter(e.target.value)}

          >

            <option value="">
              All priorities
            </option>

            {priorities.map(p => (

              <option key={p}>{p}</option>

            ))}

          </select>

        </label>


        <div className="c2-map">

          <MapContainer

            center={

              pins.length

                ? [
                    pins[0].coords.lat,
                    pins[0].coords.lng
                  ]

                : DEFAULT_CENTER

            }

            zoom={12}

            scrollWheelZoom={false}

          >

            <TileLayer

              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

            />

            {pins.map(c => (

              <CircleMarker

                key={c.id}

                center={[
                  c.coords.lat,
                  c.coords.lng
                ]}

                radius={10}

                pathOptions={{

                  color: colors[c.priority] || '#1769d5',

                  fillOpacity: 0.8

                }}

              >

                <Popup>

                  <strong>{c.category}</strong>

                  <p>{c.address}</p>

                  <Link

                    to={`/${user.role}/complaints/${c.id}`}

                  >

                    View complaint

                  </Link>

                </Popup>

              </CircleMarker>

            ))}

          </MapContainer>

        </div>


        <div className="c2-actions">

          {priorities.map(p => (

            <span key={p}>

              <span

                className="c2-dot"

                style={{

                  background: colors[p]

                }}

              />

              {' '}{p}

            </span>

          ))}

        </div>


        <p>

          {pins.length} mapped issues

          {' · '}

          {reports.length - pins.length}

          {' reports without GPS'}

        </p>

      </div>

    </>

  );

}
