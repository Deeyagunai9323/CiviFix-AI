
import { api } from './api.js';

// ==================== DASHBOARD ====================

export async function getCitizenDashboard() {
  const response = await api.get('/citizen/dashboard');
  return response.data;
}

// ==================== CATEGORIES ====================

export async function getCategories() {
  const response = await api.get('/categories');
  return response.data;
}

// ==================== DEPARTMENTS ====================

export async function getDepartments() {
  const response = await api.get('/departments');
  return response.data;
}

// ==================== PHOTO UPLOAD ====================

export async function uploadComplaintPhoto(photo) {
  if (!photo) {
    throw new Error('Please attach a photograph.');
  }

  const file = photo instanceof Blob
    ? photo
    : await fetch(photo).then(res => res.blob());

  const extensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  if (!extensions[file.type]) {
    throw new Error('Choose JPG, PNG or WebP.');
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image must be under 10 MB.');
  }

  const formData = new FormData();

  formData.append(
    'file',
    file,
    `complaint.${extensions[file.type]}`
  );

  formData.append('purpose', 'COMPLAINT');

  const response = await api.upload('/media', formData);

  if (!response.data?.mediaId) {
    throw new Error('Photo upload failed.');
  }

  return response.data;
}

// ==================== COMPLAINT ANALYSIS ====================

export async function analyzeComplaint(details) {
  const response = await api.post(
    '/citizen/complaints/analyze',
    details
  );

  return response.data;
}

// ==================== DUPLICATE DETECTION ====================

export async function findDuplicateComplaints(details) {
  const response = await api.post(
    '/citizen/complaints/duplicates',
    details
  );

  return response.data;
}

// ==================== SUBMIT COMPLAINT ====================

export async function createComplaint(details) {
  const response = await api.post(
    '/citizen/complaints',
    details
  );

  return response.data;
}

// ==================== MY COMPLAINTS ====================

export async function getMyComplaints() {
  const response = await api.get(
    '/citizen/complaints'
  );

  return response.data;
}

// ==================== COMPLAINT DETAILS ====================

export async function getComplaintDetails(id) {
  const response = await api.get(
    `/citizen/complaints/${encodeURIComponent(id)}`
  );

  return response.data;
}

// ==================== COMPLAINT HISTORY ====================

export async function getComplaintHistory(id) {
  const response = await api.get(
    `/citizen/complaints/${encodeURIComponent(id)}/history`
  );

  return response.data;
}

// ==================== FEEDBACK ====================

export async function submitComplaintFeedback(id, details) {
  const response = await api.post(
    `/citizen/complaints/${encodeURIComponent(id)}/feedback`,
    details
  );

  return response.data;
}

// ==================== REOPEN COMPLAINT ====================

export async function reopenComplaint(id, details) {
  const response = await api.post(
    `/citizen/complaints/${encodeURIComponent(id)}/reopen`,
    details
  );

  return response.data;
}

// ==================== NOTIFICATIONS ====================

// Fetch all Citizen notifications

export async function getCitizenNotifications() {
  const response = await api.get(
    '/citizen/notifications'
  );

  return response.data;
}

// ==================== MARK NOTIFICATION AS READ ====================

export async function markCitizenNotificationRead(id) {
  const response = await api.patch(
    `/citizen/notifications/${encodeURIComponent(id)}/read`,
    {}
  );

  // Refresh notification bell
  window.dispatchEvent(
    new Event('civifix:notifications')
  );

  return response.data;
}

// ==================== MARK ALL NOTIFICATIONS AS READ ====================

export async function markAllCitizenNotificationsRead(ids) {

  const results = [];

  for (const id of [...new Set(ids)]) {
    try {

      const data = await api.patch(
        `/citizen/notifications/${encodeURIComponent(id)}/read`,
        {}
      );

      results.push({
        id,
        status: 'fulfilled',
        value: data
      });

    } catch (error) {

      results.push({
        id,
        status: 'rejected',
        reason: error
      });

    }
  }

  // Synchronize notification bell
  window.dispatchEvent(
    new Event('civifix:notifications')
  );

  if (
    results.some(
      result => result.status === 'rejected'
    )
  ) {
    throw new Error(
      'Some notifications could not be marked as read.'
    );
  }

  return results;
}
