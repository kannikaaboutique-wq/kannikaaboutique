import api from './api';

// Public: returns { enabled:false } when the section is switched off.
export const getExclusiveSection = () => api.get('/exclusive-section').then((r) => r.data);
