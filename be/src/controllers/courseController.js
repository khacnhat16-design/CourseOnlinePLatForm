import { courseService } from '../services/courseService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const courseController = {
  // ================= PUBLIC / STUDENT APIs =================

  async getAllCourses(req, res) {
    try {
      const courses = await courseService.getAllCourses();
      return sendSuccess(res, courses, 'Lấy danh sách khóa học thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async getCourseBySlug(req, res) {
    try {
      const { slug } = req.params;
      const userId = req.user?.id || null;
      const course = await courseService.getCourseBySlug(slug, userId);
      return sendSuccess(res, course, 'Lấy chi tiết khóa học thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 404);
    }
  },

  async getCourseById(req, res) {
    try {
      const { id } = req.params;
      const course = await courseService.getCourseById(id);
      return sendSuccess(res, course, 'Lấy thông tin khóa học thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 404);
    }
  },

  async getLessonsByCourseId(req, res) {
    try {
      const { courseId } = req.params;
      const userId = req.user?.id || null;
      const lessons = await courseService.getLessonsByCourseId(courseId, userId);
      return sendSuccess(res, lessons, 'Lấy danh sách bài giảng thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  // ================= ADMIN APIs =================

  async getCoursesAdmin(req, res) {
    try {
      const { page, limit, search, status } = req.query;
      const result = await courseService.getCoursesAdmin({ page, limit, search, status });
      return sendSuccess(res, result, 'Lấy danh sách khóa học quản trị thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async createCourse(req, res) {
    try {
      const course = await courseService.createCourse(req.body);
      return sendSuccess(res, course, 'Tạo mới khóa học thành công', 201);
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
