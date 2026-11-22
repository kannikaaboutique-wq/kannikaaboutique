const cloudinary = require('cloudinary').v2;
const HttpError = require('./httpError');

const configure = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new HttpError(
      500,
      'Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to server/.env, then restart the server.'
    );
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });
};

const uploadImage = (buffer, folder) => {
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `boutique/${folder}`, resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        if (!result || !result.secure_url || !result.public_id) {
          return reject(new Error('Cloudinary returned an incomplete upload result'));
        }
        resolve(result);
      }
    );
    stream.end(buffer);
  });
};

const deleteImage = async (publicId) => {
  configure();
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error(`Cloudinary deletion failed: ${result.result}`);
  }
};

const publicIdFromUrl = (value) => {
  try {
    const url = new URL(value);
    if (url.hostname !== 'res.cloudinary.com') return null;
    const parts = url.pathname.split('/').filter(Boolean);
    const uploadIndex = parts.indexOf('upload');
    if (uploadIndex < 0) return null;
    const assetParts = parts.slice(uploadIndex + 1);
    if (assetParts[0] && /^v\d+$/.test(assetParts[0])) assetParts.shift();
    if (!assetParts.length) return null;
    assetParts[assetParts.length - 1] = assetParts[assetParts.length - 1].replace(/\.[^.]+$/, '');
    return assetParts.join('/');
  } catch {
    return null;
  }
};

module.exports = { uploadImage, deleteImage, publicIdFromUrl };
