import { api } from "./api.js";

export async function getOfficerAnalytics() {
  const response = await api.get("/officer/analytics");
  return response.data;
}