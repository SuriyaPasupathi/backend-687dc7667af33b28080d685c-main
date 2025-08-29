import { asyncHandler } from '../../utils/asyncHandler.js';

// @desc    Get current user profile
// @route   GET /api/v1/users/me
// @access  Private
export const getCurrentUser = asyncHandler(async (req, res, next) => {
  // The user object is attached to the request by the `protect` middleware
  res.status(200).json(req.user);
});