import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import PublicLayout from '../../components/common/PublicLayout';
export default function ForgotPassword(){return <PublicLayout><section className="cf-panel cf-public-card cf-recovery"><span className="cf-stat-icon"><KeyRound size={23}/></span><h1>Password assistance</h1><p>If you know your current password, sign in and open My Profile to change it.</p><p>Secure email-based recovery requires the connected authentication service. It is not available in the local-only version, and no reset email will be sent.</p><Link className="cf-button" to="/login">Return to sign in</Link></section></PublicLayout>;}
