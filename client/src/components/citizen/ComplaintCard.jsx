
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';

import StatusBadge from '../common/StatusBadge';

import {
  effectiveReport,
  allReports
} from '../../services/complaintService.js';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

export default function ComplaintCard({
  report,
  role = 'citizen'
}) {

  const isCitizen = role === 'citizen';

  const c = isCitizen
    ? report
    : effectiveReport(report);

  const [photo, setPhoto] = useState('');
  const [imageError, setImageError] = useState(false);

  useEffect(() => {

    let active = true;
    let objectUrl;

    setPhoto('');
    setImageError(false);

    if (!isCitizen || !c.photoId) return;

    async function loadPhoto() {

      try {

        const token = localStorage.getItem('token');

        const response = await fetch(
          `${API_BASE_URL}/media/${encodeURIComponent(c.photoId)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!response.ok) {
          throw new Error('Unable to load photograph.');
        }

        const blob = await response.blob();

        if (!active) return;

        objectUrl = URL.createObjectURL(blob);

        setPhoto(objectUrl);

      } catch {

        if (active) {
          setImageError(true);
        }

      }

    }

    loadPhoto();

    return () => {

      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }

    };

  }, [isCitizen, c.photoId]);

  const image = isCitizen ? photo : c.photo;

  return (

    <article className="cf-panel c2-ticket">

      {image && (
        <img
          src={image}
          alt="Reported civic issue"
        />
      )}

      {imageError && (
        <p className="cf-muted">
          Photograph unavailable
        </p>
      )}

      <div>

        <div className="c2-actions">

          <StatusBadge value={c.status} />

          <StatusBadge value={c.priority} />

        </div>

        <h3>{c.category}</h3>

        <p>
          <MapPin size={15} />
          {' '}{c.address}
        </p>

        <small className="c2-id">
          {c.id}
        </small>

        {!isCitizen && (

          <p>
            {allReports().filter(
              r => r.masterId === c.id
            ).length + 1} linked report(s)
          </p>

        )}

        <Link
          className="c2-link"
          to={`/${role}/complaints/${c.id}`}
        >

          View details <ArrowRight size={17} />

        </Link>

      </div>

    </article>

  );
}
