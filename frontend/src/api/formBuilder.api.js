import apiClient from './client';

export async function getFormFields(eventId) {
  const res = await apiClient.get(`/events/${eventId}/form-fields`);
  return res.data.fields;
}

export async function saveFormFields(eventId, fields) {
  const res = await apiClient.put(`/events/${eventId}/form-fields`, { fields });
  return res.data.fields;
}
