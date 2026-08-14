import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:8000";

if (import.meta.env.DEV && !import.meta.env.VITE_API_BASE_URL) {
  console.warn(
    `[TrialDesk] VITE_API_BASE_URL is not set. Falling back to ${API_BASE_URL}. ` +
      "Create a .env file in the project root to configure your backend URL."
  );
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: add token to Authorization header
api.interceptors.request.use(
  (config) => {
    // Keep any explicit Authorization header set by the caller.
    const hasAuthHeader = Boolean(config.headers?.Authorization || config.headers?.authorization);
    const session = JSON.parse(localStorage.getItem("trialdesk_session") || "null");
    const token = session?.token || localStorage.getItem("trialdesk_token") || localStorage.getItem("token");

    if (!hasAuthHeader && token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token is invalid or expired
      localStorage.removeItem("trialdesk_session");
      localStorage.removeItem("trialdesk_token");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
