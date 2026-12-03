import { Navigate, Route, Routes } from 'react-router-dom';
import App from '../App';
import CitizenLogin from '../pages/auth/CitizenLogin';
import ForgotPassword from '../pages/auth/ForgotPassword';
import CitizenRegister from '../pages/auth/CitizenRegister';
import About from '../pages/public/About';
import Contact from '../pages/public/Contact';
import ManageAdmins from '../pages/officer/ManageAdmins';
import ProtectedRoute from './ProtectedRoute';
import PortalLayout from '../layouts/PortalLayout';
import PortalOverview from '../pages/portal/PortalOverview';
import ProfilePage from '../pages/portal/ProfilePage';
import ReportIssue from '../pages/citizen/ReportIssue';
import VoiceGrievance from '../pages/citizen/VoiceGrievance';
import MyComplaints from '../pages/citizen/MyComplaints';
import ComplaintDetails from '../pages/citizen/ComplaintDetails';
import Notifications from '../pages/citizen/Notifications';
import AuthorityPanel from '../pages/citizen/AuthorityPanel';
import Help from '../pages/citizen/Help';
import Workers from '../pages/admin/Workers';
import IssueMap from '../pages/portal/IssueMap';
import AIComplaintForm from '../components/ai/AIComplaintForm';
import Analytics from '../pages/officer/Analytics';
import { ROLES } from '../services/authService';
export default function AppRoutes() {
  return <Routes><Route path="/" element={<App />} /><Route path="/login" element={<CitizenLogin />} /><Route path="/register" element={<CitizenRegister />} /><Route path="/forgot-password" element={<ForgotPassword />} /><Route
  path="/reset-password"
  element={<ForgotPassword key="reset" />}
/><Route path="/about" element={<About />} /><Route path="/contact" element={<Contact />} />{ROLES.map(({
      id
    }) => <Route key={id} path={id} element={<ProtectedRoute role={id} />}><Route element={<PortalLayout />}><Route index element={<Navigate to="dashboard" replace />} /><Route path="dashboard" element={<PortalOverview />} /><Route path="profile" element={<ProfilePage />} /><Route path="complaints" element={<MyComplaints />} /><Route path="complaints/:id" element={<ComplaintDetails />} /><Route path="notifications" element={<Notifications />} />{id === 'citizen' && <><Route path="report" element={<ReportIssue />} /><Route path="voice" element={<VoiceGrievance />} />
    <Route
    path="ai-report"
    element={<AIComplaintForm source="photo" />}
/>

<Route
    path="ai-voice"
    element={<AIComplaintForm source="voice" />}
/>
    
    
    <Route path="authority" element={<AuthorityPanel />} /><Route path="contact" element={<Help />} /></>}{id === 'admin' && <Route path="workers" element={<Workers />} />}{id !== 'citizen' && <Route path="map" element={<IssueMap />} />}{id === 'officer' && <><Route path="admins" element={<ManageAdmins />} /><Route path="approvals" element={<MyComplaints mode="approvals" />} /><Route path="escalations" element={<MyComplaints mode="escalations" />} /><Route path="analytics" element={<Analytics />} /></>}<Route path="*" element={<Navigate to={`/${id}/dashboard`} replace />} /></Route></Route>)}<Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}
