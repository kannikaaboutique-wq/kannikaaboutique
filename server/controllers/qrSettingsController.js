const PaymentSettings = require('../models/PaymentSettings');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { removeUploads } = require('../utils/files');
const { str } = require('../utils/validators');

const UPI_RE = /^[A-Za-z0-9._-]{2,64}@[A-Za-z][A-Za-z0-9.-]{1,30}$/;
const isTrue = (v) => v === true || v === 'true' || v === '1' || v === 'on';
const qrPath = (file) => (file ? `/uploads/qr/${file.filename}` : undefined);

// GET /api/admin/qr-settings
const getQrSettings = asyncHandler(async (req, res) => res.json(await PaymentSettings.getSingleton()));

// PUT /api/admin/qr-settings  (multipart: qrImage?, upiId, instructions, enabled)
const updateQrSettings = asyncHandler(async (req, res) => {
  const newImage = qrPath(req.file);
  try {
    const s = await PaymentSettings.getSingleton();
    const upiId = req.body.upiId !== undefined ? str(req.body.upiId, 80) : s.upiId;
    if (upiId && !UPI_RE.test(upiId)) throw new HttpError(400, 'Enter a valid UPI ID, e.g. name@bank');
    const enabled = req.body.enabled !== undefined ? isTrue(req.body.enabled) : s.enabled;
    if (enabled && !newImage && !s.qrImage) throw new HttpError(400, 'Upload a QR code before enabling manual UPI payment');

    const oldImage = s.qrImage;
    s.upiId = upiId;
    if (req.body.instructions !== undefined) s.instructions = str(req.body.instructions, 1500);
    s.enabled = enabled;
    if (newImage) s.qrImage = newImage;
    await s.save();
    if (newImage && oldImage) removeUploads([oldImage]);
    res.json(s);
  } catch (err) {
    removeUploads([newImage]);
    throw err;
  }
});

module.exports = { getQrSettings, updateQrSettings };
