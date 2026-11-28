import axiosClient from './axiosClient.js';

export const paymentApi = {
  getConfig: async () => {
    try {
      const res = await axiosClient.get('/payments/config');
      return res.data?.data;
    } catch {
      return null;
    }
  },

  createOrder: async ({ courseId }) => {
    const res = await axiosClient.post('/payments/create-order', { courseId });
    return res.data?.data;
  },

  checkOrder: async (orderCode) => {
    const res = await axiosClient.get(`/payments/check-order/${orderCode}`);
    return res.data?.data;
  },

  confirmTransfer: async (orderCode) => {
    const res = await axiosClient.post('/payments/confirm-transfer', { orderCode });
    return res.data?.data;
  },
};
