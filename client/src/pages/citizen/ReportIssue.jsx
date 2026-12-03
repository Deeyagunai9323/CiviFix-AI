
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Camera,
  MapPin,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';

import { analyzeIssue } from '../../services/complaintService.js';

import {
  getCategories,
  uploadComplaintPhoto,
  createComplaint
} from '../../services/citizenService.js';

import LocationPicker from '../../components/common/LocationPicker';
import EvidencePicker from '../../components/common/EvidencePicker';
import StatusBadge from '../../components/common/StatusBadge';

const blank = {
  photo: '',
  category: '',
  description: '',
  address: '',
  coords: null,
  impact: 'Moderate',
  locationImpact: 'Normal',
  hazard: false,
  source: 'photo'
};

export default function ReportIssue({ voiceDraft }) {

  const { user } = useAuth();
  const navigate = useNavigate();

  const [d, setD] = useState(() => ({
    ...blank,
    ...voiceDraft
  }));

  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState('');
  const [reload, setReload] = useState(0);

  const uploadCache = useRef(null);
  const submissionLock = useRef(false);

  // Fetch categories from MySQL
  useEffect(() => {
    let active = true;

    async function loadCategories() {
      setLoadingCategories(true);
      setCategoryError('');

      try {
        const result = await getCategories();

        if (!Array.isArray(result)) {
          throw new Error('Invalid categories response.');
        }

        if (active) setCategories(result);

      } catch (e) {
        if (active) setCategoryError(e.message);

      } finally {
        if (active) setLoadingCategories(false);
      }
    }

    loadCategories();

    return () => {
      active = false;
    };

  }, [reload]);

  // Update form fields
  function set(key, value) {
    setD(previous => ({
      ...previous,
      [key]: value
    }));

    if (key === 'photo') {
      uploadCache.current = null;
    }

    setError('');
  }

  // Preliminary assessment only
  const analysis = analyzeIssue(d);

  const selectedCategory = categories.find(
    c => c.name === d.category
  );

  const department =
    selectedCategory?.department || analysis.department;

  // GPS location
  function locate() {

    if (!navigator.geolocation) {
      setError('Location unavailable. Enter an address.');
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(

      position => {
        set('coords', {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });

        setLocating(false);
      },

      () => {
        setError(
          'Location permission unavailable. Enter the address manually.'
        );

        setLocating(false);
      },

      {
        timeout: 10000,
        enableHighAccuracy: true
      }

    );
  }

  // Form validation and complaint submission
  async function next(e) {

    e.preventDefault();

    if (submissionLock.current) return;

    setError('');

    if (
      step === 0 &&
      (!d.photo ||
       !selectedCategory ||
       !d.description.trim())
    ) {
      setError(
        'Add a photograph, category and description.'
      );
      return;
    }

    if (step === 1 && !d.address.trim()) {
      setError(
        'Enter the exact issue location or landmark.'
      );
      return;
    }

    if (step !== 3) {
      setStep(s => s + 1);
      return;
    }

    if (
      !user ||
      user.role !== 'citizen' ||
      !d.photo ||
      !selectedCategory ||
      !d.description.trim() ||
      !d.address.trim()
    ) {
      setError('Complete all required complaint details.');
      return;
    }

    submissionLock.current = true;
    setSubmitting(true);

    try {

      // Step 1: Upload photograph
      let media = uploadCache.current;

      if (!media || media.photo !== d.photo) {
        const uploaded = await uploadComplaintPhoto(d.photo);

        media = {
          photo: d.photo,
          mediaId: uploaded.mediaId
        };

        uploadCache.current = media;
      }

      // Step 2: Build verified complaint payload
      const payload = {

        category: d.category,

        description: d.description.trim(),

        address: d.address.trim(),

        coords: d.coords,

        photoId: media.mediaId,

        impact: d.impact,

        locationImpact: d.locationImpact,

        hazard: d.hazard,

        source: 'photo'

      };

      // Step 3: Submit complaint to backend
      const complaint = await createComplaint(payload);

      if (!complaint?.id) {
        throw new Error('Complaint ID was not returned.');
      }

      uploadCache.current = null;

      // Temporary success step
      setStep(4);

    } catch (e) {

      setError(
        e.message || 'Unable to submit complaint.'
      );

    } finally {

      setSubmitting(false);
      submissionLock.current = false;

    }
  }

  // Successful submission screen
  if (step === 4) {
    return (
      <div className="cf-panel c2-empty">

        <CheckCircle2 size={48} />

        <h2>Complaint submitted successfully</h2>

        <p>
          Your complaint has been saved to the
          CiviFix AI database.
        </p>

        <button
          className="cf-button"
          onClick={() => navigate('/citizen/dashboard')}
        >
          Return to dashboard
        </button>

        <button
          className="c2-outline"
          onClick={() => {
            setD({ ...blank });
            setStep(0);
            setError('');
          }}
        >
          Report another issue
        </button>

      </div>
    );
  }

  return (
    <>

      <div className="cf-page-heading">
        <span className="cf-eyebrow">
          CITIZEN SERVICES
        </span>

        <h1>Report a civic issue</h1>

        <p>
          Provide the evidence and location.
          Review the details before submission.
        </p>
      </div>

      {/* Progress steps */}

      <div className="c2-steps">

        {[
          [Camera, 'Capture'],
          [MapPin, 'Location'],
          [Sparkles, 'Review'],
          [CheckCircle2, 'Submit']
        ].map(([Icon, title], i) => (

          <div
            key={title}
            className={
              i === step
                ? 'current'
                : i < step
                  ? 'complete'
                  : ''
            }
          >

            <span>
              {i < step
                ? <CheckCircle2 size={20} />
                : <Icon size={20} />}
            </span>

            <strong>{title}</strong>

          </div>

        ))}

      </div>

      <form
        className="cf-panel cf-form c2-form"
        onSubmit={next}
      >

        {/* STEP 1: CAPTURE */}

        {step === 0 && (
          <>

            <div className="c2-actions c2-between">

              <h2>Tell us what happened</h2>

              <button
                type="button"
                className="c2-link"
                onClick={() => {

                  if (window.confirm('Discard this draft?')) {
                    setD({ ...blank });
                    uploadCache.current = null;
                    setError('');
                  }

                }}
              >
                Clear draft
              </button>

            </div>

            <EvidencePicker
              value={d.photo}
              onChange={value => set('photo', value)}
            />

            <label>
              Issue category

              <select
                required
                value={d.category}
                disabled={
                  loadingCategories ||
                  Boolean(categoryError)
                }
                onChange={e =>
                  set('category', e.target.value)
                }
              >

                <option value="">
                  {loadingCategories
                    ? 'Loading categories...'
                    : 'Select category'}
                </option>

                {categories.map(category => (

                  <option
                    key={category.id}
                    value={category.name}
                  >
                    {category.name}
                  </option>

                ))}

              </select>
            </label>

            {categoryError && (

              <div>

                <p className="cf-error" role="alert">
                  {categoryError}
                </p>

                <button
                  type="button"
                  className="c2-outline"
                  onClick={() => setReload(n => n + 1)}
                >
                  Retry loading categories
                </button>

              </div>

            )}

            <label>
              Description

              <textarea
                required
                maxLength={1500}
                rows={4}
                value={d.description}
                onChange={e =>
                  set('description', e.target.value)
                }
                placeholder="Describe the problem and how it affects people."
              />

            </label>

          </>
        )}

        {/* STEP 2: LOCATION */}

        {step === 1 && (
          <>

            <h2>Confirm the location</h2>

            <button
              type="button"
              className="c2-outline"
              onClick={locate}
              disabled={locating}
            >

              <MapPin size={18} />

              {locating
                ? 'Getting location...'
                : 'Use current location'}

            </button>

            {d.coords && (
              <p className="cf-success">

                GPS: {d.coords.lat.toFixed(5)},
                {' '}{d.coords.lng.toFixed(5)}

                <button
                  type="button"
                  className="c2-link"
                  onClick={() => set('coords', null)}
                >
                  Clear
                </button>

              </p>
            )}

            <p className="cf-small">
              Tap the map to adjust the pin.
              A written address is still required.
            </p>

            <LocationPicker
              coords={d.coords}
              onChange={value => set('coords', value)}
            />

            <label>
              Issue address or landmark

              <input
                required
                maxLength={250}
                value={d.address}
                onChange={e =>
                  set('address', e.target.value)
                }
                placeholder="Street, area, landmark"
              />
            </label>

            <p className="cf-small">
              Confirm the issue location, not your home address.
              GPS alone does not prove authenticity.
            </p>

            <label>
              Visible extent

              <select
                value={d.impact}
                onChange={e =>
                  set('impact', e.target.value)
                }
              >

                {['Minor', 'Moderate', 'Severe'].map(x => (
                  <option key={x}>{x}</option>
                ))}

              </select>
            </label>

            <label>
              Location impact

              <select
                value={d.locationImpact}
                onChange={e =>
                  set('locationImpact', e.target.value)
                }
              >
                <option>Normal</option>
                <option>Sensitive</option>
              </select>

              <small>
                Choose Sensitive for locations near
                schools, hospitals or busy roads.
              </small>

            </label>

            <label className="c2-check">

              <input
                type="checkbox"
                checked={d.hazard}
                onChange={e =>
                  set('hazard', e.target.checked)
                }
              />

              Immediate public safety concern

            </label>

          </>
        )}

        {/* STEP 3: REVIEW */}

        {step === 2 && (
          <>

            <h2>Preliminary assessment</h2>

            <p className="cf-notice">
              Rule-based estimate from your answers.
              The backend will calculate the final priority.
              AI image analysis is pending integration.
            </p>

            <div className="c2-grid">

              <div className="c2-highlight">

                <small>Priority estimate</small>

                <h2>{analysis.score}/100</h2>

                <StatusBadge value={analysis.priority} />

              </div>

              <div className="c2-highlight">

                <small>Severity estimate</small>

                <h2>{analysis.severity}</h2>

                <p>{department}</p>

              </div>

            </div>

            <ul>
              {analysis.reasons.map(reason => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>

            <h3>Evidence consistency</h3>

            <p className="cf-notice">
              Photo attached ·
              {' '}{d.coords
                ? 'GPS provided'
                : 'Manual address provided'} ·
              Category confirmed by citizen.
              Authenticity requires verification.
            </p>

            <h3>Possible nearby duplicates</h3>

            <p className="cf-notice">
              Duplicate checking is pending integration.
              This report will be submitted as a new complaint.
            </p>

          </>
        )}

        {/* STEP 4: SUBMIT */}

        {step === 3 && (
          <>

            <h2>Confirm your complaint</h2>

            <img
              className="c2-evidence-img"
              src={d.photo}
              alt="Issue evidence"
            />

            <dl className="c2-details">

              <dt>Category</dt>
              <dd>{d.category}</dd>

              <dt>Description</dt>
              <dd>{d.description}</dd>

              <dt>Location</dt>
              <dd>{d.address}</dd>

              <dt>Department</dt>
              <dd>{department}</dd>

              <dt>Estimated priority</dt>
              <dd>{analysis.priority}</dd>

              <dt>Submission</dt>
              <dd>New complaint</dd>

            </dl>

            <label className="c2-check">

              <input
                type="checkbox"
                required
                disabled={submitting}
              />

              I confirm the report is accurate
              to the best of my knowledge.

            </label>

          </>
        )}

        {error && (
          <p className="cf-error" role="alert">
            {error}
          </p>
        )}

        {submitting && (
          <p role="status">
            Uploading photograph and saving complaint...
          </p>
        )}

        {/* Navigation buttons */}

        <div className="c2-actions c2-between">

          {step > 0 && (

            <button
              type="button"
              className="c2-outline"
              disabled={submitting}
              onClick={() => {
                setStep(s => s - 1);
                setError('');
              }}
            >

              <ArrowLeft size={17} />
              Previous

            </button>

          )}

          <button
            className="cf-button"
            type="submit"
            disabled={
              submitting ||
              (step === 0 &&
                (loadingCategories || Boolean(categoryError))) ||
              (step === 1 && locating)
            }
          >

            {submitting
              ? 'Submitting...'
              : step === 3
                ? 'Submit complaint'
                : 'Continue'}

            <ArrowRight size={17} />

          </button>

        </div>

      </form>

    </>
  );
}
