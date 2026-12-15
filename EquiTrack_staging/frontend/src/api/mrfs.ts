import { api } from './client';
import type { Mrf, MrfListResponse } from '../types/mrf';

export interface MrfFilters {
  q?: string;
  status?: string;
  track?: string;
}

export interface EndorseBatchResponse {
  data: {
    batch: {
      id: string;
      mrf_id: string;
      endorsed_by: string;
      endorsed_at: string;
    };
    count: number;
  };
}

export async function listMrfs(filters: MrfFilters = {}): Promise<Mrf[]> {
  const params: Record<string, string> = {};
  if (filters.q) params.q = filters.q;
  if (filters.status) params.status = filters.status;
  if (filters.track) params.track = filters.track;

  const { data } = await api.get<MrfListResponse>('/api/mrfs', { params });
  return data.data;
}

export async function getMrf(id: string): Promise<Mrf> {
  const { data } = await api.get<{ data: Mrf }>(`/api/mrfs/${id}`);
  return data.data; 
}

export async function endorseBatch(
  mrfId: string,
  payload: { batch_start?: string; batch_end?: string; trainer?: string; notes?: string }
): Promise<EndorseBatchResponse> {
  const res = await api.post(`/api/mrfs/${mrfId}/endorse-batch`, payload);
  return res.data;
}