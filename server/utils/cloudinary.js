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

const uploadImage = (buffer, folder, { privateAsset = false } = {}) => {
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `boutique/${folder}`,
        resource_type: 'image',
        ...(privateAsset ? { type: 'authenticated' } : {}),
      },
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

const deleteImage = async (publicId, { privateAsset = false } = {}) => {
  configure();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    ...(privateAsset ? { type: 'authenticated' } : {}),
  });
  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error(`Cloudinary deletion failed: ${result.result}`);
  }
};

const assetFromUrl = (value) => {
  try {
    const url = new URL(value);
    if (url.hostname !== 'res.cloudinary.com') return null;
    const parts = url.pathname.split('/').filter(Boolean);
    const imageIndex = parts.indexOf('image');
    const type = parts[imageIndex + 1];
    if (imageIndex < 0 || !['upload', 'authenticated'].includes(type)) return null;
    const assetParts = parts.slice(imageIndex + 2);
    if (assetParts[0] && /^s--.+--$/.test(assetParts[0])) assetParts.shift();
    if (assetParts[0] && /^v\d+$/.test(assetParts[0])) assetParts.shift();
    if (!assetParts.length) return null;
    const filename = assetParts[assetParts.length - 1];
    const extension = filename.match(/\.([^.]+)$/);
    if (!extension) return null;
    assetParts[assetParts.length - 1] = filename.slice(0, -extension[0].length);
    return { publicId: assetParts.join('/'), format: extension[1], type };
  } catch {
    return null;
  }
};

const publicIdFromUrl = (value) => assetFromUrl(value)?.publicId || null;
const privateAssetFromUrl = (value) => {
  const asset = assetFromUrl(value);
  return asset && asset.type === 'authenticated' ? asset : null;
};

const privateDownloadUrl = ({ publicId, format }) => {
  configure();
  return cloudinary.utils.private_download_url(publicId, format, {
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 60,
  });
};

module.exports = { uploadImage, deleteImage, publicIdFromUrl, privateAssetFromUrl, privateDownloadUrl };
