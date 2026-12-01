import { ArrowLeft } from 'lucide-react';
import { useSafeBack } from '../../hooks/NavigationHistory';
export default function BackNav({fallback='/', section}) {
  const back=useSafeBack();
  return <nav className="cf-back-nav" aria-label="Back navigation"><button type="button" className="cf-back-button" onClick={()=>back(fallback)}><ArrowLeft size={19}/> Back</button>{section && <span className="cf-back-section">{section}</span>}</nav>;
}
