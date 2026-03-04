// Centralized activity logger — posts events to /api/activity
export const ACTION_TYPES = {
  LEAD_ADD: "LEAD_ADD",
  LEAD_EDIT: "LEAD_EDIT",
  LEAD_DELETE: "LEAD_DELETE",
  LEAD_EXPORT: "LEAD_EXPORT",
  LEAD_MASS_IMPORT: "LEAD_MASS_IMPORT",
  LEAD_DUPLICATE_ATTEMPT: "LEAD_DUPLICATE_ATTEMPT",
  ATTENDANCE_IN: "ATTENDANCE_IN",
  ATTENDANCE_OUT: "ATTENDANCE_OUT",
  ATTENDANCE_BREAK: "ATTENDANCE_BREAK",
  PAGE_VISIT: "PAGE_VISIT",
};

export async function logActivity({ userEmail, userName, role, action, details = {}, flag = null }) {
  try {
    await fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userEmail, userName, role, action, details, flag }),
    });
  } catch (err) {
    console.error("Activity log error:", err);
  }
}
