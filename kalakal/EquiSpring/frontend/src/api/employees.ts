import api from './axios';

export interface Department {
    id: number;
    name: string;
    code: string;
    contact_number: string | null;
}

export interface Employee {
    id: number;
    eid: string;
    name: string;
    department_id: number | null;
    Department?: Department;
    status: string;
    resubmit_count: number;
    reprint_count: number;
    date_of_hire: string;
    created_at: string;
    updated_at?: string;
    photo_url?: string;
    signature_url?: string;
    qr_code?: string;
    emergency_contact?: string;
    remarks?: string;
}

export const getEmployees = async (params?: Record<string, any>) => {
    const response = await api.get('/employees', { params });
    return response.data;
};

export const getEmployee = async (id: number | string) => {
    const response = await api.get(`/employees/${id}`);
    return response.data;
};

export const createEmployee = async (data: any) => {
    const response = await api.post('/employees', data);
    return response.data;
};

export const updateEmployee = async (id: number, data: any) => {
    const response = await api.put(`/employees/${id}`, data);
    return response.data;
};

export const deleteEmployee = async (id: number) => {
    const response = await api.delete(`/employees/${id}`);
    return response.data;
};