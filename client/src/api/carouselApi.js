import api from './api';

// Public, read-only. Users cannot add/edit/delete carousel images.
export const getCarouselImages = () => api.get('/carousel').then((r) => r.data);
