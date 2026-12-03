
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  RefreshCw,
  Image,
  ClipboardCheck,
  AlertTriangle,
  ArrowRight,
  X
} from "lucide-react";

import {
  getOfficerReviews,
  getOfficerReview,
  decideOfficerReview
} from "../../services/officerReviewService.js";

const API_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000/api";

// ==================== SECURE PHOTO ====================

function EvidencePhoto({ mediaId }) {
  const [src, setSrc] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let objectUrl;

    const controller = new AbortController();

    setSrc("");
    setError("");

    if (!mediaId) {
      setError("No photograph available.");
      return;
    }

    async function loadPhoto() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please sign in again.");
        }

        const response = await fetch(
          `${API_URL}/media/${encodeURIComponent(mediaId)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        if (!response.ok) {
          throw new Error("Photograph unavailable.");
        }

        const blob = await response.blob();

        if (!blob.type.startsWith("image/")) {
          throw new Error("Invalid photograph.");
        }

        if (active) {
          objectUrl = URL.createObjectURL(blob);
          setSrc(objectUrl);
        }

      } catch (err) {
        if (active && err.name !== "AbortError") {
          setError(err.message);
        }
      }
    }

    loadPhoto();

    return () => {
      active = false;
      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [mediaId]);

  if (error) {
    return <p className="cf-error">{error}</p>;
  }

  if (!src) {
    return <p className="cf-muted">Loading photograph...</p>;
  }

  return (
    <img
      src={src}
      alt="Repair evidence"
      loading="lazy"
      style={{
        width: "100%",
        height: "220px",
        objectFit: "contain",
        borderRadius: "12px"
      }}
    />
  );
}

// ==================== OFFICER REVIEWS ====================

export default function OfficerReviews() {

  const [reviews, setReviews] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [review, setReview] = useState(null);

  const [filter, setFilter] = useState("Pending");
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);

  // ==================== LOAD REVIEW LIST ====================

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      setLoading(true);
      setError("");

      try {
        const data = await getOfficerReviews(filter);

        if (!Array.isArray(data)) {
          throw new Error("Invalid review response.");
        }

        if (active) {
          setReviews(data);
        }

      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to load reviews."
          );
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadReviews();

    return () => {
      active = false;
    };

  }, [filter, reload]);

  // ==================== LOAD REVIEW DETAILS ====================

  useEffect(() => {

    let active = true;

    setReview(null);
    setReason("");
    setDetailError("");

    if (!selectedId) {
      setDetailLoading(false);
      return;
    }

    async function loadReview() {
      setDetailLoading(true);

      try {
        const data = await getOfficerReview(selectedId);

        if (!data?.id) {
          throw new Error("Review not found.");
        }

        if (active) {
          setReview(data);
        }

      } catch (err) {
        if (active) {
          setDetailError(
            err.message || "Unable to load review details."
          );
        }

      } finally {
        if (active) {
          setDetailLoading(false);
        }
      }
    }

    loadReview();

    return () => {
      active = false;
    };

  }, [selectedId, reload]);

  // ==================== REVIEW DECISION ====================

  const evidence = Array.isArray(review?.evidence)
    ? review.evidence
    : [];

  const hasAfterPhoto = evidence.some(
    item => item.type === "AFTER" && item.mediaId
  );

  const canDecide =
    review?.decision === "Pending" &&
    review?.complaintStatus === "Awaiting approval";

  async function submitDecision(decision) {

    if (!canDecide || busy) return;

    setDetailError("");
    setMessage("");

    if (decision === "Returned" && !reason.trim()) {
      setDetailError(
        "Enter a reason for returning the repair."
      );
      return;
    }

    if (decision === "Approved" && !hasAfterPhoto) {
      setDetailError(
        "A completion photograph is required."
      );
      return;
    }

    const confirmed = window.confirm(
      decision === "Approved"
        ? "Approve this repair and mark the complaint as resolved?"
        : "Return this complaint for further repair?"
    );

    if (!confirmed) return;

    setBusy(true);

    try {

      await decideOfficerReview(
        review.id,
        decision,
        reason
      );

      setMessage(
        decision === "Approved"
          ? "Repair approved successfully."
          : "Complaint returned for correction."
      );

      setSelectedId(null);
      setReview(null);
      setReason("");
      setReload(n => n + 1);

    } catch (err) {

      setDetailError(
        err.message || "Unable to submit decision."
      );

    } finally {

      setBusy(false);

    }
  }

  function changeFilter(value) {
    setFilter(value);
    setSelectedId(null);
    setReview(null);
    setMessage("");
  }

  // ==================== USER INTERFACE ====================

  return (
    <div
      className="cf-page-enter"
      style={{
        display: "grid",
        gap: "20px",
        minWidth: 0
      }}
    >

      {/* PAGE HEADING */}

      <div className="cf-page-heading">

        <span className="cf-eyebrow">
          OFFICER / QUALITY ASSURANCE
        </span>

        <h1>Evidence review and approvals</h1>

        <p>
          Inspect completed repair work before
          confirming complaint resolution.
        </p>

      </div>

      {/* FILTER AND REFRESH */}

      <section className="cf-panel cf-form">

        <label>

          Review status

          <select
            value={filter}
            onChange={e => changeFilter(e.target.value)}
            disabled={busy}
          >

            <option value="Pending">Pending reviews</option>

            <option value="Approved">Approved reviews</option>

            <option value="Returned">Returned reviews</option>

            <option value="all">All reviews</option>

          </select>

        </label>

        <button
          type="button"
          className="cf-button"
          disabled={loading || busy}
          onClick={() => setReload(n => n + 1)}
        >

          <RefreshCw size={17} />

          {loading ? "Loading..." : "Refresh reviews"}

        </button>

      </section>

      {/* SUCCESS AND ERROR MESSAGES */}

      {message && (
        <p className="cf-success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="cf-error" role="alert">
          {error}
        </p>
      )}

      {/* REVIEW LIST */}

      {loading ? (

        <section className="cf-panel cf-empty">

          <RefreshCw size={30} />

          <p role="status">Loading review requests...</p>

        </section>

      ) : error ? (

        <section className="cf-panel cf-empty">

          <AlertTriangle size={30} />

          <h2>Unable to load review requests</h2>

        </section>

      ) : reviews.length === 0 ? (

        <section className="cf-panel cf-empty">

          <ShieldCheck size={40} />

          <h2>No reviews found</h2>

          <p>
            Review requests will appear here after
            administrators submit completed repair work.
          </p>

        </section>

      ) : (

        <div className="cf-action-grid">

          {reviews.map(item => (

            <article
              key={item.id}
              className="cf-panel cf-admin-card"
            >

              <ClipboardCheck size={26} />

              <h3>Repair verification</h3>

              <p>
                <strong>Decision:</strong> {item.decision}
              </p>

              <p>
                <strong>Priority:</strong> {item.priority}
              </p>

              <p style={{ overflowWrap: "anywhere" }}>

                <strong>Complaint:</strong>{" "}

                {item.complaintId}

              </p>

              <p className="cf-muted">

                {item.completionNote ||
                  "No completion note available."}

              </p>

              <small>

                {item.requestedAt
                  ? new Date(item.requestedAt)
                      .toLocaleString("en-IN")
                  : ""}

              </small>

              <button
                type="button"
                className="cf-button"
                disabled={busy}
                onClick={() => setSelectedId(item.id)}
              >

                Review evidence

                <ArrowRight size={17} />

              </button>

            </article>

          ))}

        </div>

      )}

      {/* SELECTED REVIEW */}

      {selectedId && (

        <section className="cf-panel cf-page-enter">

          <div className="cf-admin-toolbar">

            <h2>Review details</h2>

            <button
              type="button"
              className="cf-button"
              disabled={busy}
              onClick={() => setSelectedId(null)}
            >

              <X size={17} />

              Close

            </button>

          </div>

          {detailError && (
            <p className="cf-error" role="alert">
              {detailError}
            </p>
          )}

          {detailLoading ? (

            <p role="status">
              Loading repair evidence...
            </p>

          ) : review && review.id === selectedId ? (

            <>

              <div className="c2-stack">

                <p style={{ overflowWrap: "anywhere" }}>
                  <strong>Complaint ID:</strong>{" "}
                  {review.complaintId}
                </p>

                <p>
                  <strong>Complaint status:</strong>{" "}
                  {review.complaintStatus}
                </p>

                <p>
                  <strong>Review decision:</strong>{" "}
                  {review.decision}
                </p>

                <Link
                  className="c2-link"
                  to={`/officer/complaints/${encodeURIComponent(
                    review.complaintId
                  )}`}
                >

                  View original complaint

                  <ArrowRight size={17} />

                </Link>

                <h3>Completion report</h3>

                <p>
                  {review.completionNote ||
                    "No completion report available."}
                </p>

                {review.decisionReason && (

                  <p>
                    <strong>Decision reason:</strong>{" "}
                    {review.decisionReason}
                  </p>

                )}

              </div>

              {/* EVIDENCE PHOTOGRAPHS */}

              <h2>Repair photographs</h2>

              {evidence.length === 0 ? (

                <div className="cf-empty">

                  <Image size={32} />

                  <p>No repair photographs available.</p>

                </div>

              ) : (

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                    gap: "16px"
                  }}
                >

                  {evidence.map(item => (

                    <article
                      key={item.id}
                      className="cf-panel c2-stack"
                    >

                      <h3>

                        {item.type === "BEFORE"
                          ? "Before repair"
                          : item.type === "AFTER"
                            ? "After repair"
                            : "Repair progress"}

                      </h3>

                      <EvidencePhoto mediaId={item.mediaId} />

                      <p className="cf-muted">
                        {item.note || "No additional note."}
                      </p>

                    </article>

                  ))}

                </div>

              )}

              {/* APPROVAL FORM */}

              {canDecide && (

                <div className="cf-form c2-stack">

                  <h2>Officer decision</h2>

                  {!hasAfterPhoto && (

                    <p className="cf-error">

                      Approval requires an after-repair
                      photograph.

                    </p>

                  )}

                  <label>

                    Review remarks

                    <textarea
                      value={reason}
                      onChange={e => setReason(e.target.value)}
                      rows={4}
                      maxLength={2000}
                      disabled={busy}
                      placeholder="Enter review remarks or explain why the repair must be returned."
                    />

                  </label>

                  <p className="cf-small">

                    Remarks are optional for approval
                    but required when returning a repair.

                  </p>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "12px"
                    }}
                  >

                    <button
                      type="button"
                      className="cf-button"
                      disabled={busy || !hasAfterPhoto}
                      onClick={() => submitDecision("Approved")}
                    >

                      <CheckCircle2 size={19} />

                      {busy ? "Processing..." : "Approve repair"}

                    </button>

                    <button
                      type="button"
                      className="cf-button"
                      disabled={busy || !reason.trim()}
                      onClick={() => submitDecision("Returned")}
                    >

                      <RotateCcw size={19} />

                      Return for correction

                    </button>

                  </div>

                </div>

              )}

              {!canDecide && (

                <p className="cf-muted">

                  This review is no longer awaiting a decision.

                </p>

              )}

            </>

          ) : (

            <p className="cf-muted">
              Review details unavailable. Refresh to retry.
            </p>

          )}

        </section>

      )}

    </div>
  );
}
