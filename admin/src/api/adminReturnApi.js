import api from './api';

export const getReturns = (params = {}) => api.get('/admin/returns', { params }).then((r) => r.data);
export const updateReturn = (id, data) => api.patch(`/admin/returns/${id}`, data).then((r) => r.data.request);
