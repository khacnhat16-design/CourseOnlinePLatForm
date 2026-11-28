import { Router } from 'express';
import { courseController } from '../controllers/courseController.js';
import { authenticate, optionalAuthenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

// ================= PUBLIC / STUDENT ENDPOINTS =================

// Lấy danh sách khóa học published
router.get('/', courseController.getAllCourses);

// Lấy thông tin khóa học theo ID
router.get('/id/:id', courseController.getCourseById);

// Lấy danh sách bài giảng của khóa học (bảo mật link video tùy quyền sở hữu)
router.get('/:courseId/lessons', optionalAuthenticate, courseController.getLessonsByCourseId);

// Lấy chi tiết khóa học kèm đầy đủ bài giảng theo Slug (kiểm tra sở hữu nếu đăng nhập)
router.get('/:slug', optionalAuthenticate, courseController.getCourseBySlug);

// ================= ADMIN ENDPOINTS (Bảo vệ bởi authenticate + admin role) =================

// Lấy danh sách khóa học phân trang và lọc cho Admin
router.get('/admin/list', authenticate, authorizeRoles('admin'), courseController.getCoursesAdmin);

// Tạo khóa học mới
router.post('/', authenticate, authorizeRoles('admin'), courseController.createCourse);

// Cập nhật khóa học
router.put('/:id', authenticate, authorizeRoles('admin'), courseController.updateCourse);
router.patch('/:id', authenticate, authorizeRoles('admin'), courseController.updateCourse);

// Xóa hoặc archive khóa học
router.delete('/:id', authenticate, authorizeRoles('admin'), courseController.deleteCourse);

// Quản lý bài giảng cho khóa học
router.post('/:courseId/lessons', authenticate, authorizeRoles('admin'), courseController.addLesson);
router.put('/:courseId/lessons/:lessonId', authenticate, authorizeRoles('admin'), courseController.updateLesson);
router.patch('/:courseId/lessons/:lessonId', authenticate, authorizeRoles('admin'), courseController.updateLesson);
router.delete('/:courseId/lessons/:lessonId', authenticate, authorizeRoles('admin'), courseController.deleteLesson);

export default router;
