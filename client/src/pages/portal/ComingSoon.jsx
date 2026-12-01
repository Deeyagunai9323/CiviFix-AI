import { Link } from "react-router-dom";
import { Construction } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
export default function ComingSoon({ title }) {
  const { user } = useAuth();
  return <><div className="cf-page-heading"><span className="cf-eyebrow">CIVIFIX AI</span><h1>{title}</h1><p>Manage your civic services in one place.</p></div><section className="cf-panel cf-empty"><Construction size={42}/><h2>This service is not available yet</h2><p>This feature is still being prepared. You can return to your overview to use available services.</p><Link className="cf-button" to={`/${user.role}/dashboard`}>Return to overview</Link></section></>;
}
