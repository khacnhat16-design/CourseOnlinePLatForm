import { adminService } from '../services/adminService.js';
import { courseService } from '../services/courseService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const adminController = {
  // ================= DASHBOARD =================
  async getDashboard(req, res) {
    try {
      const data = await adminService.getDashboardStats();
      return sendSuccess(res, data, 'Lấy dữ liệu thống kê dashboard thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  // ================= USERS =================
  async getUsers(req, res) {
    try {
      const { page, limit, search, status, role } = req.query;
      const data = await adminService.getUsers({ page, limit, search, status, role });
      return sendSuccess(res, data, 'Lấy danh sách người dùng thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async updateUserStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const adminId = req.userId || req.user?.id;
      const updated = await adminService.updateUserStatus(id, status, adminId);
      return sendSuccess(res, updated, 'Cập nhật trạng thái người dùng thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async updateUserRole(req, res) {
    try {
      const { id } = req.params;
      const { role } = req.body;
      const adminId = req.userId || req.user?.id;
      const updated = await adminService.updateUserRole(id, role, adminId);
      return sendSuccess(res, updated, 'Cập nhật quyền người dùng thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  // ================= TRANSACTIONS =================
  async getTransactions(req, res) {
    try {
      const { page, limit, search, status } = req.query;
      const data = await adminService.getTransactions({ page, limit, search, status });
      return sendSuccess(res, data, 'Lấy danh sách giao dịch thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  // ================= COURSES & LESSONS (Admin Direct Access) =================
  async getCourses(req, res) {
    try {
      const { page, limit, search, status } = req.query;
      const data = await courseService.getCoursesAdmin({ page, limit, search, status });
      return sendSuccess(res, data, 'Lấy danh sách khóa học quản trị thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async createCourse(req, res) {
    try {
      const course = await courseService.createCourse(req.body);
      return sendSuccess(res, course, 'Tạo khóa học thành công', 201);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async updateCourse(req, res) {
    try {
      const { id } = req.params;
      const updated = await courseService.updateCourse(id, req.body);
      return sendSuccess(res, updated, 'Cập nhật khóa học thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async deleteCourse(req, res) {
    try {
      const { id } = req.params;
      const result = await courseService.deleteCourse(id);
      return sendSuccess(res, result, result.message || 'Xóa khóa học thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async addLesson(req, res) {
    try {
      const { courseId } = req.params;
      const lesson = await courseService.addLesson(courseId, req.body);
      return sendSuccess(res, lesson, 'Thêm bài giảng thành công', 201);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async updateLesson(req, res) {
    try {
      const { courseId, lessonId } = req.params;
      const updated = await courseService.updateLesson(courseId, lessonId, req.body);
      return sendSuccess(res, updated, 'Cập nhật bài giảng thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async deleteLesson(req, res) {
    try {
      const { courseId, lessonId } = req.params;
      const result = await courseService.deleteLesson(courseId, lessonId);
      return sendSuccess(res, result, 'Xóa bài giảng thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },
};
