import api from './api';

const multipart = { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 };

// formData holds the checkout fields + the paymentScreenshot file
export const placeOrder = (formData) => api.post('/orders', formData, multipart).then((r) => r.data);
export const getMyOrders = (params = {}) => api.get('/orders', { params }).then((r) => r.data);
export const getMyOrder = (id) => api.get(`/orders/${id}`).then((r) => r.data);
export const resubmitPaymentProof = (id, formData) => api.post(`/orders/${id}/payment-proof`, formData, multipart).then((r) => r.data);
export const getMyPayments = () => api.get('/payments/my').then((r) => r.data);
export const getQrDetails = () => api.get('/payments/qr').then((r) => r.data);
