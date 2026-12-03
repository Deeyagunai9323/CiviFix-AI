
import { api } from "./api.js";

// GET ALL REVIEWS

export async function getOfficerReviews(decision = "Pending") {
  const response = await api.get(
    `/officer/reviews?decision=${encodeURIComponent(decision)}`
  );

  return response.data;
}

// GET REVIEW DETAILS

export async function getOfficerReview(id) {
  const response = await api.get(
    `/officer/reviews/${encodeURIComponent(id)}`
  );

  return response.data;
}

// APPROVE OR RETURN REPAIR

export async function decideOfficerReview(id, decision, reason) {
  return api.patch(
    `/officer/reviews/${encodeURIComponent(id)}/decision`,
    {
      decision,
      reason: reason.trim()
    }
  );
}

