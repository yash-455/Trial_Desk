const FLOW_KEY = "trialdesk_forgot_password_flow";

function sanitizeForgotPasswordFlow(flow) {
  if (!flow || typeof flow !== "object") {
    return null;
  }

  return {
    email: flow.email || "",
    requestId: flow.requestId || flow.request_id || flow.otp_id || null,
  };
}

export function loadForgotPasswordFlow() {
  try {
    const raw = sessionStorage.getItem(FLOW_KEY);
    if (!raw) return null;
    return sanitizeForgotPasswordFlow(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveForgotPasswordFlow(flow) {
  try {
    const safeFlow = sanitizeForgotPasswordFlow(flow);
    if (!safeFlow) return;
    sessionStorage.setItem(FLOW_KEY, JSON.stringify(safeFlow));
  } catch {
    // Ignore storage failures and continue with in-memory state.
  }
}

export function clearForgotPasswordFlow() {
  try {
    sessionStorage.removeItem(FLOW_KEY);
  } catch {
    // Ignore storage failures and continue.
  }
}

export async function readApiResponse(response) {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}
