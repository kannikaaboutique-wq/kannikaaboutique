import api from './api';

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export const getCategories = () => api.get('/categories').then((r) => r.data);
export const createCategory = (formData) => api.post('/categories', formData, multipart).then((r) => r.data);
export const updateCategory = (id, formData) => api.put(`/categories/${id}`, formData, multipart).then((r) => r.data);
export const deleteCategory = (id) => api.delete(`/categories/${id}`).then((r) => r.data);
