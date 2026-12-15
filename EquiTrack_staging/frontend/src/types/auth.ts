export type Role = 'super_admin' | 'admin' | 'recruiter';

export interface User {
  id: string;
  username: string;
  role: Role;
  site_id: string | null;
  must_change_password: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export interface ApiError {
  error: string;
}
