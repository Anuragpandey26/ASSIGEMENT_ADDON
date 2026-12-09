import apiClient from './client';

export async function getEventRegistrationStats(eventId) {
  const res = await apiClient.get(`/events/${eventId}/registrations/stats`);
  return res.data;
}

export async function listEventParticipants(eventId, params = {}) {
  const res = await apiClient.get(`/events/${eventId}/registrations`, { params });
  return res.data;
}

export async function getParticipantDetail(eventId, regId) {
  const res = await apiClient.get(`/events/${eventId}/registrations/${regId}`);
  return res.data;
}

export function buildCsvExportUrl(eventId, params = {}) {
  const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') search.set(k, v);
  });
  const qs = search.toString();
  return `${base}/events/${eventId}/registrations/export${qs ? `?${qs}` : ''}`;
}
