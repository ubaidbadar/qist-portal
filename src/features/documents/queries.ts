import axios, { type AxiosProgressEvent } from 'axios';
import type { DocumentList, DocumentItem } from '@shop/shared';
import api, { apiGet, apiPost } from '../../config/api';
export interface DocumentTarget {
  customerId?: string;
  contractId?: string;
}
export const fetchDocuments = (target: DocumentTarget, cursor?: string | null) =>
  apiGet<DocumentList>('/documents', { params: { ...target, ...(cursor ? { cursor } : {}) } });
export async function uploadDocument(
  target: DocumentTarget,
  file: File,
  category: DocumentItem['category'],
  guarantorId: string,
  key: string,
  progress: (value: number) => void,
  signal: AbortSignal,
  replacesId?: string,
) {
  const item = await apiPost<DocumentItem & { directUpload?: { url: string; fields: Record<string, string> } }>(
    '/documents',
    {
      ...target,
      category,
      ...(guarantorId ? { guarantorId } : {}),
      ...(replacesId ? { replacesId } : {}),
      idempotencyKey: key,
      consent: true,
    },
    { signal, params: { transfer: 'direct' } },
  );
  if (item.processing !== 'uploading') return item;
  const onUploadProgress = (event: AxiosProgressEvent) =>
    progress(event.total ? Math.min(99, Math.round((event.loaded / event.total) * 100)) : 0);
  const contentPath = `/documents/${item._id}/content`;
  if (item.directUpload) {
    const { url, fields } = item.directUpload;
    if (new URL(url).origin !== 'https://api.cloudinary.com') throw new Error('Invalid private upload destination.');
    const body = new FormData();
    for (const [field, value] of Object.entries(fields)) body.append(field, value);
    body.append('file', file, 'document');
    const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
    // The provider request must never carry Qist authorization headers or cookies.
    await axios.post(url, body, { signal, withCredentials: false, onUploadProgress });
    const completed = await api.put<{ data: DocumentItem }>(contentPath, { bytes: file.size, sha256 },
      { signal, params: { transfer: 'direct' } });
    return completed.data.data;
  }
  const response = await api.put<{ data: DocumentItem }>(contentPath, file, {
    signal, headers: { 'Content-Type': 'application/octet-stream' }, onUploadProgress,
  });
  return response.data.data;
}
export async function documentBlob(item: DocumentItem, preview: boolean) {
  return (
    await api.get<Blob>(`/documents/${item._id}/content`, {
      responseType: 'blob',
      params: preview ? { preview: '1' } : undefined,
    })
  ).data;
}
