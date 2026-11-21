import api from './api';

// Public, read-only
export const getCategories = () => api.get('/categories').then((r) => r.data);
