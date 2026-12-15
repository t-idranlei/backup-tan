import { api } from './client';
import { type Applicant } from '../types/application';

export interface PoolPayload {
  applicant_id?: string; // Kung existing applicant
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  mobile?: string;
  email?: string;
  city?: string;
  source?: string;
  mrf_id: string;
  start_at_stage?: 'pooled' | 'final_interview';
}

export interface PoolResponse {
  applicant: Applicant;
  application: {
    id: string;
    mrf_id: string;
    stage: string;
  };
}

// Idagdag sa dulo ng file
export interface ParsedCvResult {
  first_name: string;
  middle_name: string;
  last_name: string;
  mobile: string;
  email: string;
  city: string;
  suggested_position: string;
  reasoning: string;
}

export async function parseCv(file: File): Promise<ParsedCvResult> {
  const formData = new FormData();
  formData.append('cv', file);
  
  // FIXED: Nilagyan ng /api, at tinaggihan ang timeout to 180s (3 mins) para hindi mag-cutoff habang nag-iisip si Ollama
  const res = await api.post('/api/applicants/parse-cv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000, 
  });
  
  return res.data.data;
}

export async function searchApplicants(q: string): Promise<Applicant[]> {
  if (!q || q.length < 2) return [];
  const { data } = await api.get<{ data: Applicant[] }>('/api/applicants/search', {
    params: { q },
  });
  return data.data;
}

export async function browseApplicants(): Promise<Applicant[]> {
  const { data } = await api.get<{ data: Applicant[] }>('/api/applicants/search');
  return data.data;
}

// Always sent as multipart so an optional CV can ride along with the fields.
export async function poolApplicant(payload: PoolPayload, cv?: File | null): Promise<PoolResponse> {
  const formData = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined && value !== null) formData.append(key, String(value));
  }
  if (cv) formData.append('cv', cv);

  const { data } = await api.post<{ data: PoolResponse }>('/api/applicants/pool', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000, // the 15s default is too short for a 10 MB CV on a slow line
  });
  return data.data;
}

// Idagdag sa dulo ng file
export interface ImportRowResult {
  row: number;
  status: 'ready' | 'fix_needed' | 'on_file' | 'already_pooled';
  errors?: string[];
  data: any;
  mrf_id?: string;
  site_name?: string;
  existing_applicant_id?: string;
  existing_applicant_number?: string;
  existing_mrf_number?: string;
}

export interface ImportCheckResponse {
  summary: { 
    total: number; 
    ready: number; 
    fix_needed: number;
    on_file: number;
    already_pooled: number;
  };
  data: ImportRowResult[];
}

export async function downloadImportTemplate() {
  const res = await api.get('/api/applicants/import/template', {
    responseType: 'blob', // Para maka-download ng file
  });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'equitrack_import_template.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function checkImportCsv(file: File): Promise<ImportCheckResponse> {
  const formData = new FormData();
  formData.append('csv', file);
  const res = await api.post('/api/applicants/import/check', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function commitImportCsv(file: File, decisions: Record<string, string>): Promise<{ message: string }> {
  const formData = new FormData();
  formData.append('csv', file);
  formData.append('decisions', JSON.stringify(decisions));
  
  const res = await api.post('/api/applicants/import/commit', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000, 
  });
  return res.data;
}