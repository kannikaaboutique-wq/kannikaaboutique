import api from './api';

const multipart = { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 };

export const getQrSettings = () => api.get('/admin/qr-settings').then((r) => r.data);
export const saveQrSettings = (fd) => api.put('/admin/qr-settings', fd, multipart).then((r) => r.data);

export const getExclusive = () => api.get('/exclusive-section/admin').then((r) => r.data);
export const saveExclusive = (fd) => api.put('/exclusive-section', fd, multipart).then((r) => r.data);
