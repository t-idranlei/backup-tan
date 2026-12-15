import { api } from './client';
import type { Application, ApplicationStage } from '../types/application';

// Fetch applications for a specific MRF
export async function listApplicationsByMrf(mrfId: string): Promise<Application[]> {
  const { data } = await api.get<{ data: Application[] }>(`/api/applications/mrf/${mrfId}`);
  return data.data;
}

// Advance stage (for later)
export async function advanceStage(applicationId: string, stage: ApplicationStage): Promise<void> {
  await api.patch(`/api/applications/${applicationId}/stage`, { stage });
}

// Release application (for later)
export async function releaseApplication(applicationId: string, outcome: 'active' | 'withdrawn' | 'not_passed' | 'declined' | 'moved' | 'reserve', reason: string): Promise<void> {
  await api.patch(`/api/applications/${applicationId}/release`, { outcome, reason });
}

export async function getApplication(id: string): Promise<Application> {
  const { data } = await api.get<{ data: Application }>(`/api/applications/${id}`);
  return data.data;
}