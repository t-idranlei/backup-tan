import api from './axios';
import type { Admin } from './auth';

export interface PrintStation {
    printer_name: string;
    auto_refresh_sec: number;
    expiry_reminder: boolean;
}

export const getMySettings = async (): Promise<{ success: boolean; data: Admin }> => {
    const response = await api.get('/settings/me');
    return response.data;
};

export const getPrintStation = async (): Promise<{ success: boolean; data: PrintStation }> => {
    const response = await api.get('/settings/print-station');
    return response.data;
};

export const updatePrintStation = async (
    data: PrintStation
): Promise<{ success: boolean; data: PrintStation }> => {
    const response = await api.put('/settings/print-station', data);
    return response.data;
};

export const uploadSignature = async (
    file: Blob | File
): Promise<{ success: boolean; message: string; data: { signature_url: string } }> => {
    const formData = new FormData();
    formData.append('signature', file);
    const response = await api.post('/settings/signature', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};

export const deleteSignature = async (): Promise<{ success: boolean; message: string; data: { signature_url: null } }> => {
    const response = await api.delete('/settings/signature');
    return response.data;
};