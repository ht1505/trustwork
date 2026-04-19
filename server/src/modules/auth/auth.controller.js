const authService = require('./auth.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      const err = new Error('All fields are required: name, email, password, role');
      err.statusCode = 400;
      throw err;
    }

    if (!['client', 'freelancer'].includes(role)) {
      const err = new Error('Role must be either "client" or "freelancer"');
      err.statusCode = 400;
      throw err;
    }

    const user = await authService.registerUser(name, email, password, role);
    return successResponse(res, user, 'Registration successful', 201);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      const err = new Error('Email and password are required');
      err.statusCode = 400;
      throw err;
    }

    const { user, accessToken, refreshToken } = await authService.loginUser(email, password);

    // Set refresh token as httpOnly cookie (7 days)
    res.cookie('trustwork_refresh', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
      path: '/',
    });

    return successResponse(res, { user, accessToken }, 'Login successful');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/refresh
 */
async function refresh(req, res, next) {
  try {
    const refreshToken = req.cookies.trustwork_refresh;
    const { accessToken, user } = await authService.refreshAccessToken(refreshToken);
    return successResponse(res, { accessToken, user }, 'Token refreshed');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(req, res, next) {
  try {
    const refreshToken = req.cookies.trustwork_refresh;

    if (refreshToken) {
      // We need to figure out which user this token belongs to
      // Since we hash it, we look it up
      const crypto = require('crypto');
      const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      const pool = require('../../config/db');
      const [rows] = await pool.query(
        'SELECT user_id FROM refresh_tokens WHERE token_hash = ?',
        [tokenHash]
      );
      if (rows.length > 0) {
        await authService.logoutUser(rows[0].user_id);
      }
    }

    // Clear the cookie regardless
    res.clearCookie('trustwork_refresh', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      path: '/',
    });

    return successResponse(res, null, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, refresh, logout };
