const fs = require('fs');
const path = require('path');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const {
  deleteImage, publicIdFromUrl, privateAssetFromUrl, privateDownloadUrl,
} = require('./cloudinary');

const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');
// Kept only to read/remove files created by older deployments; new uploads never write here.
const PRIVATE_ROOT = path.join(__dirname, '..', 'private-uploads');

// Deletes files given as stored paths like "/uploads/products/abc.jpg".
// Resolved paths are checked to stay inside the uploads folder.
const removeUploads = (paths = []) => {
  paths.filter(Boolean).forEach((p) => {
    const value = String(p);
    const publicId = publicIdFromUrl(value);
    if (publicId) {
      deleteImage(publicId).catch((error) => console.error('Failed to delete Cloudinary image:', error.message));
      return;
    }
    const abs = path.join(UPLOADS_ROOT, value.replace(/^\/?uploads\/?/, ''));
    if (abs.startsWith(UPLOADS_ROOT + path.sep)) fs.unlink(abs, () => {});
  });
};

// Deletes private Cloudinary assets or legacy local files.
const removePrivate = (folder, names = []) => {
  [].concat(names).filter(Boolean).forEach((n) => {
    const asset = privateAssetFromUrl(String(n));
    if (asset) {
      deleteImage(asset.publicId, { privateAsset: true })
        .catch((error) => console.error('Failed to delete private Cloudinary image:', error.message));
      return;
    }
    const abs = path.join(PRIVATE_ROOT, folder, path.basename(String(n)));
    if (abs.startsWith(PRIVATE_ROOT + path.sep)) fs.unlink(abs, () => {});
  });
};

// Streams a private Cloudinary asset or legacy local file after authorization.
const sendPrivate = async (res, folder, name) => {
  const asset = privateAssetFromUrl(String(name || ''));
  if (asset) {
    const response = await fetch(privateDownloadUrl(asset));
    if (!response.ok || !response.body) return false;
    res.set('Cache-Control', 'private, no-store');
    res.set('Content-Type', response.headers.get('content-type') || `image/${asset.format}`);
    await pipeline(Readable.fromWeb(response.body), res);
    return true;
  }

  const abs = path.join(PRIVATE_ROOT, folder, path.basename(String(name || '')));
  if (!name || !abs.startsWith(PRIVATE_ROOT + path.sep) || !fs.existsSync(abs)) return false;
  res.set('Cache-Control', 'private, no-store');
  await new Promise((resolve, reject) => {
    res.sendFile(abs, (error) => error ? reject(error) : resolve());
  });
  return true;
};

module.exports = { UPLOADS_ROOT, PRIVATE_ROOT, removeUploads, removePrivate, sendPrivate };
