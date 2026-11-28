import { Router } from 'express';
import { paymentController } from '../controllers/paymentController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { verifySepayWebhook } from '../middlewares/sepayWebhookMiddleware.js';

const router = Router();

// Lấy thông tin tài khoản ngân hàng từ backend .env
router.get('/config', paymentController.getConfig);

// Khởi tạo đơn hàng an toàn qua backend (Hỗ trợ tương thích ngược, khuyến khích dùng /api/orders)
router.post('/create-order', authenticate, paymentController.createOrder);

// Tự động kiểm tra trạng thái đơn hàng (polling)
router.get('/check-order/:orderCode', authenticate, paymentController.checkOrderStatus);

// Xác nhận chuyển khoản từ phía giao diện học viên
router.post('/confirm-transfer', authenticate, paymentController.confirmTransfer);

// Webhook từ SePay khi có biến động tài khoản ngân hàng (Có xác thực chữ ký/secret)
router.post('/sepay-webhook', verifySepayWebhook, paymentController.handleSepayWebhook);

export default router;
