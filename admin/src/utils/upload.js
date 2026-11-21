// Client-side checks for image uploads (the server validates again).
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_MB = 5;

export const checkImage = (file) => {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Only JPG, PNG or WEBP images are allowed';
  if (file.size > MAX_MB * 1024 * 1024) return `Each image must be smaller than ${MAX_MB} MB`;
  return '';
};

export const newKey = () =>
  (window.crypto?.randomUUID ? window.crypto.randomUUID() : `k${Date.now()}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`);
