import api from './api';

// Public, read-only.
// params: { category (id or slug), search, featured, offer, minPrice, maxPrice, sort, page, limit }
export const getProducts = (params = {}) => api.get('/products', { params }).then((r) => r.data);
export const getProduct = (id) => api.get(`/products/${id}`).then((r) => r.data);
