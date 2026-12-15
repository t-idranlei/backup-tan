import api from './axios';
import type {
  ApiResponse,
  ChangePasswordPayload,
  LoginCredentials,
  LoginResponse,
  User,
} from '../types/user';

export async function login(credentials: LoginCredentials): Promise<LoginResponse> {
  const res = await api.post<ApiResponse<LoginResponse>>('/api/auth/login', credentials);
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Login failed');
  }
  return res.data.data;
}

export async function getMe(): Promise<User> {
  const res = await api.get<ApiResponse<User>>('/api/auth/me');
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.message || 'Failed to fetch user');
  }
  return res.data.data;
}

export async function changePassword(payload: ChangePasswordPayload): Promise<void> {
  const res = await api.post<ApiResponse>('/api/auth/change-password', payload);
  if (!res.data.success) {
    throw new Error(res.data.message || 'Failed to change password');
  }
}

export async function logout(): Promise<void> {
  try {
    await api.post('/api/auth/logout');
  } catch {
    // ignore — client-side clear lang naman
  }
}