export type Role = 'Requestor' | 'Viewer' | 'Approver' | 'SuperAdmin' | 'SysAdmin';

export type Department =
  | 'Operations'
  | 'WFM'
  | 'DIO'
  | 'IT'
  | 'Finance'
  | 'Sales and Business Development'
  | 'Human Resources'
  | 'CompenBen'
  | 'Administrative'
  | 'Recruitment'
  | 'IMS'
  | 'Executive'
  | 'Training';

export type Position =
  'Assistant Manager' | 'Manager' | 'Senior Manager' | 'Recruitment Head' | 'SysAd';

export interface User {
  id: number;
  eid: string;
  name: string;
  email: string;
  username: string;
  department_id: number;
  department?: { id: number; name: string };
  position: Position;
  roles: Role[];
  must_change_password: boolean;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: unknown;
}
