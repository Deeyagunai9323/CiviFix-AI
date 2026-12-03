
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

// Common API request function
export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),

      ...(token ? { Authorization: `Bearer ${token}` } : {}),

      ...(options.headers || {}),
    },
  });

  let data;

  try {
    data = await response.json();
  } catch {
    if (response.status === 204) return null;
    throw new Error(`Invalid response from server (${response.status})`);
  }

  if (!response.ok || data?.success === false) {
    throw new Error(
      data?.message || `Request failed (${response.status})`
    );
  }

  return data;
}

// Common API methods
export const api = {
  // Fetch data
  get: (endpoint) =>
    apiRequest(endpoint, {
      method: "GET",
    }),

  // Create data
  post: (endpoint, body) =>
    apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Update existing data
  put: (endpoint, body) =>
    apiRequest(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  // Partially update data
  patch: (endpoint, body) =>
    apiRequest(endpoint, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  // Delete data
  delete: (endpoint) =>
    apiRequest(endpoint, {
      method: "DELETE",
    }),

  // Upload images, audio and files
  upload: (endpoint, formData) =>
    apiRequest(endpoint, {
      method: "POST",
      body: formData,
    }),
};
