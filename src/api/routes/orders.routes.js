import { Router } from 'express';
import {
  listOrders,
  createOrder,
  getOrderById,
} from '../controllers/order.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.use(protect);

router.route('/')
  .get(listOrders)
  .post(createOrder);

router.get('/:orderId', getOrderById);

export default router;