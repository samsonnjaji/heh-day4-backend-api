const { verifyAccessToken } = require('../utils/tokens');
const { fail } = require('../utils/responses');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return fail(res, 401, 'Authorization header is missing.');
  }

  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return fail(res, 401, 'Use Authorization: Bearer <token>.');
  }

  try {
    req.user = verifyAccessToken(token);
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return fail(res, 401, 'Access token has expired.');
    }
    return fail(res, 401, 'Invalid access token.');
  }
}

function requireRole(...roles) {
  return [
    authenticate,
    (req, res, next) => {
      if (!roles.includes(req.user.role)) {
        return fail(res, 403, 'Access denied. Your role cannot perform this action.');
      }
      return next();
    }
  ];
}

module.exports = {
  authenticate,
  requireRole
};
