const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "")
  || (import.meta.env.DEV ? "/api" : "");

export async function api(path, options = {}) {
  if (!API_URL) {
    throw new Error("API is not configured. Set VITE_API_URL to your deployed backend URL ending in /api.");
  }

  const token = localStorage.getItem("school-token");
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = Array.isArray(body.errors) ? body.errors : [];
    const message = [body.message, ...details].filter(Boolean).join(" ");
    throw new Error(message || `Request failed (${response.status})`);
  }
  return body;
}

export { API_URL };
