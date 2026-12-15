import { api } from './client';
import type {
  LoginResponse,
  User,
  ChangePasswordPayload,
} from '../types/auth';

export async function login(
  username: string,
  password: string
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/api/auth/login', {
    username,
    password,
  });
  return data;
}

export async function me(): Promise<User> {
  const { data } = await api.get<User>('/api/auth/me');
  return data;
}

export async function changePassword(
  payload: ChangePasswordPayload
): Promise<void> {
  await api.post('/api/auth/change-password', payload);
}
