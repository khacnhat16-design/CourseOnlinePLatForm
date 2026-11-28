import { Router } from 'express';
import { orderController } from '../controllers/orderController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

// Tất cả Order API đều bắt buộc authenticate và user active
router.use(authenticate);

// POST /api/orders: Tạo đơn hàng mới
router.post('/', orderController.createOrder);

// GET /api/orders/my-orders: Xem lịch sử đơn hàng của tôi
router.get('/my-orders', orderController.getMyOrders);

// GET /api/orders/:orderCode: Xem chi tiết đơn hàng
router.get('/:orderCode', orderController.getOrderByCode);

// POST /api/orders/:orderCode/cancel: Hủy đơn hàng đang chờ
router.post('/:orderCode/cancel', orderController.cancelOrder);

export default router;
