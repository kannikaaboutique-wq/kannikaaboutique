const multer = require('multer');
const HttpError = require('../utils/httpError');
const { uploadImage, deleteImage } = require('../utils/cloudinary');

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB per image
const MAX_PRODUCT_IMAGES = 10;

const fileFilter = (req, file, cb) => {
  if (!ALLOWED[file.mimetype]) return cb(new HttpError(400, 'Only JPG, PNG or WEBP images are allowed'));
  cb(null, true);
};

const buildUploader = (limits) => {
  return multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: { fileSize: MAX_SIZE, ...limits },
  });
};

const uploadCarouselImage = buildUploader({ files: 1 }).single('image');
const uploadCategoryImage = buildUploader({ files: 1 }).single('image');
const uploadProductImages = buildUploader({ files: MAX_PRODUCT_IMAGES }).array('images', MAX_PRODUCT_IMAGES);

// ---- Added for the e-commerce features -------------------------------------------------
const MAX_RETURN_IMAGES = 5;
// Public (shown on the website): UPI QR code and the "Exclusive Kannikaa" image
const uploadQrImage = buildUploader({ files: 1 }).single('qrImage');
const uploadExclusiveImage = buildUploader({ files: 1 }).single('image');
const uploadPaymentProof = buildUploader({ files: 1 }).single('paymentScreenshot');
const uploadReturnImages = buildUploader({ files: MAX_RETURN_IMAGES }).array('images', MAX_RETURN_IMAGES);

// The MIME type sent by a browser can be faked, so also check the file's real signature.
const SIGNATURES = [
  (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, // JPEG
  (b) => b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG', // PNG
  (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP', // WEBP
];
const looksLikeImage = (file) => {
  return Boolean(file.buffer) && SIGNATURES.some((check) => check(file.buffer.subarray(0, 12)));
};

// Validate file bytes before sending them to Cloudinary.
const verifyImages = (req, res, next) => {
  const files = [].concat(req.file || [], req.files || []);
  if (files.every((file) => looksLikeImage(file))) return next();
  next(new HttpError(400, 'One of the files is not a valid JPG, PNG or WEBP image'));
};

const uploadToCloudinary = (folder, { privateAsset = false } = {}) => async (req, res, next) => {
  const files = [].concat(req.file || [], req.files || []);
  const uploaded = [];
  try {
    for (const file of files) {
      const result = await uploadImage(file.buffer, folder, { privateAsset });
      file.path = result.secure_url;
      file.filename = result.public_id;
      uploaded.push(result.public_id);
    }
    next();
  } catch (error) {
    await Promise.all(uploaded.map((publicId) => deleteImage(publicId, { privateAsset }).catch((cleanupError) => {
      console.error('Failed to clean up an incomplete Cloudinary upload:', cleanupError.message);
    })));
    next(error);
  }
};

module.exports = {
  uploadCarouselImage, uploadCategoryImage, uploadProductImages, MAX_PRODUCT_IMAGES,
  uploadQrImage, uploadExclusiveImage, uploadPaymentProof, uploadReturnImages, verifyImages,
  uploadToCloudinary, MAX_RETURN_IMAGES,
};
