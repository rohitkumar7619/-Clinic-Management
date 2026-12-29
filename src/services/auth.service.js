const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');

const SALT_ROUNDS = 10;

/**
 * Registers a new PATIENT or DOCTOR within a database transaction.
 */
async function registerUser({ name, email, password, role, specialization }) {
  const normalizedEmail = email.toLowerCase();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [existing] = await connection.execute(
      'SELECT id FROM users WHERE email = ?',
      [normalizedEmail]
    );
    if (existing.length > 0) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const [userResult] = await connection.execute(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, normalizedEmail, passwordHash, role]
    );
    const userId = userResult.insertId;

    if (role === 'DOCTOR') {
      await connection.execute(
        'INSERT INTO doctors (user_id, specialization) VALUES (?, ?)',
        [userId, specialization]
      );
    } else {
      await connection.execute(
        'INSERT INTO patients (user_id) VALUES (?)',
        [userId]
      );
    }

    await connection.commit();

    const userData = {
      id: userId,
      name,
      email: normalizedEmail,
      role,
    };

    if (role === 'DOCTOR') {
      userData.specialization = specialization;
    }

    return userData;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Verifies user credentials and returns a signed JWT token along with user info.
 */
async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase();

  const [rows] = await pool.execute(
    'SELECT id, name, email, password_hash, role FROM users WHERE email = ?',
    [normalizedEmail]
  );

  if (rows.length === 0) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const user = rows[0];
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

module.exports = {
  registerUser,
  loginUser,
};
