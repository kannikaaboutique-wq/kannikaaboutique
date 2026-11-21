import api from './api';

// Uses the admin-only login endpoint; non-admin accounts are rejected by the server.
export const adminLogin = (data) => api.post('/auth/admin-login', data).then((r) => r.data);
export const getMe = () => api.get('/auth/me').then((r) => r.data);
export const logoutAdmin = () => api.post('/auth/logout').then((r) => r.data);
