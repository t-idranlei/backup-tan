import api from './axios';

export interface Admin {
    id: number;
    full_name: string;
    username: string;
    email: string | null;
    role: 'super_admin' | 'admin';
    site: 'Zapote' | 'Binondo' | 'Cebu' | 'Legazpi' | null;
    must_change_password: boolean;
    is_dept_head: boolean;
    signature_url: string | null;
    is_active: boolean;
    last_login: string | null;
}

interface LoginResponse {
    success: boolean;
    data: { admin: Admin; token: string };
}

interface MeResponse {
    success: boolean;
    data: Admin;
}

interface ChangePasswordResponse {
    success: boolean;
    message: string;
    data: Admin;
}

export const login = async (username: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/auth/login', { username, password });
    return response.data;
};

export const getMe = async (): Promise<MeResponse> => {
    const response = await api.get('/auth/me');
    return response.data;
};

export const changePassword = async (
    currentPassword: string,
    newPassword: string
): Promise<ChangePasswordResponse> => {
    const response = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
    });
    return response.data;
};

export const logoutApi = async () => {
    const response = await api.post('/auth/logout');
    return response.data;
};