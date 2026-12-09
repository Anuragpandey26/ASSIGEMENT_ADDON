import apiClient from './client';

export async function getLandingPageConfig(eventId) {
  const res = await apiClient.get(`/events/${eventId}/landing-page`);
  return res.data;
}

export async function updateLandingPageConfig(eventId, payload) {
  const res = await apiClient.put(`/events/${eventId}/landing-page`, payload);
  return res.data.landingPage;
}

export async function uploadLandingPageImage(eventId, file) {
  const formData = new FormData();
  formData.append('image', file);
  const res = await apiClient.post(`/events/${eventId}/landing-page/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.url;
}
