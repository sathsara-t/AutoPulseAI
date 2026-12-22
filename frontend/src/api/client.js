import axios from "axios";

const apiOrigin = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const api = axios.create({
  baseURL: `${apiOrigin}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("autopulse_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.startsWith("/login")) {
      localStorage.removeItem("autopulse_token");
      localStorage.removeItem("autopulse_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export function websocketUrl(userId, token) {
  if (apiOrigin) {
    const wsOrigin = apiOrigin.replace(/^http/, "ws");
    return `${wsOrigin}/ws/${userId}?token=${encodeURIComponent(token)}`;
  }
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${window.location.host}/ws/${userId}?token=${encodeURIComponent(token)}`;
}

export default api;
