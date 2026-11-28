import axiosClient from './axiosClient.js';

export const orderApi = {
  /**
   * Tạo đơn hàng mới cho khóa học
   */
  async createOrder({ courseId }) {
    const res = await axiosClient.post('/orders', { courseId });
    return res.data?.data;
  },

  /**
   * Lấy danh sách lịch sử đơn hàng của người dùng hiện tại
   * Luôn đảm bảo trả về mảng danh sách đơn hàng an toàn
   */
  async getMyOrders(params) {
    const res = await axiosClient.get('/orders/my-orders', { params });
    const data = res.data?.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.orders)) return data.orders;
    return [];
  },

  /**
   * Lấy thông tin chi tiết một đơn hàng theo orderCode
   */
  async getOrderByCode(orderCode) {
    const res = await axiosClient.get(`/orders/${orderCode}`);
    return res.data?.data;
  },

  /**
   * Hủy một đơn hàng đang ở trạng thái pending
   */
  async cancelOrder(orderCode) {
    const res = await axiosClient.post(`/orders/${orderCode}/cancel`);
    return res.data?.data;
  },
};
