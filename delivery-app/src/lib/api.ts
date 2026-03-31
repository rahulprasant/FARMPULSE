import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      // Network error - server unreachable
      console.error('[API] Network error - is the Flask server running?', error.message);
    }
    return Promise.reject(error);
  }
);

export default api;
