
import { Navigate, Route, Routes } from "react-router-dom";

// ==================== PUBLIC PAGES ====================

import App from "../App";
import About from "../pages/public/About";
import Contact from "../pages/public/Contact";

// ==================== AUTHENTICATION ====================

import CitizenLogin from "../pages/auth/CitizenLogin";
import CitizenRegister from "../pages/auth/CitizenRegister";
import ForgotPassword from "../pages/auth/ForgotPassword";

import ProtectedRoute from "./ProtectedRoute";
import { ROLES } from "../services/authService";

// ==================== SHARED PORTAL ====================

import PortalLayout from "../layouts/PortalLayout";
import PortalOverview from "../pages/portal/PortalOverview";
import ProfilePage from "../pages/portal/ProfilePage";
import IssueMap from "../pages/portal/IssueMap";

// ==================== CITIZEN PAGES ====================

import ReportIssue from "../pages/citizen/ReportIssue";
import VoiceGrievance from "../pages/citizen/VoiceGrievance";
import MyComplaints from "../pages/citizen/MyComplaints";
import ComplaintDetails from "../pages/citizen/ComplaintDetails";
import Notifications from "../pages/citizen/Notifications";
import AuthorityPanel from "../pages/citizen/AuthorityPanel";
import Help from "../pages/citizen/Help";

// ==================== AI INTEGRATION ====================

import AIComplaintForm from "../components/ai/AIComplaintForm";

// ==================== ADMIN PAGES ====================

import Workers from "../pages/admin/Workers";

// ==================== OFFICER PAGES ====================

import OfficerDashboard from "../pages/officer/OfficerDashboard";
import ManageAdmins from "../pages/officer/ManageAdmins";
import OfficerReviews from "../pages/officer/OfficerReviews";
import PendingComplaints from "../pages/officer/PendingComplaints";
import OfficerMap from "../pages/officer/OfficerMap";
import Analytics from "../pages/officer/Analytics";
import OfficerNotifications from "../pages/officer/OfficerNotifications";

import OfficerComplaints, {
  OfficerComplaintDetails
} from "../pages/officer/OfficerComplaints";

// ==================== APPLICATION ROUTES ====================

export default function AppRoutes() {
  return (
    <Routes>

      {/* ==================== PUBLIC ROUTES ==================== */}

      <Route path="/" element={<App />} />

      <Route path="/about" element={<About />} />

      <Route path="/contact" element={<Contact />} />

      {/* ==================== AUTHENTICATION ROUTES ==================== */}

      <Route path="/login" element={<CitizenLogin />} />

      <Route path="/register" element={<CitizenRegister />} />

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      <Route
        path="/reset-password"
        element={<ForgotPassword key="reset" />}
      />

      {/* ==================== PROTECTED ROLE ROUTES ==================== */}

      {ROLES.map(({ id }) => (
        <Route
          key={id}
          path={id}
          element={<ProtectedRoute role={id} />}
        >

          <Route element={<PortalLayout />}>

            {/* DEFAULT DASHBOARD */}

            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            {/* ==================== DASHBOARD ==================== */}

            <Route
              path="dashboard"
              element={
                id === "officer"
                  ? <OfficerDashboard />
                  : <PortalOverview />
              }
            />

            {/* ==================== PROFILE ==================== */}

            <Route
              path="profile"
              element={<ProfilePage />}
            />

            {/* ==================== COMPLAINT LIST ==================== */}

            <Route
              path="complaints"
              element={
                id === "officer"
                  ? <OfficerComplaints />
                  : <MyComplaints />
              }
            />

            {/* ==================== COMPLAINT DETAILS ==================== */}

            <Route
              path="complaints/:id"
              element={
                id === "officer"
                  ? <OfficerComplaintDetails />
                  : <ComplaintDetails />
              }
            />

            {/* ==================== NOTIFICATIONS ==================== */}

            <Route
  path="notifications"
  element={
    id === "officer"
      ? <OfficerNotifications />
      : <Notifications />
  }
/>

            {/* ==================== CITIZEN ROUTES ==================== */}

            {id === "citizen" && (
              <>

                <Route
                  path="report"
                  element={<ReportIssue />}
                />

                <Route
                  path="voice"
                  element={<VoiceGrievance />}
                />

                <Route
                  path="ai-report"
                  element={<AIComplaintForm source="photo" />}
                />

                <Route
                  path="ai-voice"
                  element={<AIComplaintForm source="voice" />}
                />

                <Route
                  path="authority"
                  element={<AuthorityPanel />}
                />

                <Route
                  path="contact"
                  element={<Help />}
                />

              </>
            )}

            {/* ==================== ADMIN ROUTES ==================== */}

            {id === "admin" && (
              <Route
                path="workers"
                element={<Workers />}
              />
            )}

            {/* ==================== CITY MAP ==================== */}

            {id !== "citizen" && (
              <Route
                path="map"
                element={
                  id === "officer"
                    ? <OfficerMap />
                    : <IssueMap />
                }
              />
            )}

            {/* ==================== OFFICER ROUTES ==================== */}

            {id === "officer" && (
              <>

                {/* ADMIN MANAGEMENT */}

                <Route
                  path="admins"
                  element={<ManageAdmins />}
                />

                {/* REPAIR EVIDENCE REVIEW */}

                <Route
                  path="approvals"
                  element={<OfficerReviews />}
                />

                {/* PENDING COMPLAINTS */}

                <Route
                  path="pending"
                  element={<PendingComplaints />}
                />

                {/* OLD ESCALATION ROUTE REDIRECT */}

                <Route
                  path="escalations"
                  element={
                    <Navigate
                      to="/officer/pending"
                      replace
                    />
                  }
                />

                {/* PERFORMANCE ANALYTICS */}

                <Route
                  path="analytics"
                  element={<Analytics />}
                />

              </>
            )}

            {/* ==================== INVALID ROLE ROUTE ==================== */}

            <Route
              path="*"
              element={
                <Navigate
                  to={`/${id}/dashboard`}
                  replace
                />
              }
            />

          </Route>

        </Route>
      ))}

      {/* ==================== INVALID PUBLIC ROUTE ==================== */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}
