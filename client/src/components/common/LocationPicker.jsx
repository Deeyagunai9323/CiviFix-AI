import { MapContainer, TileLayer, CircleMarker, useMapEvents, useMap } from 'react-leaflet';
import { useEffect } from 'react';
import 'leaflet/dist/leaflet.css';
function PickerEvents({
  coords,
  onChange
}) {
  const map = useMap();
  useMapEvents({
    click(e) {
      onChange({
        lat: e.latlng.lat,
        lng: e.latlng.lng
      });
    }
  });
  useEffect(() => {
    if (coords) map.panTo([coords.lat, coords.lng]);
  }, [coords, map]);
  return coords ? <CircleMarker center={[coords.lat, coords.lng]} radius={10} pathOptions={{
    color: '#1769d5',
    fillOpacity: .8
  }} /> : null;
}
export default function LocationPicker({
  coords,
  onChange
}) {
  return <div className="c2-map c2-map-picker"><MapContainer center={coords ? [coords.lat, coords.lng] : [18.6298, 73.7997]} zoom={13} scrollWheelZoom={false}><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><PickerEvents coords={coords} onChange={onChange} /></MapContainer></div>;
}
