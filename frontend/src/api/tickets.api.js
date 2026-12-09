import apiClient from './client';

export async function getEventTickets(eventId) {
  const res = await apiClient.get(`/events/${eventId}/tickets`);
  return res.data;
}

export async function updateTicketSettings(eventId, payload) {
  const res = await apiClient.put(`/events/${eventId}/tickets/settings`, payload);
  return res.data.settings;
}

export async function createTicketCategory(eventId, payload) {
  const res = await apiClient.post(`/events/${eventId}/tickets`, payload);
  return res.data.category;
}

export async function updateTicketCategory(eventId, ticketId, payload) {
  const res = await apiClient.patch(`/events/${eventId}/tickets/${ticketId}`, payload);
  return res.data.category;
}

export async function deleteTicketCategory(eventId, ticketId) {
  await apiClient.delete(`/events/${eventId}/tickets/${ticketId}`);
}
