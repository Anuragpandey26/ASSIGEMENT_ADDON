import apiClient from './client';

export async function registerOrganization(formData) {
  const res = await apiClient.post('/auth/register', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.organization;
}

export async function loginOrganization(credentials) {
  const res = await apiClient.post('/auth/login', credentials);
  return res.data.organization;
}

export async function logoutOrganization() {
  await apiClient.post('/auth/logout');
}

export async function fetchCurrentOrganization() {
  const res = await apiClient.get('/auth/me');
  return res.data.organization;
}
