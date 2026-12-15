import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "";

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("equitrack.token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle 401 and redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("equitrack.token");
      localStorage.removeItem("equitrack.user");
      // Redirect to login respecting the subfolder (e.g., /EquiTrack/login)
      if (!window.location.pathname.endsWith("/login")) {
        window.location.href = `${import.meta.env.BASE_URL}login`;
      }
    }
    return Promise.reject(error);
  },
);

// Opens an uploaded file (CV, 201 document) in a new tab. The API only serves files
// to logged-in users, so it's fetched with the token instead of linked directly.
export async function openFile(storedPath: string): Promise<void> {
  const tab = window.open("", "_blank"); // open first, so pop-up blockers allow it
  try {
    const res = await api.get(`/api/files/${storedPath.replace(/^\/+/, "")}`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(res.data);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}

export function extractError(err: any): string {
  return (
    err.response?.data?.error || err.message || "An unknown error occurred"
  );
}
