const ExclusiveSection = require('../models/ExclusiveSection');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { removeUploads } = require('../utils/files');
const { str, isSafeUrl } = require('../utils/validators');

const isTrue = (v) => v === true || v === 'true' || v === '1' || v === 'on';
const imgPath = (file) => (file ? `/uploads/exclusive/${file.filename}` : undefined);

// GET /api/exclusive-section  (public) - returns the section only when it is enabled and has an image
const getPublic = asyncHandler(async (req, res) => {
  const s = await ExclusiveSection.getSingleton();
  if (!s.enabled || !s.image) return res.json({ enabled: false });
  res.json({
    enabled: true, image: s.image, heading: s.heading, description: s.description,
    buttonLabel: s.buttonLabel, redirectUrl: s.redirectUrl,
  });
});

// GET /api/exclusive-section/admin  (admin) - always the full record
const getAdmin = asyncHandler(async (req, res) => res.json(await ExclusiveSection.getSingleton()));

// PUT /api/exclusive-section  (admin, multipart: image?, heading, description, buttonLabel, redirectUrl, enabled)
const update = asyncHandler(async (req, res) => {
  const newImage = imgPath(req.file);
  try {
    const s = await ExclusiveSection.getSingleton();
    const b = req.body;
    const redirectUrl = b.redirectUrl !== undefined ? str(b.redirectUrl, 500) : s.redirectUrl;
    if (redirectUrl && !isSafeUrl(redirectUrl)) throw new HttpError(400, 'Redirect URL must start with http://, https:// or / (for a page on this site)');
    const buttonLabel = b.buttonLabel !== undefined ? str(b.buttonLabel, 30) : s.buttonLabel;
    if (buttonLabel && !redirectUrl) throw new HttpError(400, 'Add a redirect URL for the button');
    const enabled = b.enabled !== undefined ? isTrue(b.enabled) : s.enabled;
    if (enabled && !newImage && !s.image) throw new HttpError(400, 'Upload an image before enabling the section');

    const oldImage = s.image;
    if (b.heading !== undefined) s.heading = str(b.heading, 100);
    if (b.description !== undefined) s.description = str(b.description, 500);
    s.buttonLabel = buttonLabel;
    s.redirectUrl = redirectUrl;
    s.enabled = enabled;
    if (newImage) s.image = newImage;
    await s.save();
    if (newImage && oldImage) removeUploads([oldImage]);
    res.json(s);
  } catch (err) {
    removeUploads([newImage]);
    throw err;
  }
});

module.exports = { getPublic, getAdmin, update };
