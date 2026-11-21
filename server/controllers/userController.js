const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { EMAIL_RE, MOBILE_RE, normalizeMobile, str } = require('../utils/validators');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone || '', role: u.role, createdAt: u.createdAt });

// GET /api/users/profile
const getProfile = asyncHandler(async (req, res) => res.json({ user: publicUser(req.user) }));

// PUT /api/users/profile  { name, email, phone }
const updateProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120).toLowerCase();
  const phone = normalizeMobile(req.body.phone);

  if (!name) throw new HttpError(400, 'Name is required');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'A valid email is required');
  if (phone && !MOBILE_RE.test(phone)) throw new HttpError(400, 'Enter a valid 10-digit mobile number');

  if (email !== user.email && (await User.exists({ email, _id: { $ne: user._id } }))) {
    throw new HttpError(409, 'Email is already registered');
  }
  user.name = name;
  user.email = email;
  user.phone = phone;
  await user.save();
  res.json({ user: publicUser(user) });
});

// PUT /api/users/change-password  { currentPassword, newPassword }
const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  if (!currentPassword || !newPassword) throw new HttpError(400, 'Current and new password are required');
  if (newPassword.length < 6) throw new HttpError(400, 'New password must be at least 6 characters');
  if (newPassword === currentPassword) throw new HttpError(400, 'New password must be different from the current one');

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) throw new HttpError(400, 'Current password is incorrect');
  user.password = newPassword; // hashed by the pre-save hook
  await user.save();
  res.json({ message: 'Password changed successfully' });
});

module.exports = { getProfile, updateProfile, changePassword, publicUser };
