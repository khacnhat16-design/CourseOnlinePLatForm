import { paymentService } from '../services/paymentService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const paymentController = {
  getConfig(req, res) {
    try {
      const config = paymentService.getPaymentConfig();
      return sendSuccess(res, config, 'Lấy cấu hình thanh toán thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async createOrder(req, res) {
    try {
      const { courseId } = req.body;
      const effectiveUserId = req.userId;
      const result = await paymentService.createOrder({
        userId: effectiveUserId,
        courseId,
      });
      return sendSuccess(res, result, 'Khởi tạo đơn hàng thành công', 201);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async checkOrderStatus(req, res) {
    try {
      const { orderCode } = req.params;
      const result = await paymentService.checkOrderStatus(orderCode, req.userId);
      return sendSuccess(res, result, 'Kiểm tra trạng thái đơn hàng thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async confirmTransfer(req, res) {
    try {
      const { orderCode } = req.body;
      const result = await paymentService.confirmTransfer({ orderCode, userId: req.userId });
      return sendSuccess(res, result.order, 'Kiểm tra giao dịch thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async handleSepayWebhook(req, res) {
    try {
      const result = await paymentService.processSepayWebhook(req.body);
      return res.status(200).json(result);
    } catch (err) {
      console.error('Lỗi SePay Webhook:', err);
      return res.status(400).json({ success: false, message: err.message });
    }
  },
};
