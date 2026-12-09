import apiClient from './client';

export async function loginAdmin(credentials) {
  const res = await apiClient.post('/admin/auth/login', credentials);
  return res.data.admin;
}

export async function logoutAdmin() {
  await apiClient.post('/admin/auth/logout');
}

export async function fetchCurrentAdmin() {
  const res = await apiClient.get('/admin/auth/me');
  return res.data.admin;
}

export async function fetchAdminStats() {
  const res = await apiClient.get('/admin/stats');
  return res.data.stats;
}

export async function fetchAdminOrganizations(params = {}) {
  const res = await apiClient.get('/admin/organizations', { params });
  return res.data.organizations;
}

export async function updateAdminOrganizationStatus(orgId, is_active) {
  const res = await apiClient.patch(`/admin/organizations/${orgId}/status`, { is_active });
  return res.data.organization;
}

export async function fetchAdminEvents(params = {}) {
  const res = await apiClient.get('/admin/events', { params });
  return res.data.events;
}

export async function moderateAdminEvent(eventId, payload) {
  const res = await apiClient.patch(`/admin/events/${eventId}/takedown`, payload);
  return res.data.event;
}
