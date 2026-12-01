import { Link } from "react-router-dom";
import PublicLayout from "../../components/common/PublicLayout";
export default function Contact() {
  return <PublicLayout><article className="cf-public-card cf-panel"><span className="cf-eyebrow">HELP & CONTACT</span><h1>How can we help?</h1><h2>Reporting a civic issue</h2><p>Sign in as a citizen to access the reporting workspace. Complaint submission will be available after the citizen module is implemented.</p><h2>Support</h2><p>This academic prototype does not yet have an official support address or municipal connection. For real urgent civic issues, contact your local authority through its official channels.</p><Link className="cf-button" to="/login">Sign in</Link></article></PublicLayout>;
}
