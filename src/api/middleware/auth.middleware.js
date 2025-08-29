import jwt from 'jsonwebtoken';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/apiError.js';
import db from '../../config/db.js';

export const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const sql = 'SELECT id, firstName, lastName, email, shippingAddress, role FROM users WHERE id = ?';
      db.get(sql, [decoded.id], (err, user) => {
        if (err) {
          return next(new ApiError(500, 'Database error while fetching user.'));
        }
        if (!user) {
          return next(new ApiError(401, 'Not authorized, user not found.'));
        }
        req.user = user;
        next();
      });
    } catch (error) {
      return next(new ApiError(401, 'Not authorized, token failed.'));
    }
  }

  if (!token) {
    return next(new ApiError(401, 'Not authorized, no token.'));
  }
});

export const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    next(new ApiError(403, 'Forbidden: Not an admin.'));
  }
};