import api from './api';

const multipart = { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 };

export const getReturnOptions = () => api.get('/returns/options').then((r) => r.data);
export const getMyReturns = () => api.get('/returns').then((r) => r.data);
export const createReturn = (formData) => api.post('/returns', formData, multipart).then((r) => r.data);
