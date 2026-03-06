// Centralized activity logger — posts events to /api/activity
// Only BDE actions are logged; admin actions are silently skipped server-side
export const ACTION_TYPES = {
  // Auth
  LOGIN: "LOGIN",
  LOGOUT: "LOGOUT",

  // Lead actions
  LEAD_ADD: "LEAD_ADD",
  LEAD_EDIT: "LEAD_EDIT",
  LEAD_DELETE: "LEAD_DELETE",
  LEAD_EXPORT: "LEAD_EXPORT",
  LEAD_MASS_IMPORT: "LEAD_MASS_IMPORT",
  LEAD_DUPLICATE_ATTEMPT: "LEAD_DUPLICATE_ATTEMPT",

  // Attendance actions
  ATTENDANCE_IN: "ATTENDANCE_IN",
  ATTENDANCE_OUT: "ATTENDANCE_OUT",
  ATTENDANCE_BREAK: "ATTENDANCE_BREAK",

  // Objective actions
  OBJECTIVE_ADD: "OBJECTIVE_ADD",
  OBJECTIVE_COMPLETE: "OBJECTIVE_COMPLETE",
  OBJECTIVE_SUBMIT: "OBJECTIVE_SUBMIT",

  // Weekly goal actions
  WEEKLY_GOAL_SUBMIT: "WEEKLY_GOAL_SUBMIT",
  WEEKLY_REVIEW_SUBMIT: "WEEKLY_REVIEW_SUBMIT",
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
