const HttpError = require('../utils/httpError');

const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new HttpError(403, 'Access denied, admin only'));
  }
  next();
};

module.exports = { adminOnly };
