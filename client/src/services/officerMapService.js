import { api } from "./api.js";

export async function getOfficerMap(filters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (
      value !== "" &&
      value !== null &&
      value !== undefined
    ) {
      params.set(key, String(value));
    }
  });

  return api.get(`/officer/map?${params.toString()}`);
}