import api from './api';

export const getCarouselImages = () => api.get('/carousel').then((r) => r.data);

export const uploadCarouselImage = (file) => {
  const fd = new FormData();
  fd.append('image', file); // the ONLY field
  return api.post('/carousel', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
};

export const deleteCarouselImage = (id) => api.delete(`/carousel/${id}`).then((r) => r.data);
