import api from './api';

export const getOrderStats = () => api.get('/admin/orders/stats').then((r) => r.data);
export const getOrders = (params = {}) => api.get('/admin/orders', { params }).then((r) => r.data);
export const getOrder = (id) => api.get(`/admin/orders/${id}`).then((r) => r.data.order);
export const updateOrderStatus = (id, status, note) => api.patch(`/admin/orders/${id}/status`, { status, note }).then((r) => r.data.order);

export const getPayments = (params = {}) => api.get('/admin/payments', { params }).then((r) => r.data);
export const approvePayment = (id, note) => api.post(`/admin/payments/${id}/approve`, { note }).then((r) => r.data.order);
export const rejectPayment = (id, reason) => api.post(`/admin/payments/${id}/reject`, { reason }).then((r) => r.data.order);

export const updateDispatch = (id, data) => api.patch(`/admin/dispatch/${id}`, data).then((r) => r.data.order);
