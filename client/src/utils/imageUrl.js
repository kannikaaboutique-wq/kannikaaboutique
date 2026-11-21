// Backend returns "/uploads/carousel/xyz.jpg"; build a full URL from the API base URL.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SERVER_ORIGIN = API_URL.replace(/\/api\/?$/, '');

export const imageUrl = (path) => (path?.startsWith('http') ? path : `${SERVER_ORIGIN}${path}`);
