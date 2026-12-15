import api from "./axios";

export const getSummary = async (params?: Record<string, any>) => {
  const response = await api.get("/reports/summary", { params });
  return response.data;
};

export const getMonthlyTrend = async (params?: Record<string, any>) => {
  const response = await api.get("/reports/monthly-trend", { params });
  return response.data;
};

export const getStatusBreakdown = async (params?: Record<string, any>) => {
  const response = await api.get("/reports/status-breakdown", { params });
  return response.data;
};

export const getByDepartment = async (params?: Record<string, any>) => {
  const response = await api.get("/reports/by-department", { params });
  return response.data;
};

export const getBySite = async (params?: Record<string, any>) => {
  const response = await api.get("/reports/by-site", { params });
  return response.data;
};

export const getDailyIssuance = async (params?: Record<string, any>) => {
  const response = await api.get("/reports/daily-issuance", { params });
  return response.data;
};

export const getExpiryPipeline = async (params?: Record<string, any>) => {
  const response = await api.get("/reports/expiry-pipeline", { params });
  return response.data;
};