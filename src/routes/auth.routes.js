const express = require('express');
const bcrypt = require('bcryptjs');
const { store, nextId, publicUser } = require('../data/store');
const { validateRegister, validateLogin, hasErrors } = require('../utils/validation');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/tokens');
const { authenticate } = require('../middleware/auth');
const { ok, created, fail } = require('../utils/responses');

const router = express.Router();

router.post('/register', async (req, res) => {
  const errors = validateRegister(req.body);
  if (hasErrors(errors)) return fail(res, 400, 'Validation failed.', errors);

  const email = req.body.email.trim().toLowerCase();
  const exists = store.users.some((user) => user.email === email);
  if (exists) return fail(res, 409, 'Email is already registered.', { email: 'Email already exists.' });

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = {
    id: nextId('users'),
    name: req.body.name.trim(),
    email,
    phone: req.body.phone.trim(),
    role: req.body.role,
    passwordHash,
    createdAt: new Date().toISOString()
  };

  store.users.push(user);
  return created(res, { user: publicUser(user) }, 'User registered successfully.');
});

router.post('/login', async (req, res) => {
  const errors = validateLogin(req.body);
  if (hasErrors(errors)) return fail(res, 400, 'Validation failed.', errors);

  const email = req.body.email.trim().toLowerCase();
  const user = store.users.find((candidate) => candidate.email === email);

  if (!user) return fail(res, 401, 'Invalid email or password.');

  const passwordMatches = await bcrypt.compare(req.body.password, user.passwordHash);
  if (!passwordMatches) return fail(res, 401, 'Invalid email or password.');

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  // Refresh tokens are stored server-side so logout/revocation can be added later.
  store.refreshTokens.push({ token: refreshToken, userId: user.id, createdAt: new Date().toISOString() });

  return ok(res, { accessToken, refreshToken }, 'Login successful.');
});

router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return fail(res, 400, 'Refresh token is required.', { refreshToken: 'Refresh token is required.' });

  const storedToken = store.refreshTokens.find((record) => record.token === refreshToken);
  if (!storedToken) return fail(res, 401, 'Refresh token is invalid.');

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = store.users.find((candidate) => candidate.id === decoded.userId);
    if (!user) return fail(res, 401, 'Refresh token user no longer exists.');

    return ok(res, { accessToken: signAccessToken(user) }, 'Access token refreshed.');
  } catch (error) {
    return fail(res, 401, 'Refresh token is invalid or expired.');
  }
});

router.get('/me', authenticate, (req, res) => {
  const user = store.users.find((candidate) => candidate.id === req.user.userId);
  if (!user) return fail(res, 404, 'User not found.');

  return ok(res, { user: publicUser(user) }, 'Current user profile.');
});

module.exports = router;
