const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "")
  || (import.meta.env.DEV ? "http://localhost:5000/api" : "");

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
  if (!response.ok) throw new Error(body.message || `Request failed (${response.status})`);
  return body;
}

export { API_URL };
