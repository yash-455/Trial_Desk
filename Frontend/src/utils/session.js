export function getSession() {
  return JSON.parse(localStorage.getItem("trialdesk_session") || "null");
}

export function getUserRole(session = getSession()) {
  return String(session?.role || session?.user_role || session?.type || "").toLowerCase();
}

export function isAdminSession(session = getSession()) {
  return getUserRole(session) === "admin";
}
