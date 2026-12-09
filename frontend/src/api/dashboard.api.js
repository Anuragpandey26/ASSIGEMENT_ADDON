import apiClient from './client';

export async function fetchDashboardSummary() {
  const res = await apiClient.get('/dashboard/summary');
  return res.data;
}
