import api from './api';

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export const getProducts = (params = {}) => api.get('/products', { params }).then((r) => r.data);
export const getProduct = (id) => api.get(`/products/${id}`).then((r) => r.data);
export const createProduct = (formData) => api.post('/products', formData, multipart).then((r) => r.data);
export const updateProduct = (id, formData) => api.put(`/products/${id}`, formData, multipart).then((r) => r.data);
export const deleteProduct = (id) => api.delete(`/products/${id}`).then((r) => r.data);
