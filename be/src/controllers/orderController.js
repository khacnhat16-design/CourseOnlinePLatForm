import { orderService } from '../services/orderService.js';

export const orderController = {
  /**
   * POST /api/orders
   * Khởi tạo đơn hàng thanh toán khóa học
   */
  async createOrder(req, res, next) {
    try {
      const { courseId } = req.body;
      const userId = req.userId;

      if (!courseId) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng cung cấp courseId của khóa học.',
        });
      }

      const result = await orderService.createOrder({ userId, courseId });
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/orders/my-orders
   * Lấy danh sách lịch sử đơn hàng của người dùng hiện tại
   */
  async getMyOrders(req, res, next) {
    try {
      const userId = req.userId;
      const { page, limit, status } = req.query;

      const result = await orderService.getMyOrders({ userId, page, limit, status });
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/orders/:orderCode
   * Xem chi tiết đơn hàng
   */
  async getOrderByCode(req, res, next) {
    try {
      const { orderCode } = req.params;
      const userId = req.userId;
      const userRole = req.userRole;

      const result = await orderService.getOrderByCode({ orderCode, userId, userRole });
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/orders/:orderCode/cancel
   * Hủy đơn hàng đang chờ
   */
  async cancelOrder(req, res, next) {
    try {
      const { orderCode } = req.params;
      const userId = req.userId;
      const userRole = req.userRole;

      const result = await orderService.cancelOrder({ orderCode, userId, userRole });
      return res.status(200).json({
        success: true,
        message: result.message,
        data: result.order,
      });
    } catch (error) {
      next(error);
    }
  },
};
