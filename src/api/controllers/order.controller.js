import { v4 as uuidv4 } from 'uuid';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/apiError.js';
import db from '../../config/db.js';

// Helper to fetch an order with its items
const fetchOrderWithItems = (orderId, userId, res, next) => {
  const orderSql = 'SELECT * FROM orders WHERE id = ? AND userId = ?';
  db.get(orderSql, [orderId, userId], (err, order) => {
    if (err) return next(new ApiError(500, 'Database error fetching order.'));
    if (!order) return next(new ApiError(404, 'Order not found or you do not have permission to view it.'));

    const itemsSql = 'SELECT productId, name, quantity, priceAtPurchase FROM order_items WHERE orderId = ?';
    db.all(itemsSql, [orderId], (err, items) => {
      if (err) return next(new ApiError(500, 'Database error fetching order items.'));
      
      order.items = items;
      res.status(200).json(order);
    });
  });
};

// @desc    Create an order
// @route   POST /api/v1/orders
// @access  Private
export const createOrder = asyncHandler(async (req, res, next) => {
  const userId = req.user.id;
  const shippingAddress = req.user.shippingAddress;

  if (!shippingAddress) {
    return next(new ApiError(400, 'User shipping address is not set. Please update your profile.'));
  }

  const cartSql = `
    SELECT ci.productId, p.name, p.price, ci.quantity, p.stockQuantity
    FROM cart_items ci
    JOIN products p ON ci.productId = p.id
    WHERE ci.userId = ?
  `;

  db.all(cartSql, [userId], (err, cartItems) => {
    if (err) return next(new ApiError(500, 'Failed to retrieve cart items.'));
    if (cartItems.length === 0) return next(new ApiError(400, 'Cart is empty.'));

    // Check stock
    for (const item of cartItems) {
      if (item.quantity > item.stockQuantity) {
        return next(new ApiError(400, `Not enough stock for product: ${item.name}. Available: ${item.stockQuantity}, Requested: ${item.quantity}.`));
      }
    }

    const totalAmount = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const orderId = uuidv4();

    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      const orderInsertSql = `
        INSERT INTO orders (id, userId, totalAmount, status, shippingAddress)
        VALUES (?, ?, ?, 'pending', ?)
      `;
      db.run(orderInsertSql, [orderId, userId, totalAmount, shippingAddress], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return next(new ApiError(500, `Failed to create order. Error: ${err.message}`));
        }
      });

      const itemInsertSql = `
        INSERT INTO order_items (orderId, productId, name, quantity, priceAtPurchase)
        VALUES (?, ?, ?, ?, ?)
      `;
      const stockUpdateSql = 'UPDATE products SET stockQuantity = stockQuantity - ? WHERE id = ?';
      
      cartItems.forEach(item => {
        db.run(itemInsertSql, [orderId, item.productId, item.name, item.quantity, item.price], function(err) {
          if (err) {
            db.run('ROLLBACK');
            return next(new ApiError(500, `Failed to create order item. Error: ${err.message}`));
          }
        });
        db.run(stockUpdateSql, [item.quantity, item.productId], function(err) {
          if (err) {
            db.run('ROLLBACK');
            return next(new ApiError(500, `Failed to update stock. Error: ${err.message}`));
          }
        });
      });

      const clearCartSql = 'DELETE FROM cart_items WHERE userId = ?';
      db.run(clearCartSql, [userId], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return next(new ApiError(500, `Failed to clear cart. Error: ${err.message}`));
        }
      });

      db.run('COMMIT', (err) => {
        if (err) {
          return next(new ApiError(500, `Failed to commit transaction. Error: ${err.message}`));
        }
        // Fetch the newly created order to return it
        const getNewOrderSql = 'SELECT * FROM orders WHERE id = ?';
        db.get(getNewOrderSql, [orderId], (err, order) => {
            if (err) return next(new ApiError(500, 'Order created, but failed to retrieve it.'));
            order.items = cartItems.map(i => ({ productId: i.productId, name: i.name, quantity: i.quantity, priceAtPurchase: i.price }));
            res.status(201).json(order);
        });
      });
    });
  });
});

// @desc    List user's orders
// @route   GET /api/v1/orders
// @access  Private
export const listOrders = asyncHandler(async (req, res, next) => {
  const userId = req.user.id;
  const sql = 'SELECT * FROM orders WHERE userId = ? ORDER BY orderDate DESC';
  db.all(sql, [userId], (err, orders) => {
    if (err) return next(new ApiError(500, 'Failed to retrieve orders.'));
    res.status(200).json(orders);
  });
});

// @desc    Get order by ID
// @route   GET /api/v1/orders/:orderId
// @access  Private
export const getOrderById = asyncHandler(async (req, res, next) => {
  const { orderId } = req.params;
  const userId = req.user.id;
  fetchOrderWithItems(orderId, userId, res, next);
});