import apiClient from './client';

export async function listEvents(params = {}) {
  const res = await apiClient.get('/events', { params });
  return res.data.events;
}

export async function getEventById(eventId) {
  const res = await apiClient.get(`/events/${eventId}`);
  return res.data.event;
}

export async function createEvent(formData) {
  const res = await apiClient.post('/events', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.event;
}

export async function updateEvent(eventId, formData) {
  const res = await apiClient.patch(`/events/${eventId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.event;
}

export async function updateEventStatus(eventId, status) {
  const res = await apiClient.patch(`/events/${eventId}/status`, { status });
  return res.data.event;
}

export async function deleteEvent(eventId) {
  await apiClient.delete(`/events/${eventId}`);
}
