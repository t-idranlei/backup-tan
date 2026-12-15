import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:7550';

// Stored upload paths are relative to the backend (e.g. "uploads/Juan_Cruz_1a2b3c4d/cv-….pdf"),
// which serves them from /uploads.
export function fileUrl(relativePath: string): string {
  return `${API_URL}/${relativePath.replace(/^\/+/, '')}`;
}

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('equitrack.token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('equitrack.token');
      localStorage.removeItem('equitrack.user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export function extractError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return (err.response?.data as { error?: string })?.error || err.message;
  }
  if (err instanceof Error) return err.message;
  return 'Unknown error';
}
