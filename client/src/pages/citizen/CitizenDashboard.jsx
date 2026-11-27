import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Bell,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  Home,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Navigation,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TicketCheck,
  TrendingUp,
  UserRound,
  X,
  AlertTriangle,
  CircleDot,
  Eye,
  Image as ImageIcon,
} from "lucide-react";

import "./CitizenDashboard.css";

import {
  logoutUser,
  getCurrentUser,
} from "../../services/authService";

import { api } from "../../services/api";

function CitizenDashboard() {
  const navigate = useNavigate();

  const currentUser = getCurrentUser();

  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [showNotifications, setShowNotifications] = useState(false);

  // ============================================================
  // REAL API STATE
  // ============================================================

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ============================================================
  // LOAD CITIZEN DASHBOARD FROM API
  // ============================================================

  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/citizen/dashboard");

        if (isMounted) {
          setDashboardData(response.dashboard);
        }
      } catch (err) {
        console.error("Citizen dashboard error:", err);

        if (isMounted) {
          setError(
            err.message || "Failed to load citizen dashboard"
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  // ============================================================
  // REAL DASHBOARD DATA
  // ============================================================

  const citizen = dashboardData?.citizen || currentUser;

  const dashboardStats = dashboardData?.stats || {
    totalComplaints: 0,
    inProgress: 0,
    resolved: 0,
    averageResponse: "0d",
  };

  const recentComplaints =
    dashboardData?.recentComplaints || [];

  const notifications =
    dashboardData?.notifications || [];

  const unreadNotifications =
    dashboardData?.unreadNotifications || 0;

  // ============================================================
  // USER NAME
  // ============================================================

  const displayName =
    citizen?.fullName ||
    currentUser?.fullName ||
    "Citizen";

  const firstName = useMemo(() => {
    return displayName.split(" ")[0];
  }, [displayName]);

  // ============================================================
  // DASHBOARD STAT CARDS
  // ============================================================

  const stats = [
    {
      title: "Total Complaints",
      value: dashboardStats.totalComplaints,
      change:
        dashboardStats.totalComplaints > 0
          ? "Your reported issues"
          : "No complaints yet",
      icon: FileText,
      className: "blue",
    },
    {
      title: "In Progress",
      value: dashboardStats.inProgress,
      change:
        dashboardStats.inProgress > 0
          ? "Being resolved"
          : "Nothing in progress",
      icon: Clock3,
      className: "orange",
    },
    {
      title: "Resolved",
      value: dashboardStats.resolved,
      change:
        dashboardStats.resolved > 0
          ? "Successfully resolved"
          : "No resolved issues yet",
      icon: CheckCircle2,
      className: "green",
    },
    {
      title: "Avg. Response",
      value: dashboardStats.averageResponse,
      change: "Based on complaint activity",
      icon: TrendingUp,
      className: "purple",
    },
  ];

  // ============================================================
  // LOGOUT
  // ============================================================

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  // ============================================================
  // SECTION CHANGE
  // ============================================================

  const handleSectionChange = (section) => {
    setActiveSection(section);
    setMobileSidebar(false);
  };

  // ============================================================
  // LOADING STATE
  // ============================================================

  if (loading) {
    return (
      <div className="citizen-dashboard-loading">
        <div className="loading-spinner" />

        <h3>Loading your dashboard...</h3>

        <p>
          Fetching your latest civic activity.
        </p>
      </div>
    );
  }

  // ============================================================
  // ERROR STATE
  // ============================================================

  if (error) {
    return (
      <div className="citizen-dashboard-error">
        <AlertTriangle size={32} />

        <h3>
          Unable to load dashboard
        </h3>

        <p>{error}</p>

        <button
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="citizen-dashboard">

      {/* =====================================================
          MOBILE OVERLAY
      ===================================================== */}

      {mobileSidebar && (
        <div
          className="dashboard-overlay"
          onClick={() => setMobileSidebar(false)}
        />
      )}

      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <aside
        className={`citizen-sidebar ${
          mobileSidebar ? "sidebar-open" : ""
        }`}
      >
        <div className="sidebar-top">

          <div className="dashboard-brand">
            <div className="dashboard-brand-icon">
              <ShieldCheck size={22} />
            </div>

            <div>
              <strong>
                CiviFix <span>AI</span>
              </strong>

              <small>Smart Civic Services</small>
            </div>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setMobileSidebar(false)}
          >
            <X size={19} />
          </button>
        </div>

        {/* USER CARD */}

        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {firstName.charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{displayName}</strong>
            <span>Citizen</span>
          </div>
        </div>

        {/* NAVIGATION */}

        <nav className="sidebar-nav">
          <p className="sidebar-label">
            MAIN MENU
          </p>

          <button
            className={
              activeSection === "overview"
                ? "sidebar-link active"
                : "sidebar-link"
            }
            onClick={() =>
              handleSectionChange("overview")
            }
          >
            <Home size={18} />
            <span>Overview</span>
          </button>

          <button
            className={
              activeSection === "complaints"
                ? "sidebar-link active"
                : "sidebar-link"
            }
            onClick={() =>
              handleSectionChange("complaints")
            }
          >
            <TicketCheck size={18} />
            <span>My Complaints</span>

            {dashboardStats.totalComplaints > 0 && (
              <small>
                {dashboardStats.totalComplaints}
              </small>
            )}
          </button>

          <button
            className="sidebar-link"
            onClick={() =>
              navigate("/citizen/report")
            }
          >
            <Plus size={18} />
            <span>Report Issue</span>
          </button>

          <button
            className="sidebar-link"
            onClick={() =>
              navigate("/citizen/voice")
            }
          >
            <Mic size={18} />
            <span>Voice Grievance</span>
          </button>

          <p className="sidebar-label second">
            ACCOUNT
          </p>

          <button
            className="sidebar-link"
            onClick={() =>
              handleSectionChange("notifications")
            }
          >
            <Bell size={18} />

            <span>Notifications</span>

            {unreadNotifications > 0 && (
              <small className="notification-count">
                {unreadNotifications}
              </small>
            )}
          </button>

          <button
            className="sidebar-link"
            onClick={() =>
              handleSectionChange("profile")
            }
          >
            <UserRound size={18} />
            <span>My Profile</span>
          </button>
        </nav>

        {/* SIDEBAR BOTTOM */}

        <div className="sidebar-bottom">

          <div className="sidebar-help">
            <div className="sidebar-help-icon">
              <Sparkles size={17} />
            </div>

            <div>
              <strong>AI Civic Assistant</strong>
              <span>
                Need help reporting an issue?
              </span>
            </div>

            <ChevronRight size={16} />
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </aside>

      {/* =====================================================
          MAIN AREA
      ===================================================== */}

      <main className="citizen-main">

        {/* TOPBAR */}

        <header className="citizen-topbar">

          <div className="topbar-left">

            <button
              className="mobile-menu"
              onClick={() =>
                setMobileSidebar(true)
              }
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="topbar-location">
                <MapPin size={14} />
                Pune • Pimpri-Chinchwad
              </span>
            </div>
          </div>

          <div className="topbar-actions">

            <div className="dashboard-search">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search complaints..."
              />
            </div>

            <div className="notification-wrapper">

              <button
                className="topbar-icon-button"
                onClick={() =>
                  setShowNotifications(
                    !showNotifications
                  )
                }
              >
                <Bell size={19} />

                {unreadNotifications > 0 && (
                  <span className="notification-dot" />
                )}
              </button>

              {showNotifications && (
                <div className="notification-dropdown">

                  <div className="notification-header">

                    <div>
                      <strong>
                        Notifications
                      </strong>

                      <span>
                        {unreadNotifications} unread updates
                      </span>
                    </div>

                    <button>
                      Mark all read
                    </button>

                  </div>

                  {notifications.length > 0 ? (
                    notifications.map(
                      (notification) => (
                        <div
                          className={`notification-item ${
                            !notification.is_read
                              ? "unread"
                              : ""
                          }`}
                          key={notification.id}
                        >

                          <div className="notification-item-icon">
                            <Bell size={15} />
                          </div>

                          <div>
                            <strong>
                              {notification.title}
                            </strong>

                            <p>
                              {notification.message}
                            </p>

                            <span>
                              {new Date(
                                notification.created_at
                              ).toLocaleString()}
                            </span>
                          </div>

                        </div>
                      )
                    )
                  ) : (
                    <div className="notification-empty">
                      <Bell size={20} />

                      <span>
                        No new notifications
                      </span>
                    </div>
                  )}

                </div>
              )}
            </div>

            <button
              className="topbar-profile"
              onClick={() =>
                handleSectionChange("profile")
              }
            >
              <div className="topbar-avatar">
                {firstName
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div className="topbar-user">
                <strong>{firstName}</strong>
                <span>Citizen</span>
              </div>
            </button>

          </div>
        </header>

        {/* =====================================================
            CONTENT
        ===================================================== */}

        <div className="dashboard-content">

          {/* WELCOME */}

          <section className="welcome-section">

            <div>
              <span className="welcome-label">
                CITIZEN DASHBOARD
              </span>

              <h1>
                Good morning, {firstName} 👋
              </h1>

              <p>
                Track your complaints, report new civic
                issues and help make your neighbourhood better.
              </p>
            </div>

            <button
              className="primary-report-button"
              onClick={() =>
                navigate("/citizen/report")
              }
            >
              <Plus size={18} />
              Report an Issue
            </button>

          </section>

          {/* ===================================================
              QUICK ACTIONS
          =================================================== */}

          <section className="quick-actions">

            <button
              className="quick-action-card report"
              onClick={() =>
                navigate("/citizen/report")
              }
            >
              <div className="quick-action-icon">
                <Camera size={22} />
              </div>

              <div>
                <strong>
                  Report Civic Issue
                </strong>

                <span>
                  Photo, text or location
                </span>
              </div>

              <ChevronRight size={17} />
            </button>

            <button
              className="quick-action-card voice"
              onClick={() =>
                navigate("/citizen/voice")
              }
            >
              <div className="quick-action-icon">
                <Mic size={22} />
              </div>

              <div>
                <strong>
                  Voice Grievance
                </strong>

                <span>
                  Speak in your language
                </span>
              </div>

              <ChevronRight size={17} />
            </button>

            <button
              className="quick-action-card track"
              onClick={() =>
                handleSectionChange("complaints")
              }
            >
              <div className="quick-action-icon">
                <Eye size={22} />
              </div>

              <div>
                <strong>
                  Track Complaint
                </strong>

                <span>
                  Check latest updates
                </span>
              </div>

              <ChevronRight size={17} />
            </button>

          </section>

          {/* ===================================================
              STATS
          =================================================== */}

          <section className="stats-grid">

            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  className={`stat-card ${stat.className}`}
                  key={stat.title}
                >
                  <div className="stat-card-top">

                    <div className="stat-icon">
                      <Icon size={20} />
                    </div>

                    <MoreHorizontal size={18} />

                  </div>

                  <div className="stat-value">
                    {stat.value}
                  </div>

                  <div className="stat-title">
                    {stat.title}
                  </div>

                  <div className="stat-change">
                    {stat.change}
                  </div>
                </div>
              );
            })}

          </section>

          {/* ===================================================
              MAIN GRID
          =================================================== */}

          <div className="dashboard-grid">

            {/* RECENT COMPLAINTS */}

            <section className="dashboard-card complaints-card">

              <div className="card-header">

                <div>
                  <span className="card-eyebrow">
                    YOUR ACTIVITY
                  </span>

                  <h2>
                    Recent Complaints
                  </h2>
                </div>

                <button
                  className="view-all-button"
                  onClick={() =>
                    handleSectionChange(
                      "complaints"
                    )
                  }
                >
                  View all
                  <ChevronRight size={15} />
                </button>

              </div>

              <div className="complaints-list">

                {recentComplaints.length > 0 ? (
                  recentComplaints.map(
                    (complaint) => {

                      const statusText =
                        complaint.status
                          ?.replaceAll("_", " ")
                          ?.toLowerCase()
                          ?.replace(/\b\w/g, (char) =>
                            char.toUpperCase()
                          );

                      const priorityText =
                        complaint.priority ||
                        "MEDIUM";

                      const priorityClass =
                        priorityText.toLowerCase();

                      return (
                        <div
                          className="complaint-row"
                          key={complaint.id}
                        >

                          <div className="complaint-type-icon">
                            {complaint.status ===
                            "RESOLVED" ? (
                              <CheckCircle2 size={19} />
                            ) : (
                              <Navigation size={19} />
                            )}
                          </div>

                          <div className="complaint-main">

                            <div className="complaint-title-line">

                              <strong>
                                {complaint.title}
                              </strong>

                              <span
                                className={`priority-badge ${priorityClass}`}
                              >
                                {priorityText}
                              </span>

                            </div>

                            <div className="complaint-meta">

                              <span>
                                {complaint.complaint_number}
                              </span>

                              <span>•</span>

                              <span>
                                {complaint.category ||
                                  "Civic Issue"}
                              </span>

                              <span>•</span>

                              <span>
                                <MapPin size={12} />
                                {complaint.address ||
                                  "Location unavailable"}
                              </span>

                            </div>

                            <span className="complaint-date">
                              {new Date(
                                complaint.created_at
                              ).toLocaleString()}
                            </span>

                          </div>

                          <div
                            className={`status-badge ${complaint.status
                              ?.toLowerCase()
                              ?.replaceAll("_", "-")}`}
                          >
                            <CircleDot size={12} />

                            {statusText}
                          </div>

                          <ChevronRight
                            size={17}
                            className="complaint-arrow"
                          />

                        </div>
                      );
                    }
                  )
                ) : (
                  <div className="empty-state">
                    <div className="empty-state-icon">
                      <FileText size={25} />
                    </div>

                    <h3>
                      No complaints yet
                    </h3>

                    <p>
                      You haven't reported any civic
                      issues yet.
                    </p>

                    <button
                      onClick={() =>
                        navigate(
                          "/citizen/report"
                        )
                      }
                    >
                      <Plus size={16} />
                      Report your first issue
                    </button>
                  </div>
                )}

              </div>

            </section>

            {/* AI INSIGHT */}

            <section className="dashboard-card ai-card">

              <div className="ai-card-glow" />

              <div className="ai-card-header">

                <div className="ai-card-icon">
                  <Sparkles size={20} />
                </div>

                <div>
                  <span>
                    AI CIVIFIX INSIGHT
                  </span>

                  <h2>
                    Smart Civic Assistant
                  </h2>
                </div>

              </div>

              <p className="ai-description">
                CiviFix AI can analyze your complaint and
                automatically identify its category, severity
                and responsible department.
              </p>

              <div className="ai-feature">
                <div>
                  <CheckCircle2 size={16} />
                </div>

                <span>
                  Detect issue from uploaded image
                </span>
              </div>

              <div className="ai-feature">
                <div>
                  <CheckCircle2 size={16} />
                </div>

                <span>
                  Predict urgency and priority
                </span>
              </div>

              <div className="ai-feature">
                <div>
                  <CheckCircle2 size={16} />
                </div>

                <span>
                  Find possible duplicate complaints
                </span>
              </div>

              <button
                className="ai-report-button"
                onClick={() =>
                  navigate("/citizen/report")
                }
              >
                <Sparkles size={17} />

                Start AI-Assisted Report

                <ChevronRight size={16} />
              </button>

            </section>

          </div>

          {/* ===================================================
              LOWER GRID
          =================================================== */}

          <div className="lower-dashboard-grid">

            {/* COMMUNITY IMPACT */}

            <section className="dashboard-card impact-card">

              <div className="card-header">

                <div>
                  <span className="card-eyebrow">
                    YOUR IMPACT
                  </span>

                  <h2>
                    Making Pune Better
                  </h2>
                </div>

                <div className="impact-icon">
                  <Target size={18} />
                </div>

              </div>

              <div className="impact-number">
                {dashboardStats.resolved
                  .toString()
                  .padStart(2, "0")}

                <span>
                  issues resolved
                </span>
              </div>

              <div className="impact-progress">

                <div className="impact-progress-header">

                  <span>
                    Resolution contribution
                  </span>

                  <strong>
                    {dashboardStats.totalComplaints > 0
                      ? Math.round(
                          (dashboardStats.resolved /
                            dashboardStats.totalComplaints) *
                            100
                        )
                      : 0}
                    %
                  </strong>

                </div>

                <div className="progress-track">

                  <div
                    className="progress-value"
                    style={{
                      width: `${
                        dashboardStats.totalComplaints > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (dashboardStats.resolved /
                                  dashboardStats.totalComplaints) *
                                  100
                              )
                            )
                          : 0
                      }%`,
                    }}
                  />

                </div>

              </div>

              <p>
                Your reports help municipal teams identify
                recurring civic problems in your area.
              </p>

              <div className="impact-location">
                <MapPin size={15} />

                {citizen?.address ||
                  "Pune / Pimpri-Chinchwad"}
              </div>

            </section>

            {/* REPORTING GUIDE */}

            <section className="dashboard-card guide-card">

              <div className="card-header">

                <div>
                  <span className="card-eyebrow">
                    HOW IT WORKS
                  </span>

                  <h2>
                    Report in 4 simple steps
                  </h2>
                </div>

              </div>

              <div className="guide-steps">

                <div className="guide-step">

                  <div className="guide-number">
                    01
                  </div>

                  <div>
                    <strong>
                      Capture
                    </strong>

                    <span>
                      Upload a photo or use your voice.
                    </span>
                  </div>

                </div>

                <div className="guide-connector" />

                <div className="guide-step">

                  <div className="guide-number">
                    02
                  </div>

                  <div>
                    <strong>
                      AI Analysis
                    </strong>

                    <span>
                      AI understands the civic issue.
                    </span>
                  </div>

                </div>

                <div className="guide-connector" />

                <div className="guide-step">

                  <div className="guide-number">
                    03
                  </div>

                  <div>
                    <strong>
                      Smart Routing
                    </strong>

                    <span>
                      Complaint reaches the right department.
                    </span>
                  </div>

                </div>

                <div className="guide-connector" />

                <div className="guide-step">

                  <div className="guide-number">
                    04
                  </div>

                  <div>
                    <strong>
                      Resolution
                    </strong>

                    <span>
                      Track progress until completion.
                    </span>
                  </div>

                </div>

              </div>

            </section>

          </div>

          {/* ===================================================
              RESOLUTION VERIFICATION
          =================================================== */}

          <section className="verification-banner">

            <div className="verification-icon">
              <ImageIcon size={23} />
            </div>

            <div className="verification-content">

              <span>
                NEW FEATURE
              </span>

              <h3>
                Verify completed civic work
              </h3>

              <p>
                When an officer marks your complaint as
                resolved, compare before and after images
                and confirm whether the issue was actually fixed.
              </p>

            </div>

            <button
              onClick={() =>
                handleSectionChange(
                  "complaints"
                )
              }
            >
              View resolved complaints
              <ChevronRight size={16} />
            </button>

          </section>

          {/* ===================================================
              FOOTER
          =================================================== */}

          <footer className="dashboard-footer">

            <div>

              <strong>
                CiviFix <span>AI</span>
              </strong>

              <p>
                AI-powered civic grievance platform for
                smarter and more responsive cities.
              </p>

            </div>

            <div className="footer-status">
              <span />
              System operational
            </div>

            <span className="footer-copy">
              © 2026 CiviFix AI
            </span>

          </footer>

        </div>

      </main>

    </div>
  );
}

export default CitizenDashboard;