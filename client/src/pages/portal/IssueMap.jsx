import { useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { masterReports, priorities } from '../../services/complaintService.js';
const colors = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#ca8a04',
  Low: '#16a34a'
};
export default function IssueMap() {
  const {
    user
  } = useAuth();
  const [filter, setFilter] = useState('');
  const reports = masterReports().filter(c => !filter || c.priority === filter),
    pins = reports.filter(c => c.coords && Number.isFinite(c.coords.lat) && Number.isFinite(c.coords.lng));
  return <><div className="cf-page-heading"><h1>Live issue map</h1><p>Explore reported locations and their priority levels.</p></div><div className="cf-panel cf-form c2-stack"><label>Priority<select value={filter} onChange={e => setFilter(e.target.value)}><option value="">All priorities</option>{priorities.map(p => <option key={p}>{p}</option>)}</select></label><div className="c2-map"><MapContainer center={pins.length ? [pins[0].coords.lat, pins[0].coords.lng] : [18.6298, 73.7997]} zoom={12} scrollWheelZoom={false}><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />{pins.map(c => <CircleMarker key={c.id} center={[c.coords.lat, c.coords.lng]} radius={10} pathOptions={{
            color: colors[c.priority] || '#1769d5',
            fillOpacity: .8
          }}><Popup><strong>{c.category}</strong><p>{c.address}</p><Link to={`/${user.role}/complaints/${c.id}`}>View complaint</Link></Popup></CircleMarker>)}</MapContainer></div><div className="c2-actions">{priorities.map(p => <span key={p}><span className="c2-dot" style={{
            background: colors[p]
          }} /> {p}</span>)}</div><p>{pins.length} mapped issues · {reports.length - pins.length} reports without GPS</p></div></>;
}
