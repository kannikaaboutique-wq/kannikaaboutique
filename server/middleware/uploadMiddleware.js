const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const HttpError = require('../utils/httpError');
const { UPLOADS_ROOT, PRIVATE_ROOT } = require('../utils/files');
const { uploadImage, deleteImage } = require('../utils/cloudinary');

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB per image
const MAX_PRODUCT_IMAGES = 10;

const fileFilter = (req, file, cb) => {
  if (!ALLOWED[file.mimetype]) return cb(new HttpError(400, 'Only JPG, PNG or WEBP images are allowed'));
  cb(null, true);
};

const buildUploader = (folder, limits, root = UPLOADS_ROOT) => {
  let storage;
  if (root === PRIVATE_ROOT) {
    const dir = path.join(root, folder);
    fs.mkdirSync(dir, { recursive: true });
    storage = multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      // Extension comes from the validated mimetype, never from the user's filename.
      filename: (req, file, cb) =>
        cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ALLOWED[file.mimetype]}`),
    });
  } else {
    storage = multer.memoryStorage();
  }
  return multer({ storage, fileFilter, limits: { fileSize: MAX_SIZE, ...limits } });
};

const uploadCarouselImage = buildUploader('carousel', { files: 1 }).single('image');
const uploadCategoryImage = buildUploader('categories', { files: 1 }).single('image');
const uploadProductImages = buildUploader('products', { files: MAX_PRODUCT_IMAGES }).array('images', MAX_PRODUCT_IMAGES);

// ---- Added for the e-commerce features -------------------------------------------------
const MAX_RETURN_IMAGES = 5;
// Public (shown on the website): UPI QR code and the "Exclusive Kannikaa" image
const uploadQrImage = buildUploader('qr', { files: 1 }).single('qrImage');
const uploadExclusiveImage = buildUploader('exclusive', { files: 1 }).single('image');
// Private (customer data - never served statically)
const uploadPaymentProof = buildUploader('payments', { files: 1 }, PRIVATE_ROOT).single('paymentScreenshot');
const uploadReturnImages = buildUploader('returns', { files: MAX_RETURN_IMAGES }, PRIVATE_ROOT).array('images', MAX_RETURN_IMAGES);

// The MIME type sent by a browser can be faked, so also check the file's real signature.
const SIGNATURES = [
  (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, // JPEG
  (b) => b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG', // PNG
  (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP', // WEBP
];
const looksLikeImage = (file) => {
  if (file.buffer) return SIGNATURES.some((check) => check(file.buffer.subarray(0, 12)));
  try {
    const fd = fs.openSync(file.path, 'r');
    const buf = Buffer.alloc(12);
    fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    return SIGNATURES.some((check) => check(buf));
  } catch {
    return false;
  }
};

// Run right after an uploader. Deletes everything and rejects when any file is not a real image.
const verifyImages = (req, res, next) => {
  const files = [].concat(req.file || [], req.files || []);
  if (files.every((file) => looksLikeImage(file))) return next();
  files.forEach((f) => {
    if (f.path) fs.unlink(f.path, () => {});
  });
  next(new HttpError(400, 'One of the files is not a valid JPG, PNG or WEBP image'));
};

const uploadToCloudinary = (folder) => async (req, res, next) => {
  const files = [].concat(req.file || [], req.files || []);
  const uploaded = [];
  try {
    for (const file of files) {
      const result = await uploadImage(file.buffer, folder);
      file.path = result.secure_url;
      file.filename = result.public_id;
      uploaded.push(result.public_id);
    }
    next();
  } catch (error) {
    await Promise.all(uploaded.map((publicId) => deleteImage(publicId).catch((cleanupError) => {
      console.error('Failed to clean up an incomplete Cloudinary upload:', cleanupError.message);
    })));
    next(error);
  }
};

const UPLOAD_DIR = path.join(UPLOADS_ROOT, 'carousel');

module.exports = {
  uploadCarouselImage, uploadCategoryImage, uploadProductImages, UPLOAD_DIR, MAX_PRODUCT_IMAGES,
  uploadQrImage, uploadExclusiveImage, uploadPaymentProof, uploadReturnImages, verifyImages,
  uploadToCloudinary, MAX_RETURN_IMAGES,
};
