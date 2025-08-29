import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/apiError.js';
import db from '../../config/db.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

// @desc    Register a new user
// @route   POST /api/v1/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res, next) => {
  const { firstName, lastName, email, password } = req.body;

  if (!firstName || !lastName || !email || !password) {
    return next(new ApiError(400, 'Please provide all required fields.'));
  }

  const checkUserSql = 'SELECT email FROM users WHERE email = ?';
  db.get(checkUserSql, [email], async (err, row) => {
    if (err) return next(new ApiError(500, 'Database error during user check.'));
    if (row) return next(new ApiError(400, 'User with this email already exists.'));

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const userId = uuidv4();

    const insertSql = `
      INSERT INTO users (id, firstName, lastName, email, password)
      VALUES (?, ?, ?, ?, ?)
    `;
    db.run(insertSql, [userId, firstName, lastName, email, hashedPassword], function (err) {
      if (err) return next(new ApiError(500, 'Failed to register user.'));

      const newUserSql = 'SELECT id, firstName, lastName, email, shippingAddress FROM users WHERE id = ?';
      db.get(newUserSql, [userId], (err, user) => {
        if (err) return next(new ApiError(500, 'Failed to retrieve newly created user.'));
        res.status(201).json(user);
      });
    });
  });
});

// @desc    Log in a user
// @route   POST /api/v1/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new ApiError(400, 'Please provide email and password.'));
  }

  const sql = 'SELECT * FROM users WHERE email = ?';
  db.get(sql, [email], async (err, user) => {
    if (err) return next(new ApiError(500, 'Database error during login.'));
    if (!user) return next(new ApiError(401, 'Invalid credentials.'));

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return next(new ApiError(401, 'Invalid credentials.'));

    res.status(200).json({
      accessToken: generateToken(user.id),
    });
  });
});