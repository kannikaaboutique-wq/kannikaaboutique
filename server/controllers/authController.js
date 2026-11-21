const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const generateToken = require('../utils/generateToken');

const { EMAIL_RE, MOBILE_RE, normalizeMobile } = require('../utils/validators');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone || '', role: u.role });

// POST /api/auth/register  - ALWAYS creates role "user"; any role in the body is ignored.
const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const phone = normalizeMobile(req.body.phone);

  if (!name) throw new HttpError(400, 'Name is required');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'A valid email is required');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  if (phone && !MOBILE_RE.test(phone)) throw new HttpError(400, 'Enter a valid 10-digit mobile number');

  if (await User.findOne({ email })) throw new HttpError(409, 'Email is already registered');

  const user = await User.create({ name, email, phone, password, role: 'user' });
  res.status(201).json({ token: generateToken(user._id), user: publicUser(user) });
});

const authenticate = async (body) => {
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!email || !password) throw new HttpError(400, 'Email and password are required');

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new HttpError(401, 'Invalid email or password');
  }
  return user;
};

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const user = await authenticate(req.body);
  res.json({ token: generateToken(user._id), user: publicUser(user) });
});

// POST /api/auth/admin-login  - only admin accounts may sign in here
const adminLogin = asyncHandler(async (req, res) => {
  const user = await authenticate(req.body);
  if (user.role !== 'admin') throw new HttpError(403, 'This account does not have admin access');
  res.json({ token: generateToken(user._id), user: publicUser(user) });
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// POST /api/auth/logout  - JWTs are stateless; the client discards the token.
const logout = (req, res) => {
  res.json({ message: 'Logged out successfully' });
};

module.exports = { register, login, adminLogin, me, logout };
