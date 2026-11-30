// Every call to the backend goes through here.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const TOKEN_KEY = "paisaflow_token";

// "Remember me" → localStorage (stays after closing the browser)
// otherwise     → sessionStorage (cleared when the tab closes)
export const getToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);

export const setToken = (t, remember = true) => {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  if (t) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, t);
};

// Whichever storage currently holds the session.
export const sessionStore = () =>
  localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status; // 0 = no internet / server not reachable
    this.errors = errors; // field-level errors from the backend
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Can't reach the server. Check your internet connection.",
      0,
    );
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // Session expired or invalid: tell the app to log out.
    if (res.status === 401 && token) {
      window.dispatchEvent(new Event("paisaflow:logout"));
    }
    throw new ApiError(
      data.message || "Something went wrong.",
      res.status,
      data.errors,
    );
  }
  return data;
}
