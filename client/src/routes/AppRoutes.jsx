import { Navigate, Route, Routes } from "react-router-dom";
import App from "../App";
import CitizenLogin from "../pages/auth/CitizenLogin";
import ForgotPassword from "../pages/auth/ForgotPassword";
import CitizenRegister from "../pages/auth/CitizenRegister";
import About from "../pages/public/About";
import Contact from "../pages/public/Contact";
import ManageAdmins from "../pages/officer/ManageAdmins";
import ProtectedRoute from "./ProtectedRoute";
import PortalLayout, { portalMenus } from "../layouts/PortalLayout";
import PortalOverview from "../pages/portal/PortalOverview";
import ProfilePage from "../pages/portal/ProfilePage";
import ComingSoon from "../pages/portal/ComingSoon";
import { ROLES } from "../services/authService";
export default function AppRoutes() {
  return <Routes>
    <Route path="/" element={<App />} />
    <Route path="/login" element={<CitizenLogin />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/register" element={<CitizenRegister />} />
    <Route path="/about" element={<About />} />
    <Route path="/contact" element={<Contact />} />
    {ROLES.map(({ id }) => <Route key={id} path={id} element={<ProtectedRoute role={id} />}><Route element={<PortalLayout />}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<PortalOverview />} />
      <Route path="profile" element={<ProfilePage />} />
      {id === "officer" && <Route path="admins" element={<ManageAdmins />} />}
      {portalMenus[id].filter(([path]) => path !== "dashboard" && path !== "profile" && !(id === "officer" && path === "admins")).map(([path,title]) => <Route key={path} path={path} element={<ComingSoon title={title} description="The page is reserved for this role in the development roadmap." />} />)}
      <Route path="*" element={<Navigate to={`/${id}/dashboard`} replace />} />
    </Route></Route>)}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
