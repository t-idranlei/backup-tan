import api from './axios';

export const getVisibleSites = async (): Promise<{ success: boolean; data: string[] }> => {
    const response = await api.get('/sites/visible');
    return response.data;
};