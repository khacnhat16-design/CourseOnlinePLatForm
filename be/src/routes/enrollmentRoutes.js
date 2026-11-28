import { Router } from 'express';
import { enrollmentController } from '../controllers/enrollmentController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

// Toàn bộ API tiến độ học tập và khóa học đã mua bắt buộc phải đăng nhập
router.use(authenticate);

// Lấy danh sách khóa học người dùng đã mua kèm tiến độ %
router.get('/my-courses', enrollmentController.getMyCourses);

// Lấy chi tiết tiến độ học tập của một khóa học
router.get('/courses/:courseId/progress', enrollmentController.getCourseProgress);

// Cập nhật tiến độ hoàn thành bài học
router.post('/courses/:courseId/lessons/:lessonId/progress', enrollmentController.updateLessonProgress);

export default router;
