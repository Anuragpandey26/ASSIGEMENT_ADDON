import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const serverError = error.response?.data?.error;
    const normalized = new Error(
      serverError?.message || error.message || 'Network request failed'
    );
    normalized.code = serverError?.code || 'REQUEST_ERROR';
    normalized.status = error.response?.status;
    normalized.details = serverError?.details || null;
    return Promise.reject(normalized);
  }
);

export default apiClient;
