import { api } from "./client";

export interface Document201 {
  id: string;
  application_id: string;
  document_type_id: string;
  id_number: string | null;
  valid_until: string | null;
  file_path: string | null;
  original_seen: boolean;
  status: "missing" | "received" | "verified" | "rejected";
  verified_by: string | null;
  verified_at: string | null;
  last_followup_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  is_expired: boolean;
  document_type?: {
    id: string;
    code: string;
    name: string;
    sort_order: number;
    requires_valid_until: boolean;
  };
}

export async function getApplicationDocuments(
  applicationId: string,
): Promise<Document201[]> {
  const { data } = await api.get<{ data: Document201[] }>(
    `/api/documents/application/${applicationId}`,
  );
  return data.data;
}

export async function uploadDocument(
  documentId: string,
  formData: FormData,
): Promise<Document201> {
  const { data } = await api.post<{ data: Document201 }>(
    `/api/documents/${documentId}/upload`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data.data;
}
