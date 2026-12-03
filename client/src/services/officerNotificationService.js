
import { api } from "./api.js";

// ==================== GET NOTIFICATIONS ====================

export async function getOfficerNotifications() {
  const response = await api.get(
    "/officer/notifications"
  );

  return response.data;
}

// ==================== MARK AS READ ====================

export async function markOfficerNotificationRead(id) {
  const response = await api.patch(
    `/officer/notifications/${encodeURIComponent(id)}/read`,
    {}
  );

  window.dispatchEvent(
    new Event("civifix:notifications")
  );

  return response.data;
}
