import apiClient from './client';

export async function fetchPublicEvent(slug) {
  const res = await apiClient.get(`/public/events/${slug}`);
  return res.data;
}

export async function submitPublicRegistration(slug, formData) {
  const res = await apiClient.post(`/public/events/${slug}/register`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.registration;
}

export async function fetchRegistrationConfirmation(code, token) {
  const res = await apiClient.get(`/public/registrations/${code}`, {
    params: { token },
  });
  return res.data;
}

export async function reportPublicEvent(slug, payload) {
  const res = await apiClient.post(`/public/events/${slug}/report`, payload);
  return res.data.report;
}

export function buildTicketHtmlUrl(code, token, { download = false, autoprint = false } = {}) {
  const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  const params = new URLSearchParams({ token });
  if (download) params.set('download', '1');
  if (autoprint) params.set('autoprint', '1');
  return `${base}/public/registrations/${encodeURIComponent(code)}/ticket?${params.toString()}`;
}
