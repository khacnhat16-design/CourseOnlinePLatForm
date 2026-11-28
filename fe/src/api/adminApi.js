import axiosClient from './axiosClient.js';

export const adminApi = {
  // ================= THỐNG KÊ DASHBOARD =================
  async getDashboardStats() {
    const res = await axiosClient.get('/admin/dashboard');
    return res.data?.data;
  },

  // ================= QUẢN LÝ NGƯỜI DÙNG =================
  async getUsers({ page = 1, limit = 10, search = '', status = 'all', role = 'all' } = {}) {
    const res = await axiosClient.get('/admin/users', {
      params: { page, limit, search, status, role },
    });
    return res.data?.data;
  },

  async updateUserStatus(userId, status) {
    const res = await axiosClient.patch(`/admin/users/${userId}/status`, { status });
    return res.data?.data;
  },

  async updateUserRole(userId, role) {
    const res = await axiosClient.patch(`/admin/users/${userId}/role`, { role });
    return res.data?.data;
  },

  // ================= QUẢN LÝ GIAO DỊCH & ĐƠN HÀNG =================
  async getTransactions({ page = 1, limit = 10, search = '', status = 'all' } = {}) {
    const res = await axiosClient.get('/admin/transactions', {
      params: { page, limit, search, status },
    });
    return res.data?.data;
  },

  // ================= QUẢN LÝ KHÓA HỌC =================
  async getCourses({ page = 1, limit = 10, search = '', status = 'all' } = {}) {
    const res = await axiosClient.get('/admin/courses', {
      params: { page, limit, search, status },
    });
    return res.data?.data;
  },

  async createCourse(data) {
    const res = await axiosClient.post('/admin/courses', data);
    return res.data?.data;
  },

  async updateCourse(id, data) {
    const res = await axiosClient.put(`/admin/courses/${id}`, data);
    return res.data?.data;
  },

  async deleteCourse(id) {
    const res = await axiosClient.delete(`/admin/courses/${id}`);
    return res.data?.data;
  },

  // ================= QUẢN LÝ BÀI GIẢNG =================
  async addLesson(courseId, data) {
    const res = await axiosClient.post(`/admin/courses/${courseId}/lessons`, data);
    return res.data?.data;
  },

  async updateLesson(courseId, lessonId, data) {
    const res = await axiosClient.put(`/admin/courses/${courseId}/lessons/${lessonId}`, data);
    return res.data?.data;
  },

  async deleteLesson(courseId, lessonId) {
    const res = await axiosClient.delete(`/admin/courses/${courseId}/lessons/${lessonId}`);
    return res.data?.data;
  },
};
