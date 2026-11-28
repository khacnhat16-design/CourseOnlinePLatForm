import { Router } from 'express';
import { adminController } from '../controllers/adminController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';

const router = Router();

// Tất cả Admin API đều bắt buộc authenticate và vai trò là 'admin'
router.use(authenticate, authorizeRoles('admin'));

// Thống kê tổng quan Dashboard
router.get('/dashboard', adminController.getDashboard);

// Quản lý người dùng
router.get('/users', adminController.getUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.patch('/users/:id/role', adminController.updateUserRole);

// Quản lý giao dịch & đơn hàng
router.get('/transactions', adminController.getTransactions);

// Quản lý khóa học (Tạo, Sửa, Xóa)
router.get('/courses', adminController.getCourses);
router.post('/courses', adminController.createCourse);
router.put('/courses/:id', adminController.updateCourse);
router.patch('/courses/:id', adminController.updateCourse);
router.delete('/courses/:id', adminController.deleteCourse);

// Quản lý bài giảng của khóa học
router.post('/courses/:courseId/lessons', adminController.addLesson);
router.put('/courses/:courseId/lessons/:lessonId', adminController.updateLesson);
router.patch('/courses/:courseId/lessons/:lessonId', adminController.updateLesson);
router.delete('/courses/:courseId/lessons/:lessonId', adminController.deleteLesson);

export default router;
