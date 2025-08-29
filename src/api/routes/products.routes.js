import { Router } from 'express';
import {
  listProducts,
  createProduct,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts,
} from '../controllers/product.controller.js';
import { protect, admin } from '../middleware/auth.middleware.js';

const router = Router();

router.route('/')
  .get(listProducts)
  .post(protect, admin, createProduct);

// This route must be defined before the '/:productId' route
router.get('/search', searchProducts);

router.route('/:productId')
  .get(getProductById)
  .put(protect, admin, updateProduct)
  .delete(protect, admin, deleteProduct);

export default router;