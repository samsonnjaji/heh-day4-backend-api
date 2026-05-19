const jwt = require('jsonwebtoken');

function accessSecret() {
  return process.env.JWT_SECRET || 'dev_access_secret';
}

function refreshSecret() {
  return process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret';
}

function signAccessToken(user) {
  // Only userId and role are included because the assessment requires a minimal JWT payload.
  return jwt.sign({ userId: user.id, role: user.role }, accessSecret(), { expiresIn: '1h' });
}

function signRefreshToken(user) {
  return jwt.sign({ userId: user.id, role: user.role }, refreshSecret(), { expiresIn: '7d' });
}

function verifyAccessToken(token) {
  return jwt.verify(token, accessSecret());
}

function verifyRefreshToken(token) {
  return jwt.verify(token, refreshSecret());
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken
};
