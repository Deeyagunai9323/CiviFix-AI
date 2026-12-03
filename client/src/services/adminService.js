
import { api } from './api.js';


// ==================== ADMIN DASHBOARD ====================

export async function getAdminDashboard() {
  const response = await api.get('/admin/dashboard');
  return response.data;
}


// ==================== ADMIN SCOPES ====================

export async function getAdminScopes() {
  const response = await api.get('/admin/scopes');
  return response.data;
}


// ==================== ADMIN COMPLAINTS ====================

export async function getAdminComplaints() {
  const response = await api.get('/admin/complaints');
  return response.data;
}


export async function getAdminComplaintDetails(id) {
  const response = await api.get(
    `/admin/complaints/${encodeURIComponent(id)}`
  );

  return response.data;
}


export async function getAdminComplaintHistory(id) {
  const response = await api.get(
    `/admin/complaints/${encodeURIComponent(id)}/history`
  );

  return response.data;
}


// ==================== WORKER MANAGEMENT ====================

export async function getAdminWorkers() {
  const response = await api.get('/admin/workers');
  return response.data;
}


export async function getAdminWorker(id) {
  const response = await api.get(
    `/admin/workers/${encodeURIComponent(id)}`
  );

  return response.data;
}


export async function createAdminWorker(data) {
  const response = await api.post(
    '/admin/workers',
    data
  );

  return response.data;
}


export async function updateAdminWorker(id, data) {
  const response = await api.patch(
    `/admin/workers/${encodeURIComponent(id)}`,
    data
  );

  return response.data;
}


export async function updateAdminWorkerStatus(id, data) {
  const response = await api.patch(
    `/admin/workers/${encodeURIComponent(id)}/status`,
    data
  );

  return response.data;
}


// ==================== WORKER ASSIGNMENTS ====================

export async function getAdminAssignments() {
  const response = await api.get('/admin/assignments');
  return response.data;
}


export async function getAdminAssignment(id) {
  const response = await api.get(
    `/admin/assignments/${encodeURIComponent(id)}`
  );

  return response.data;
}


export async function assignAdminWorker(complaintId, data) {
  const response = await api.post(
    `/admin/complaints/${encodeURIComponent(complaintId)}/assign`,
    data
  );

  return response.data;
}


// ==================== START REPAIR ====================

export async function startAdminAssignment(id) {
  const response = await api.patch(
    `/admin/assignments/${encodeURIComponent(id)}/start`,
    {}
  );

  return response.data;
}


// ==================== CANCEL ASSIGNMENT ====================

export async function cancelAdminAssignment(id, note) {
  const response = await api.patch(
    `/admin/assignments/${encodeURIComponent(id)}/cancel`,
    { note }
  );

  return response.data;
}


// ==================== REPAIR PROGRESS ====================

export async function updateAdminAssignmentProgress(id, note) {
  const response = await api.patch(
    `/admin/assignments/${encodeURIComponent(id)}/progress`,
    { note }
  );

  return response.data;
}


// ==================== LIVE ISSUE MAP ====================

export async function getAdminMap() {
  const response = await api.get('/admin/map');
  return response.data;
}


// ==================== RETRIEVE COMPLAINT EVIDENCE ====================

export async function getAdminEvidence(id) {
  const response = await api.get(
    `/admin/complaints/${encodeURIComponent(id)}/evidence`
  );

  return response.data;
}


// ==================== UPLOAD EVIDENCE PHOTOGRAPH ====================

export async function uploadAdminEvidence(photo, type) {

  // Validate evidence type
  const allowedTypes = [
    'BEFORE',
    'START',
    'PROGRESS',
    'AFTER'
  ];

  if (!allowedTypes.includes(type)) {
    throw new Error('Invalid evidence type.');
  }

  // Validate processed photograph
  if (!photo?.startsWith('data:image/jpeg;base64,')) {
    throw new Error('Select a prepared photograph.');
  }

  // Convert Base64 photograph to Blob
  const imageResponse = await fetch(photo);
  const blob = await imageResponse.blob();

  // Validate backend upload size
  if (!blob.size || blob.size > 10 * 1024 * 1024) {
    throw new Error(
      'Photograph must be smaller than 10 MB.'
    );
  }

  // Prepare multipart form data
  const formData = new FormData();

  // AFTER evidence requires COMPLETION purpose
  const purpose =
    type === 'AFTER'
      ? 'COMPLETION'
      : 'PROGRESS';

  formData.append('purpose', purpose);

  formData.append(
    'file',
    blob,
    'evidence.jpg'
  );

  // Upload photograph to backend
  const response = await api.upload(
    '/media',
    formData
  );

  const result = response.data;

  if (!result?.mediaId) {
    throw new Error(
      'Upload did not return a media ID.'
    );
  }

  return result.mediaId;
}


// ==================== ATTACH COMPLAINT EVIDENCE ====================

export async function attachAdminEvidence(id, data) {

  const response = await api.post(
    `/admin/complaints/${encodeURIComponent(id)}/evidence`,
    data
  );

  return response.data;
}


// ==================== REQUEST OFFICER APPROVAL ====================

export async function requestAdminReview(id, completionNote) {

  const response = await api.post(
    `/admin/complaints/${encodeURIComponent(id)}/request-review`,
    { completionNote }
  );

  return response.data;
}
// ==================== ADMIN NOTIFICATIONS ====================


// ==================== ADMIN NOTIFICATIONS ====================

export async function getAdminNotifications() {
  const response = await api.get('/admin/notifications');
  return response.data;
}

export async function markAdminNotificationRead(id) {
  const response = await api.patch(
    `/admin/notifications/${encodeURIComponent(id)}/read`,
    {}
  );

  window.dispatchEvent(
    new Event('civifix:notifications')
  );

  return response.data;
}

export async function markAllAdminNotificationsRead(ids) {
  for (const id of [...new Set(ids)]) {
    await markAdminNotificationRead(id);
  }
}
