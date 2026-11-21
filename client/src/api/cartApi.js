import api from './api';

export const getCart = () => api.get('/cart').then((r) => r.data);
export const addCartItem = (data) => api.post('/cart/items', data).then((r) => r.data);
export const updateCartItem = (itemId, quantity) => api.put(`/cart/items/${itemId}`, { quantity }).then((r) => r.data);
export const removeCartItem = (itemId) => api.delete(`/cart/items/${itemId}`).then((r) => r.data);
export const clearCart = () => api.delete('/cart').then((r) => r.data);
