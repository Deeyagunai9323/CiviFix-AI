
import { useEffect, useState } from "react";

import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate
} from "react-router-dom";

import {
  ShieldCheck,
  Home,
  Camera,
  Mic,
  ClipboardList,
  Bell,
  UserRound,
  MapPin,
  Users,
  CheckCircle2,
  Clock3,
  Building2,
  BarChart3,
  LogOut,
  Menu,
  X,
  MessageSquare
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import Footer from "../components/common/Footer";
import BackNav from "../components/common/BackNav";
import Avatar from "../components/common/Avatar";

import {
  notificationsFor,
  readNotifications
} from "../services/complaintService.js";

import {
  getCitizenNotifications
} from "../services/citizenService.js";

import {
  getAdminNotifications
} from "../services/adminService.js";

import "../styles/role-themes.css";


// ==================== PORTAL MENUS ====================

export const portalMenus = {

  citizen: [
    ["dashboard", "Overview", Home],
    ["complaints", "My Complaints", ClipboardList],
    ["report", "Report Issue", Camera],
    ["voice", "Voice Grievance", Mic],
    ["notifications", "Notifications", Bell],
    ["authority", "Authority Panel", Building2],
    ["contact", "Contact & Help", MessageSquare],
    ["profile", "My Profile", UserRound]
  ],

  admin: [
    ["dashboard", "Overview", Home],
    ["complaints", "Manage Complaints", ClipboardList],
    ["workers", "Workers & Assignments", Users],
    ["map", "Live Issue Map", MapPin],
    ["notifications", "Notifications", Bell],
    ["profile", "My Profile", UserRound]
  ],

  officer: [
    ["dashboard", "Overview", Home],
    ["admins", "Manage Admins", Users],
    ["complaints", "Complaint Monitoring", ClipboardList],
    ["approvals", "Review Evidence", CheckCircle2],
    ["escalations", "Escalated Issues", Clock3],
    ["map", "City Map", MapPin],
    ["analytics", "Performance Analytics", BarChart3],
    ["notifications", "Notifications", Bell],
    ["profile", "My Profile", UserRound]
  ]

};


// ==================== PORTAL LAYOUT ====================

export default function PortalLayout() {

  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);

  const [, refresh] = useState(0);

  const [backendUnread, setBackendUnread] = useState({
    userId: null,
    role: null,
    count: 0
  });

  const userId = user?.id;
  const userRole = user?.role;


  // ==================== LOCAL STORAGE SYNC ====================
  // Preserved for existing Officer functionality.

  useEffect(() => {

    const sync = e => {

      const key = e.detail?.key ?? e.key;

      if (
        !key ||
        key === "civifix_complaints" ||
        key === "civifix_notifications"
      ) {

        refresh(n => n + 1);

      }

    };

    window.addEventListener("storage", sync);

    window.addEventListener(
      "civifix:storage",
      sync
    );

    return () => {

      window.removeEventListener(
        "storage",
        sync
      );

      window.removeEventListener(
        "civifix:storage",
        sync
      );

    };

  }, []);


  // ==================== BACKEND NOTIFICATIONS ====================
  // Citizen and Admin notification integration.

  useEffect(() => {

    if (
      !userId ||
      !["citizen", "admin"].includes(userRole)
    ) {

      return;

    }

    let active = true;

    let requestNumber = 0;


    async function refreshNotifications() {

      const request = ++requestNumber;

      try {

        // Retrieve notifications according to user role.

        const data = userRole === "admin"

          ? await getAdminNotifications()

          : await getCitizenNotifications();


        // Validate backend response.

        if (!Array.isArray(data)) {

          throw new Error(
            "Invalid notification response"
          );

        }


        // Update unread notification count.

        if (
          active &&
          request === requestNumber
        ) {

          const count = data.filter(
            item => !item.isRead
          ).length;

          setBackendUnread({
            userId,
            role: userRole,
            count
          });

        }

      } catch (error) {

        if (
          active &&
          request === requestNumber
        ) {

          console.error(
            "Unable to retrieve notification count:",
            error.message
          );

        }

      }

    }


    // Fetch notifications immediately.

    refreshNotifications();


    // Refresh after complaint actions
    // or marking notifications as read.

    window.addEventListener(
      "civifix:notifications",
      refreshNotifications
    );


    // Refresh when returning to the browser.

    window.addEventListener(
      "focus",
      refreshNotifications
    );


    // Automatically refresh every 30 seconds.

    const interval = setInterval(
      refreshNotifications,
      30000
    );


    // Cleanup when leaving the page
    // or switching accounts.

    return () => {

      active = false;

      clearInterval(interval);

      window.removeEventListener(
        "civifix:notifications",
        refreshNotifications
      );

      window.removeEventListener(
        "focus",
        refreshNotifications
      );

    };

  }, [
    userId,
    userRole,
    location.pathname
  ]);


  // ==================== SIDEBAR ====================

  useEffect(() => {

    setOpen(false);

  }, [location.pathname]);


  useEffect(() => {

    if (!open) return;

    const close = e => {

      if (e.key === "Escape") {

        setOpen(false);

      }

    };

    document.addEventListener(
      "keydown",
      close
    );

    return () => {

      document.removeEventListener(
        "keydown",
        close
      );

    };

  }, [open]);


  // ==================== USER AND ROLE ====================

  if (!user) return null;

  const role = user.role;

  if (!portalMenus[role]) return null;


  // Citizen and Admin use backend notifications.
  // Officer retains existing localStorage functionality.

  const unread = ["citizen", "admin"].includes(role)

    ? (
        backendUnread.userId === user.id &&
        backendUnread.role === role

          ? backendUnread.count

          : 0
      )

    : notificationsFor(user).filter(
        n => !readNotifications(user).includes(n.id)
      ).length;


  const label =
    role[0].toUpperCase() + role.slice(1);


  const current = portalMenus[role].find(

    ([path]) =>

      location.pathname.endsWith(`/${path}`)

  )?.[1] ??

    (

      location.pathname.includes("/complaints/")

        ? "Complaint details"

        : "Workspace"

    );


  // ==================== LOGOUT ====================

  function signOut() {

    logout();

    navigate("/login", {
      replace: true
    });

  }


  // ==================== MAIN UI ====================

  return (

    <div

      className="cf-portal"

      data-role={role}

    >


      {/* Mobile sidebar overlay */}

      {open && (

        <button

          type="button"

          className="cf-overlay"

          aria-label="Close sidebar"

          onClick={() => setOpen(false)}

        />

      )}


      {/* ==================== SIDEBAR ==================== */}

      <aside

        id="cf-sidebar"

        className={`cf-sidebar ${
          open ? "is-open" : ""
        }`}

      >


        {/* Sidebar branding */}

        <div className="cf-sidebar-brand">

          <Link

            className="cf-brand"

            to="/"

          >

            <ShieldCheck size={28} />

            CiviFix <b>AI</b>

          </Link>


          <button

            className="cf-icon-button cf-sidebar-close"

            aria-label="Close sidebar"

            onClick={() => setOpen(false)}

          >

            <X />

          </button>

        </div>


        {/* User information */}

        <div className="cf-user-card">

          <Avatar user={user} />

          <div>

            <strong>{user.fullName}</strong>

            <small>

              {label === "Officer"

                ? "Municipal supervision"

                : label === "Admin"

                  ? "Municipal operations"

                  : "Citizen services"}

            </small>

          </div>

        </div>


        {/* Navigation heading */}

        <span className="cf-nav-label">

          WORKSPACE

        </span>


        {/* Role-based sidebar navigation */}

        <nav aria-label={`${label} navigation`}>

          {portalMenus[role].map(

            ([path, title, Icon]) => (

              <NavLink

                key={path}

                to={`/${role}/${path}`}

                onClick={() => setOpen(false)}

                className={({ isActive }) =>

                  `cf-side-link ${
                    isActive ? "active" : ""
                  }`

                }

              >

                <Icon size={19} />


                {path === "dashboard" &&
                role === "officer"

                  ? "Command Centre"

                  : path === "dashboard" &&
                    role === "admin"

                    ? "Dashboard"

                    : title}


                {/* Sidebar unread notification count */}

                {path === "notifications" &&
                  unread > 0 && (

                    <span className="rt-nav-count">

                      {unread > 99

                        ? "99+"

                        : unread}

                    </span>

                  )}

              </NavLink>

            )

          )}

        </nav>


        {/* Sign out button */}

        <button

          className="cf-side-link cf-logout"

          onClick={signOut}

        >

          <LogOut size={19} />

          Sign out

        </button>

      </aside>


      {/* ==================== MAIN PORTAL ==================== */}

      <div className="cf-portal-main">


        {/* ==================== HEADER ==================== */}

        <header className="cf-topbar">

          <div className="cf-topbar-title">


            {/* Mobile sidebar toggle */}

            <button

              className="cf-icon-button cf-sidebar-toggle"

              aria-label="Open sidebar"

              aria-controls="cf-sidebar"

              aria-expanded={open}

              onClick={() => setOpen(!open)}

            >

              <Menu />

            </button>


            {/* Portal title */}

            <div>

              <small>{label} portal</small>

              <strong>{current}</strong>

            </div>

          </div>


          {/* Header actions */}

          <div className="cf-topbar-actions">


            {/* Notification bell */}

            <Link

              className="cf-icon-button"

              to={`/${role}/notifications`}

              aria-label={`Notifications (${unread} unread)`}

              style={{ position: "relative" }}

            >

              <Bell size={21} />


              {/* Unread notification badge */}

              {unread > 0 && (

                <span className="c2-unread-count">

                  {unread > 99

                    ? "99+"

                    : unread}

                </span>

              )}

            </Link>


            {/* Profile avatar */}

            <Link

              className="cf-avatar-link"

              to={`/${role}/profile`}

              aria-label="My profile"

            >

              <Avatar user={user} />

            </Link>

          </div>

        </header>


        {/* ==================== PAGE CONTENT ==================== */}

        <main className="cf-portal-content">


          {/* Back navigation on internal pages */}

          {location.pathname !==
            `/${role}/dashboard` && (

              <BackNav

                fallback={`/${role}/dashboard`}

                section={current}

              />

            )}


          {/* Render current portal page */}

          <div

            className="cf-portal-page cf-page-enter"

            key={location.key}

          >

            <Outlet />

          </div>

        </main>


        {/* ==================== FOOTER ==================== */}

        <Footer compact />

      </div>

    </div>

  );

}
