
import { api } from "./api.js";

// ==================== OFFICER DASHBOARD ====================

export async function getOfficerDashboard() {
  const response = await api.get("/officer/dashboard");
  return response.data;
}

// ==================== ADMIN MANAGEMENT ====================

export async function getOfficerAdmins() {
  const response = await api.get("/officer/admins");
  return response.data;
}

export async function createOfficerAdmin(details) {
  return api.post("/officer/admins", {
    fullName: details.fullName.trim(),
    email: details.email.trim().toLowerCase(),
    password: details.password,
    confirmPassword: details.confirmPassword
  });
}

export async function updateOfficerAdminStatus(id, active) {
  return api.patch(
    `/officer/admins/${encodeURIComponent(id)}`,
    { active }
  );
}

// ==================== DEPARTMENTS ====================

export async function getDepartments() {
  const response = await api.get("/departments");
  return response.data;
}

// ==================== WARDS ====================

export async function getOfficerWards() {
  const response = await api.get("/officer/wards");
  return response.data;
}

// ==================== ADMIN SCOPES ====================

export async function getAdminScopes() {
  const response = await api.get("/officer/scopes");
  return response.data;
}

export async function createAdminScope(details) {
  return api.post("/officer/scopes", {
    adminId: details.adminId,
    departmentId: Number(details.departmentId),
    wardId: Number(details.wardId)
  });
}

export async function updateAdminScope(id, active) {
  return api.patch(
    `/officer/scopes/${encodeURIComponent(id)}`,
    { active }
  );
}

// ==================== LIST COMPLAINTS ====================

export async function getOfficerComplaints() {
  const response = await api.get("/officer/complaints");
  return response.data;
}

// ==================== COMPLAINT DETAILS ====================

export async function getOfficerComplaint(id) {
  const response = await api.get(
    `/officer/complaints/${encodeURIComponent(id)}`
  );
  return response.data;
}

// ==================== COMPLAINT HISTORY ====================

export async function getOfficerComplaintHistory(id) {
  const response = await api.get(
    `/officer/complaints/${encodeURIComponent(id)}/history`
  );
  return response.data;
}

// ==================== COMPLAINT EVIDENCE ====================

export async function getOfficerComplaintEvidence(id) {
  const response = await api.get(
    `/officer/complaints/${encodeURIComponent(id)}/evidence`
  );
  return response.data;
}

// ==================== COMPLAINT ROUTING ====================

export async function routeOfficerComplaint(id, details) {
  return api.patch(
    `/officer/complaints/${encodeURIComponent(id)}/route`,
    {
      wardId: Number(details.wardId),
      adminId: details.adminId || null,
      reason: details.reason.trim()
    }
  );
}

// ==================== PRIORITY OVERRIDE ====================

export async function overrideOfficerPriority(id, details) {
  return api.patch(
    `/officer/complaints/${encodeURIComponent(id)}/priority`,
    {
      priority: details.priority,
      reason: details.reason.trim()
    }
  );
}
