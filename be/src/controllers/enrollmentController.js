import { enrollmentService } from '../services/enrollmentService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const enrollmentController = {
  /**
   * GET /api/enrollments/my-courses
   * Lấy danh sách khóa học mà người dùng đã mua kèm tiến độ
   */
  async getMyCourses(req, res) {
    try {
      const userId = req.userId || req.user?.id;
      const courses = await enrollmentService.getMyCourses(userId);
      return sendSuccess(res, courses, 'Lấy danh sách khóa học của bạn thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  /**
   * GET /api/enrollments/courses/:courseId/progress
   * Lấy chi tiết tiến độ học của một khóa học
   */
  async getCourseProgress(req, res) {
    try {
      const userId = req.userId || req.user?.id;
      const { courseId } = req.params;
      const progress = await enrollmentService.getCourseProgress(userId, courseId);
      return sendSuccess(res, progress, 'Lấy tiến độ khóa học thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  /**
   * POST /api/enrollments/courses/:courseId/lessons/:lessonId/progress
   * Cập nhật tiến độ hoàn thành bài học
   */
  async updateLessonProgress(req, res) {
    try {
      const userId = req.userId || req.user?.id;
      const { courseId, lessonId } = req.params;
      const result = await enrollmentService.updateLessonProgress(
        userId,
        courseId,
        lessonId,
        req.body
      );
      return sendSuccess(res, result, 'Cập nhật tiến độ bài học thành công', 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },
};
