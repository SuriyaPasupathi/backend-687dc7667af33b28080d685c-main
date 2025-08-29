import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/apiError.js';
import db from '../../config/db.js';

// Helper function to fetch and format the cart
const fetchAndFormatCart = (userId, res, next) => {
  const sql = `
    SELECT
      ci.productId,
      p.name,
      p.price,
      ci.quantity
    FROM cart_items ci
    JOIN products p ON ci.productId = p.id
    WHERE ci.userId = ?
  `;

  db.all(sql, [userId], (err, items) => {
    if (err) {
      return next(new ApiError(500, 'Failed to retrieve cart items.'));
    }

    const totalPrice = items.reduce((acc, item) => acc + item.price * item.quantity, 0);

    res.status(200).json({
      items,
      totalPrice: parseFloat(totalPrice.toFixed(2)),
    });
  });
};

// @desc    Get the user's shopping cart
// @route   GET /api/v1/cart
// @access  Private
export const getCart = asyncHandler(async (req, res, next) => {
  fetchAndFormatCart(req.user.id, res, next);
});

// @desc    Add an item to the cart
// @route   POST /api/v1/cart/items
// @access  Private
export const addCartItem = asyncHandler(async (req, res, next) => {
  const { productId, quantity } = req.body;
  const userId = req.user.id;

  if (!productId || !quantity || quantity < 1) {
    return next(new ApiError(400, 'Invalid product ID or quantity.'));
  }

  // Check if product exists and has enough stock
  db.get('SELECT stockQuantity FROM products WHERE id = ?', [productId], (err, product) => {
    if (err) return next(new ApiError(500, 'Database error checking product.'));
    if (!product) return next(new ApiError(404, 'Product not found.'));

    const upsertSql = `
      INSERT INTO cart_items (userId, productId, quantity)
      VALUES (?, ?, ?)
      ON CONFLICT(userId, productId) DO UPDATE SET
      quantity = quantity + excluded.quantity;
    `;

    db.run(upsertSql, [userId, productId, quantity], function (err) {
      if (err) {
        return next(new ApiError(500, `Failed to add item to cart. Error: ${err.message}`));
      }
      fetchAndFormatCart(userId, res, next);
    });
  });
});

// @desc    Update item quantity in cart
// @route   PUT /api/v1/cart/items/:productId
// @access  Private
export const updateCartItem = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const { quantity } = req.body;
  const userId = req.user.id;

  if (!quantity || quantity < 1) {
    return next(new ApiError(400, 'Quantity must be at least 1.'));
  }

  const sql = 'UPDATE cart_items SET quantity = ? WHERE userId = ? AND productId = ?';
  db.run(sql, [quantity, userId, productId], function (err) {
    if (err) {
      return next(new ApiError(500, 'Failed to update cart item.'));
    }
    if (this.changes === 0) {
      return next(new ApiError(404, 'Product not found in cart.'));
    }
    fetchAndFormatCart(userId, res, next);
  });
});

// @desc    Remove an item from the cart
// @route   DELETE /api/v1/cart/items/:productId
// @access  Private
export const removeCartItem = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const userId = req.user.id;

  const sql = 'DELETE FROM cart_items WHERE userId = ? AND productId = ?';
  db.run(sql, [userId, productId], function (err) {
    if (err) {
      return next(new ApiError(500, 'Failed to remove item from cart.'));
    }
    if (this.changes === 0) {
      return next(new ApiError(404, 'Product not found in cart.'));
    }
    fetchAndFormatCart(userId, res, next);
  });
});

// @desc    Clear the shopping cart
// @route   DELETE /api/v1/cart
// @access  Private
export const clearCart = asyncHandler(async (req, res, next) => {
  const userId = req.user.id;
  const sql = 'DELETE FROM cart_items WHERE userId = ?';

  db.run(sql, [userId], function (err) {
    if (err) {
      return next(new ApiError(500, 'Failed to clear cart.'));
    }
    res.status(204).send();
  });
});