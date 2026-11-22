import axios from 'axios';

export const TOKEN_KEY = 'boutique_admin_token';
const API_URL = import.meta.env.VITE_API_URL || 'https://kannikaaboutique-server.vercel.app/api';
// const API_URL = import.meta.env.VITE_API_URL || 'https://kannikaaboutique-be1.onrender.com/api';
// const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_URL, timeout: 15000 });

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Consistent error shape: error.message is always user-friendly
api.interceptors.response.use(
  (res) => res,
  (error) => {
    error.message =
      error.response?.data?.message ||
      (error.request ? 'Cannot reach the server. Please try again.' : error.message) ||
      'Something went wrong';
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
