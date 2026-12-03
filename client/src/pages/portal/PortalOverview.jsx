
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  Camera,
  Mic,
  ClipboardList,
  CheckCircle2,
  Clock3,
  Users,
  ShieldCheck,
  MapPin,
  ArrowRight,
  AlertTriangle,
  Building2,
  Layers,
  MessageSquare
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';

import { getUsers } from '../../services/authService';

import {
  visibleReports,
  effectiveReport,
  closed,
  overdue
} from '../../services/complaintService.js';

import {
  getCitizenDashboard
} from '../../services/citizenService.js';

import { getAdminDashboard, getAdminComplaints, getAdminWorkers, getAdminScopes } from '../../services/adminService.js';

import StatusBadge from '../../components/common/StatusBadge';

import '../../styles/dashboard-ui.css';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';


// ==================== PANEL ====================

function Panel({
  title,
  description,
  link,
  children,
  className = ''
}) {
  return (
    <section className={`rt-panel ${className}`}>
      <div className="rt-panel-head">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>

        {link && (
          <Link className="rt-link" to={link}>
            View all <ArrowRight size={16} />
          </Link>
        )}
      </div>

      {children}
    </section>
  );
}


// ==================== EMPTY STATE ====================

function Empty({ text = 'No records yet.' }) {
  return (
    <div className="rt-empty">
      <ClipboardList size={27} />
      <p>{text}</p>
    </div>
  );
}


// ==================== SECURE PHOTOGRAPH ====================

