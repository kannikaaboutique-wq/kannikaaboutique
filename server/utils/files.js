const fs = require('fs');
const path = require('path');
const { deleteImage, publicIdFromUrl } = require('./cloudinary');

const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');
// Customer payment screenshots / return photos live here. This folder is NOT served statically;
// files are only streamed through authenticated endpoints.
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

// Deletes private files given by folder + bare filename (basename() blocks path traversal).
const removePrivate = (folder, names = []) => {
  [].concat(names).filter(Boolean).forEach((n) => {
    const abs = path.join(PRIVATE_ROOT, folder, path.basename(String(n)));
    if (abs.startsWith(PRIVATE_ROOT + path.sep)) fs.unlink(abs, () => {});
  });
};

// Streams a private file to the client (callers must have already authorised the request).
const sendPrivate = (res, folder, name) => {
  const abs = path.join(PRIVATE_ROOT, folder, path.basename(String(name || '')));
  if (!name || !abs.startsWith(PRIVATE_ROOT + path.sep) || !fs.existsSync(abs)) return false;
  res.set('Cache-Control', 'private, no-store');
  res.sendFile(abs);
  return true;
};

module.exports = { UPLOADS_ROOT, PRIVATE_ROOT, removeUploads, removePrivate, sendPrivate };
