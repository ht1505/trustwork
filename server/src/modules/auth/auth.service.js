const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../../config/db');

const SALT_ROUNDS = 12;

/**
 * Register a new user.
 * Hashes the password with bcryptjs and inserts into the users table.
 * Returns the safe user object (no password field).
 */
async function registerUser(name, email, password, role) {
  // Check if email already exists
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const [result] = await pool.query(
    'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
    [name, email, hashedPassword, role]
  );

  // MySQL UUID() is generated server-side; fetch the created user
  const [rows] = await pool.query(
    'SELECT id, name, email, role, created_at FROM users WHERE email = ?',
    [email]
  );

  return rows[0];
}

/**
 * Authenticate a user by email and password.
 * Returns { user, accessToken, refreshToken }.
 */
async function loginUser(email, password) {
  const [rows] = await pool.query(
    'SELECT id, name, email, password, role FROM users WHERE email = ?',
    [email]
  );

  if (rows.length === 0) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const user = rows[0];
  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  // Generate access token (short-lived)
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );

  // Generate refresh token (random string, stored hashed in DB)
  const refreshToken = crypto.randomBytes(40).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

  // Calculate expiry timestamp (7 days from now)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  // Upsert: one refresh token per user
  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), expires_at = VALUES(expires_at)`,
    [user.id, tokenHash, expiresAt]
  );

  // Return safe user object (no password)
  const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };

  return { user: safeUser, accessToken, refreshToken };
}

/**
 * Refresh an access token using a valid refresh token.
 * Hashes the incoming token, looks it up, checks expiry.
 * Returns a new access token.
 */
async function refreshAccessToken(refreshToken) {
  if (!refreshToken) {
    const err = new Error('Refresh token required');
    err.statusCode = 401;
    throw err;
  }

  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

  const [rows] = await pool.query(
    `SELECT rt.user_id, rt.expires_at, u.email, u.role, u.name
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     WHERE rt.token_hash = ?`,
    [tokenHash]
  );

  if (rows.length === 0) {
    const err = new Error('Invalid refresh token');
    err.statusCode = 401;
    throw err;
  }

  const record = rows[0];

  if (new Date(record.expires_at) < new Date()) {
    // Clean up expired token
    await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [record.user_id]);
    const err = new Error('Refresh token expired');
    err.statusCode = 401;
    throw err;
  }

  const accessToken = jwt.sign(
    { id: record.user_id, email: record.email, role: record.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );

  const user = {
    id: record.user_id,
    name: record.name,
    email: record.email,
    role: record.role,
  };

  return { accessToken, user };
}

/**
 * Logout: delete the refresh token row for this user.
 */
async function logoutUser(userId) {
  await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [userId]);
}

module.exports = { registerUser, loginUser, refreshAccessToken, logoutUser };
