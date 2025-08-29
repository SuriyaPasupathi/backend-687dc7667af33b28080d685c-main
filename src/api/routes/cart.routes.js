import { Router } from 'express';
import {
  getCart,
  clearCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
} from '../controllers/cart.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.use(protect);

router.route('/')
  .get(getCart)
  .delete(clearCart);

router.post('/items', addCartItem);

router.route('/items/:productId')
  .put(updateCartItem)
  .delete(removeCartItem);

export default router;