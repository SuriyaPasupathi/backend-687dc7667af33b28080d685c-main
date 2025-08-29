import { v4 as uuidv4 } from 'uuid';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/apiError.js';
import db from '../../config/db.js';

// @desc    List all products
// @route   GET /api/v1/products
// @access  Public
export const listProducts = asyncHandler(async (req, res, next) => {
  const { categoryId, limit = 20, offset = 0 } = req.query;
  let sql = 'SELECT * FROM products';
  const params = [];

  if (categoryId) {
    sql += ' WHERE categoryId = ?';
    params.push(categoryId);
  }

  sql += ' LIMIT ? OFFSET ?';
  params.push(parseInt(limit, 10), parseInt(offset, 10));

  db.all(sql, params, (err, rows) => {
    if (err) {
      return next(new ApiError(500, 'Failed to retrieve products.'));
    }
    res.status(200).json(rows);
  });
});

// @desc    Search for products by name or description
// @route   GET /api/v1/products/search
// @access  Public
export const searchProducts = asyncHandler(async (req, res, next) => {
  const { q } = req.query;

  if (!q || q.trim() === '') {
    // Return an empty array if search query is missing or empty
    return res.status(200).json([]);
  }

  const searchTerm = `%${q}%`;
  const sql = 'SELECT * FROM products WHERE name LIKE ? OR description LIKE ?';
  
  db.all(sql, [searchTerm, searchTerm], (err, rows) => {
    if (err) {
      return next(new ApiError(500, 'Failed to search for products.'));
    }
    res.status(200).json(rows);
  });
});

// @desc    Get product by ID
// @route   GET /api/v1/products/:productId
// @access  Public
export const getProductById = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const sql = 'SELECT * FROM products WHERE id = ?';

  db.get(sql, [productId], (err, row) => {
    if (err) {
      return next(new ApiError(500, 'Database error.'));
    }
    if (!row) {
      return next(new ApiError(404, 'Product not found.'));
    }
    res.status(200).json(row);
  });
});

// @desc    Create a new product
// @route   POST /api/v1/products
// @access  Private/Admin
export const createProduct = asyncHandler(async (req, res, next) => {
  const { name, description, price, sku, imageUrl, stockQuantity, categoryId } = req.body;

  if (!name || !price || !sku || stockQuantity === undefined || !categoryId) {
    return next(new ApiError(400, 'Please provide all required product fields.'));
  }

  const productId = uuidv4();
  const sql = `
    INSERT INTO products (id, name, description, price, sku, imageUrl, stockQuantity, categoryId, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `;
  const params = [productId, name, description, price, sku, imageUrl, stockQuantity, categoryId];

  db.run(sql, params, function (err) {
    if (err) {
      return next(new ApiError(500, `Failed to create product. Error: ${err.message}`));
    }
    const getNewProductSql = 'SELECT * FROM products WHERE id = ?';
    db.get(getNewProductSql, [productId], (err, newProduct) => {
      if (err) {
        return next(new ApiError(500, 'Failed to retrieve newly created product.'));
      }
      res.status(201).json(newProduct);
    });
  });
});

// @desc    Update a product
// @route   PUT /api/v1/products/:productId
// @access  Private/Admin
export const updateProduct = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const { name, description, price, sku, imageUrl, stockQuantity, categoryId } = req.body;

  if (!name || !price || !sku || stockQuantity === undefined || !categoryId) {
    return next(new ApiError(400, 'Please provide all required product fields.'));
  }

  const sql = `
    UPDATE products
    SET name = ?, description = ?, price = ?, sku = ?, imageUrl = ?, stockQuantity = ?, categoryId = ?, updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `;
  const params = [name, description, price, sku, imageUrl, stockQuantity, categoryId, productId];

  db.run(sql, params, function (err) {
    if (err) {
      return next(new ApiError(500, `Failed to update product. Error: ${err.message}`));
    }
    if (this.changes === 0) {
      return next(new ApiError(404, 'Product not found.'));
    }
    const getUpdatedProductSql = 'SELECT * FROM products WHERE id = ?';
    db.get(getUpdatedProductSql, [productId], (err, updatedProduct) => {
      if (err) {
        return next(new ApiError(500, 'Failed to retrieve updated product.'));
      }
      res.status(200).json(updatedProduct);
    });
  });
});

// @desc    Delete a product
// @route   DELETE /api/v1/products/:productId
// @access  Private/Admin
export const deleteProduct = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const sql = 'DELETE FROM products WHERE id = ?';

  db.run(sql, [productId], function (err) {
    if (err) {
      return next(new ApiError(500, 'Failed to delete product.'));
    }
    if (this.changes === 0) {
      return next(new ApiError(404, 'Product not found.'));
    }
    res.status(204).send();
  });
});