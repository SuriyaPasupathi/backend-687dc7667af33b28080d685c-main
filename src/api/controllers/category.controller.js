import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/apiError.js';
import db from '../../config/db.js';

// @desc    List all categories
// @route   GET /api/v1/categories
// @access  Public
export const listCategories = asyncHandler(async (req, res, next) => {
  const sql = 'SELECT * FROM categories';
  db.all(sql, [], (err, rows) => {
    if (err) {
      return next(new ApiError(500, 'Failed to retrieve categories.'));
    }
    res.status(200).json(rows);
  });
});