function TicketPhoto({ complaint, role }) {

  const { user } = useAuth();
  const [photo, setPhoto] = useState('');

  useEffect(() => {

    let active = true;
    let objectUrl;

    const controller = new AbortController();

    setPhoto('');

    if (
      !['citizen', 'admin'].includes(role) ||
      !complaint.photoId
    ) {
      return;
    }

    async function loadPhoto() {

      try {

        const token = localStorage.getItem('token');

        if (!token) return;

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
          throw new Error('Photograph unavailable.');
        }

        const blob = await response.blob();

        if (!blob.type.startsWith('image/')) {
          throw new Error('Invalid photograph.');
        }

        if (!active) return;

        objectUrl = URL.createObjectURL(blob);

        setPhoto(objectUrl);

      } catch (error) {

        if (active && error.name !== 'AbortError') {
          setPhoto('');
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

  }, [complaint.photoId, role, user?.id]);

  const image = ['citizen', 'admin'].includes(role)
    ? photo
    : complaint.photo;

  return image ? (

    <img
      src={image}
      alt="Reported civic issue"
      loading="lazy"
    />

  ) : (

    <span className="rt-thumb">
      <ClipboardList size={23} />
    </span>

  );

}


// ==================== COMPLAINT TICKETS ====================

function Tickets({ items, role }) {

  return items.length ? (

    <div className="rt-tickets">

      {items.map(c => (

        <Link
          className="rt-ticket"
          key={c.id}
          to={`/${role}/complaints/${c.id}`}
        >

          <TicketPhoto
            complaint={c}
            role={role}
          />

          <div className="rt-ticket-info">

            <strong>{c.category}</strong>

            <small>
              <MapPin size={13} />
              {c.address}
            </small>

            <small>{c.id}</small>

          </div>

          <div className="rt-badges">

            <StatusBadge value={c.status} />

            {role !== 'citizen' && (
              <StatusBadge value={c.priority} />
            )}

          </div>

          <ArrowRight
            size={17}
            className="rt-arrow"
          />

        </Link>

      ))}

    </div>

  ) : (

    <Empty text="No complaints to display yet." />

  );

}


// ==================== STATISTICS ====================

function Stats({ items }) {

  return (

    <div className="rt-stats">

      {items.map(([label, value, Icon, tone], i) => (

        <article
          className={`rt-stat rt-${tone}`}
          key={label}
          style={{
            '--rt-delay': `${i * 45}ms`
          }}
        >

          <span className="rt-stat-icon">
            <Icon size={23} />
          </span>

          <div>
            <p>{label}</p>
            <strong>{value}</strong>
          </div>

        </article>

      ))}

    </div>

  );

}


// ==================== QUICK ACTIONS ====================

function Actions({ role, items }) {

  return (

    <div className="rt-actions">

      {items.map(([path, title, description, Icon]) => (

        <Link
          key={path}
          to={`/${role}/${path}`}
        >

          <Icon size={24} />

          <strong>{title}</strong>

          <small>{description}</small>

          <ArrowRight size={16} />

        </Link>

      ))}

    </div>

  );

}


// ==================== RESOLUTION OVERVIEW ====================

function Resolution({ reports = [], dashboard = null }) {

  const total = dashboard
    ? Number(dashboard.total)
    : reports.length;

  const done = dashboard
    ? Number(dashboard.resolved)
    : reports.filter(closed).length;

  const rate = total
    ? Math.round(done / total * 100)
    : 0;

  const groups = dashboard

    ? [

        ['Resolved', Number(dashboard.resolved)],

        [
          'Work underway',
          Number(dashboard.assigned) +
          Number(dashboard.inProgress) +
          Number(dashboard.returned)
        ],

        [
          'Awaiting approval',
          Number(dashboard.awaitingApproval)
        ],

        ['Submitted', Number(dashboard.submitted)],

        ...(Number(dashboard.rejected) > 0
          ? [['Rejected', Number(dashboard.rejected)]]
          : [])

      ]

    : [

        ['Resolved', reports.filter(closed).length],

        [
          'Work underway',
          reports.filter(c =>
            ['Assigned', 'In progress', 'Returned']
              .includes(c.status)
          ).length
        ],

        [
          'Awaiting approval',
          reports.filter(c =>
            c.status === 'Awaiting approval'
          ).length
        ],

        [
          'Submitted',
          reports.filter(c =>
            c.status === 'Submitted'
          ).length
        ]

      ];

  return (

    <div className="rt-resolution">

      <div
        className="rt-ring"
        style={{ '--rate': `${rate}%` }}
        role="img"
        aria-label={`${rate}% resolved`}
      >

        <div>
          <strong>{rate}%</strong>
          <small>Resolved</small>
        </div>

      </div>

      <div className="rt-legend">

        {groups.map(([label, count], i) => (

          <div key={label}>

            <span
              className={`rt-dot rt-dot-${Math.min(i, 3)}`}
            />

            <span>{label}</span>

            <strong>{count}</strong>

          </div>

        ))}

      </div>

    </div>

  );

}


// ==================== TREND CHART ====================

function Trend({ reports }) {

  const days = Array.from(
    { length: 7 },
    (_, i) => {

      const d = new Date();

      d.setHours(0, 0, 0, 0);

      d.setDate(d.getDate() - 6 + i);

      return d;

    }
  );

  const rows = days.map(d => {

    const next = new Date(d);

    next.setDate(next.getDate() + 1);

    const within = v =>
      Date.parse(v) >= +d &&
      Date.parse(v) < +next;

    return {

      label: d.toLocaleDateString(
        undefined,
        { weekday: 'short' }
      ),

      received: reports.filter(
        c => within(c.createdAt)
      ).length,

      resolved: reports.filter(
        c => closed(c) && within(c.resolvedAt)
      ).length

    };

  });

  const max = Math.max(
    1,
    ...rows.flatMap(r => [
      r.received,
      r.resolved
    ])
  );

  return (

    <>

      <div className="rt-chart-key">

        <span><i />Submitted</span>

        <span><i />Resolved</span>

      </div>

      <div className="rt-chart">

        {rows.map((r, i) => (

          <div
            key={i}
            className="rt-chart-day"
          >

            <div className="rt-chart-bars">

              <span
                style={{
                  height: `${r.received / max * 100}%`
                }}
                aria-label={`${r.label}: ${r.received} submitted`}
                title={`${r.received} submitted`}
              />

              <span
                style={{
                  height: `${r.resolved / max * 100}%`
                }}
                aria-label={`${r.label}: ${r.resolved} resolved`}
                title={`${r.resolved} resolved`}
              />

            </div>

            <small>{r.label}</small>

            <small>
              {r.received}/{r.resolved}
            </small>

          </div>

        ))}

      </div>

      <p className="rt-note">
        Daily counts · last 7 days · current browser records
      </p>

    </>

  );

}


// ==================== MAIN PORTAL ROUTING ====================

export default function PortalOverview() {

  const { user } = useAuth();

  if (!user) return null;

  if (user.role === 'citizen') {

    return (
      <CitizenOverview
        key={user.id}
        user={user}
      />
    );

  }

  if (user.role === 'admin') return <AdminOverview key={user.id} user={user} />;

  return <ExistingPortalOverview />;

}


// ==================== CITIZEN DASHBOARD ====================
// Actual backend and MySQL integration

function CitizenOverview({ user }) {

  const [dashboard, setDashboard] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [reload, setReload] = useState(0);


  // Fetch actual dashboard statistics
  useEffect(() => {

    let active = true;
    let requestNumber = 0;

    async function loadDashboard() {

      const currentRequest = ++requestNumber;

      setLoading(true);
      setError('');

      try {

        const data = await getCitizenDashboard();

        const requiredFields = [
          'total',
          'pending',
          'submitted',
          'assigned',
          'inProgress',
          'awaitingApproval',
          'returned',
          'resolved',
          'rejected'
        ];

        if (
          !data ||
          !Array.isArray(data.recentComplaints) ||
          requiredFields.some(key =>
            data[key] == null ||
            !Number.isFinite(Number(data[key])) ||
            Number(data[key]) < 0
          )
        ) {
          throw new Error('Invalid dashboard response.');
        }

        if (
          active &&
          currentRequest === requestNumber
        ) {

          setDashboard(data);

        }

      } catch (e) {

        if (
          active &&
          currentRequest === requestNumber
        ) {

          setDashboard(null);

          setError(
            e.message ||
            'Unable to load dashboard.'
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

    loadDashboard();

    // Refresh when browser regains focus
    window.addEventListener(
      'focus',
      loadDashboard
    );

    return () => {

      active = false;

      window.removeEventListener(
        'focus',
        loadDashboard
      );

    };

  }, [user.id, reload]);


  const first =
    user.fullName?.trim().split(/\s+/)[0]
    || 'there';


  // Loading state
  if (loading && !dashboard) {

    return (

      <div className="rt-dashboard rt-citizen">

        <div className="cf-panel c2-empty">

          <h2>Loading your dashboard...</h2>

          <p>Retrieving your complaint records.</p>

        </div>

      </div>

    );

  }


  // Error state
  if (error || !dashboard) {

    return (

      <div className="rt-dashboard rt-citizen">

        <div className="cf-panel c2-empty">

          <h2>Unable to load dashboard</h2>

          <p className="cf-error" role="alert">
            {error || 'Dashboard unavailable.'}
          </p>

          <button
            className="cf-button"
            onClick={() => setReload(n => n + 1)}
          >
            Retry
          </button>

        </div>

      </div>

    );

  }


  // Use actual backend statistics
  const stats = [

    [
      'Total complaints',
      Number(dashboard.total),
      ClipboardList,
      'primary'
    ],

    [
      'Open complaints',
      Number(dashboard.pending),
      Clock3,
      'amber'
    ],

    [
      'Resolved',
      Number(dashboard.resolved),
      CheckCircle2,
      'green'
    ],

    [
      'Awaiting approval',
      Number(dashboard.awaitingApproval),
      ShieldCheck,
      'warm'
    ]

  ];


  // Actual recent complaints from MySQL
  const recent = [...dashboard.recentComplaints]

    .sort((a, b) =>
      Date.parse(b.createdAt) -
      Date.parse(a.createdAt)
    )

    .slice(0, 4);


  return (

    <div className="rt-dashboard rt-citizen">

      {/* Welcome section and statistics */}

      <div className="rt-citizen-top">

        <section className="rt-welcome">

          <div>

            <span className="rt-eyebrow">
              CITIZEN SERVICES
            </span>

            <p>Welcome, {first}</p>

            <h1>
              Your neighbourhood,
              <br />
              your voice.
            </h1>

            <p>
              Report civic issues, follow progress
              and help build a better city.
            </p>

            <Link
              className="rt-primary"
              to="/citizen/report"
            >

              Report an issue
              <ArrowRight size={18} />

            </Link>

          </div>

          <Building2
            className="rt-welcome-art"
            strokeWidth={0.8}
            aria-hidden="true"
          />

        </section>

        <Stats items={stats} />

      </div>

      {loading && (
        <p className="rt-note" role="status">
          Refreshing dashboard...
        </p>
      )}


      {/* Quick actions and resolution overview */}

      <div className="rt-middle">

        <Panel
          title="Quick actions"
          description="Your civic services in one place."
        >

          <Actions
            role="citizen"
            items={[

              [
                'report',
                'Report issue',
                'Capture a civic problem',
                Camera
              ],

              [
                'voice',
                'Voice grievance',
                'English, Hindi or Marathi',
                Mic
              ],

              [
                'complaints',
                'My complaints',
                'Follow your reports',
                ClipboardList
              ],

              [
                'contact',
                'Help & support',
                'Get assistance',
                MessageSquare
              ]

            ]}
          />

        </Panel>


        <Panel
          title="Resolution overview"
          description="Progress of your submitted complaints."
        >

          <Resolution dashboard={dashboard} />

        </Panel>

      </div>


      {/* Recent complaints */}

      <Panel
        title="Recent complaints"
        link="/citizen/complaints"
      >

        <Tickets
          items={recent}
          role="citizen"
        />

      </Panel>

    </div>

  );

}


// ==================== ADMIN DASHBOARD (LIVE API) ====================
function AdminOverview({ user }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    let sequence = 0;
    async function load() {
      const request = ++sequence;
      setLoading(true);
      setError('');
      try {
        const [dashboard, complaints, workers, scopes] = await Promise.all([
          getAdminDashboard(), getAdminComplaints(), getAdminWorkers(), getAdminScopes()
        ]);
        const fields = ['total', 'pending', 'resolved', 'unassigned', 'critical'];
        if (!dashboard || fields.some(k => dashboard[k] == null || !Number.isFinite(Number(dashboard[k])) || Number(dashboard[k]) < 0) ||
          ![complaints, workers, scopes].every(Array.isArray)) {
          throw new Error('Invalid Admin dashboard response.');
        }
        if (active && request === sequence) setData({ dashboard, complaints, workers, scopes });
      } catch (e) {
        if (active && request === sequence) {
          setData(null);
          setError(e.message || 'Unable to load dashboard.');
        }
      } finally {
        if (active && request === sequence) setLoading(false);
      }
    }
    load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [user.id, reload]);

  if (!data) return (
    <div className="rt-dashboard rt-admin">
      <Panel title={loading ? 'Loading dashboard...' : 'Unable to load dashboard'}>
        <p role={error ? 'alert' : 'status'}>{error || 'Retrieving municipal records.'}</p>
        {error && <button className="cf-button" onClick={() => setReload(n => n + 1)}>Retry</button>}
      </Panel>
    </div>
  );

  const { dashboard, complaints, workers, scopes } = data;
  const activeStatuses = ['Submitted', 'Assigned', 'In progress', 'Awaiting approval', 'Returned'];
  const queue = complaints.filter(c => activeStatuses.includes(c.status)).slice(0, 4);
  const geotagged = complaints.filter(c => c.latitude != null && c.longitude != null && c.latitude !== '' && c.longitude !== '' && Number.isFinite(Number(c.latitude)) && Number.isFinite(Number(c.longitude))).length;
  const activeKnown = workers.every(w => typeof w.active === 'boolean' || [0, 1, '0', '1'].includes(w.active));
  const activeWorkers = activeKnown ? workers.filter(w => w.active === true || Number(w.active) === 1).length : 'Unavailable';
  const first = user.fullName?.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="rt-dashboard rt-admin">
      <div className="rt-heading">
        <div>
          <span className="rt-eyebrow">MUNICIPAL OPERATIONS</span>
          <h1>Operations overview</h1>
          <p>Welcome, {first}. Manage civic work and field assignments.</p>
          <p>{scopes.length ? scopes.map(s => `${s.department} — ${s.ward}`).join(' · ') : 'No active department and ward permissions.'}</p>
        </div>
        <span className="rt-date">{new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
      </div>
      {loading && <p className="rt-note" role="status">Refreshing dashboard...</p>}
      <Stats items={[
        ['Total complaints', dashboard.total, ClipboardList, 'primary'],
        ['Open complaints', dashboard.pending, Clock3, 'amber'],
        ['Resolved', dashboard.resolved, CheckCircle2, 'green'],
        ['Unassigned', dashboard.unassigned, AlertTriangle, 'red']
      ]} />
      <div className="rt-main-grid">
        <Panel title="Priority complaint queue" description="Open work tickets, highest priority first." link="/admin/complaints">
          <Tickets items={queue} role="admin" />
          {Number(dashboard.total) > complaints.length && <p className="rt-note">Queue based on the returned complaint records.</p>}
        </Panel>
        <Panel title="Operations snapshot">
          <div className="rt-summary">
            <span><Users size={21} /><span>Active workers</span><strong>{activeWorkers}</strong></span>
            <span><Layers size={21} /><span>Master tickets with linked reports</span><strong>—</strong></span>
            <span><MapPin size={21} /><span>Geotagged returned tickets</span><strong>{geotagged}</strong></span>
          </div>
          <p className="rt-note">Linked report totals are not supplied by this API.</p>
          <Link className="rt-primary" to="/admin/map">Open issue map <ArrowRight size={17} /></Link>
        </Panel>
      </div>
      <div className="rt-three">
        <Panel title="Worker assignments" link="/admin/workers">
          <div className="rt-summary">
            <span><span>Workers returned</span><strong>{workers.length}</strong></span>
            <span><span>With open work</span><strong>{workers.length === 0 ? 0 : '—'}</strong></span>
            <span><span>Without open work</span><strong>{workers.length === 0 ? 0 : '—'}</strong></span>
          </div>
          <p className="rt-note">Assignment counts will be connected during worker integration.</p>
        </Panel>
        <Panel title="Complaint activity" description="Submission activity in returned records.">
          <AdminSubmissionTrend reports={complaints} />
        </Panel>
        <Panel title="Quick actions">
          <Actions role="admin" items={[
            ['complaints', 'Manage complaints', 'Review and assign work', ClipboardList],
            ['workers', 'Workers', 'Manage field workforce', Users]
          ]} />
        </Panel>
      </div>
    </div>
  );
}

function AdminSubmissionTrend({ reports }) {
  const days = Array.from({length: 7}, (_, i) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - 6 + i);
    const end = new Date(date);
    end.setDate(end.getDate() + 1);
    return { label: date.toLocaleDateString(undefined, {weekday:'short'}), count: reports.filter(c => Date.parse(c.createdAt) >= +date && Date.parse(c.createdAt) < +end).length };
  });
  const max = Math.max(1, ...days.map(d => d.count));
  return <>
    <div className="rt-chart-key"><span><i />Submitted</span></div>
    <div className="rt-chart">{days.map((d, i) => <div key={i} className="rt-chart-day">
      <div className="rt-chart-bars"><span style={{height: `${d.count / max * 100}%`}} title={`${d.count} submitted`} aria-label={`${d.label}: ${d.count} submitted`} /></div>
      <small>{d.label}</small><small>{d.count}</small>
    </div>)}</div>
    <p className="rt-note">Last 7 days · up to 200 returned tickets. Resolution dates are not supplied.</p>
  </>;
}

// ==================== OFFICER DASHBOARD ====================
// Existing implementation retained.

function ExistingPortalOverview() {

  const { user } = useAuth();

  const role = user.role;

  const [, refresh] = useState(0);

  useEffect(() => {

    const sync = () => refresh(n => n + 1);

    const events = [
      'storage',
      'civifix:storage',
      'focus'
    ];

    events.forEach(
      e => window.addEventListener(e, sync)
    );

    return () => {

      events.forEach(
        e => window.removeEventListener(e, sync)
      );

    };

  }, []);


  const reports = visibleReports(user).map(
    c => effectiveReport(c)
  );

  const done = reports.filter(closed);

  const late = reports.filter(overdue);

  const pending = reports.filter(
    c => c.status === 'Awaiting approval'
  );


  const first =
    user.fullName?.trim().split(/\s+/)[0]
    || 'there';


  const stats = [

    [
      'Total complaints',
      reports.length,
      ClipboardList,
      'primary'
    ],

    [
      'Open complaints',
      reports.filter(c => !closed(c)).length,
      Clock3,
      'amber'
    ],

    [
      'Resolved',
      done.length,
      CheckCircle2,
      'green'
    ]

  ];


  const header = (

    <div className="rt-heading">

      <div>

        <span className="rt-eyebrow">

          {role === 'admin'
            ? 'MUNICIPAL OPERATIONS'
            : 'MUNICIPAL SUPERVISION'}

        </span>

        <h1>

          {role === 'admin'
            ? 'Operations overview'
            : 'Officer command centre'}

        </h1>

        <p>

          Welcome, {first}.{' '}

          {role === 'admin'
            ? 'Manage civic work and field assignments.'
            : 'Review resolutions and monitor civic performance.'}

        </p>

      </div>

      <span className="rt-date">

        {new Date().toLocaleDateString(
          undefined,
          {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          }
        )}

      </span>

    </div>

  );


  // ==================== OFFICER DASHBOARD ====================

  const admins = getUsers().filter(
    u => u.role === 'admin'
  );

  const evidence = pending[0];


  return (

    <div className="rt-dashboard rt-officer">

      {header}


      <Stats
        items={[

          stats[0],

          [
            'Pending approvals',
            pending.length,
            Clock3,
            'amber'
          ],

          stats[2],

          [
            'Escalated issues',
            late.length,
            AlertTriangle,
            'warm'
          ]

        ]}
      />


      <div className="rt-three rt-officer-top">

        <Panel title="Resolution trend">

          <Trend reports={reports} />

        </Panel>


        <Panel title="Complaint status">

          <Resolution reports={reports} />

        </Panel>


        <Panel
          title="Evidence for review"
          link="/officer/approvals"
        >

          {evidence ? (

            <>

              <div className="rt-evidence">

                {[

                  ['Before', evidence.photo],

                  ['After', evidence.afterPhoto]

                ].map(([label, src]) => (

                  <figure key={label}>

                    {src ? (

                      <img
                        src={src}
                        alt={`${label} repair`}
                      />

                    ) : (

                      <div className="rt-empty">
                        No photo
                      </div>

                    )}

                    <figcaption>
                      {label}
                    </figcaption>

                  </figure>

                ))}

              </div>


              <strong>{evidence.category}</strong>


              <Link
                className="rt-primary"
                to={`/officer/complaints/${evidence.id}`}
              >

                Review evidence

                <ArrowRight size={16} />

              </Link>

            </>

          ) : (

            <Empty text="No evidence awaiting approval." />

          )}

        </Panel>

      </div>


      <div className="rt-main-grid">

        <Panel
          title="Administrator performance"
          link="/officer/analytics"
        >

          {admins.length ? (

            <div className="rt-admin-list">

              {admins.map(a => {

                const assigned = reports.filter(
                  c => c.adminId === a.id
                );

                const count = assigned.filter(
                  closed
                ).length;

                return (

                  <div key={a.id}>

                    <span>

                      <strong>{a.fullName}</strong>

                      <small>

                        {count}/{assigned.length} resolved ·{' '}

                        {a.active
                          ? 'Active'
                          : 'Inactive'}

                      </small>

                    </span>

                    <progress
                      max={Math.max(1, assigned.length)}
                      value={count}
                      aria-label={`${a.fullName} resolution rate`}
                    />

                  </div>

                );

              })}

            </div>

          ) : (

            <Empty text="No administrators created yet." />

          )}


          <Link
            className="rt-link"
            to="/officer/admins"
          >

            Manage admins

            <ArrowRight size={16} />

          </Link>

        </Panel>


        <Panel
          title="Escalation alerts"
          link="/officer/escalations"
        >

          <Tickets
            items={late.slice(0, 3)}
            role={role}
          />

        </Panel>

      </div>

    </div>

  );

}
