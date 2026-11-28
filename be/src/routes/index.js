import { Router } from 'express';
import authRoutes from './authRoutes.js';
import courseRoutes from './courseRoutes.js';
import orderRoutes from './orderRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import enrollmentRoutes from './enrollmentRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/courses', courseRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/payment', paymentRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/admin', adminRoutes);

// Shortcut routes cho webhook SePay
router.use('/webhook', paymentRoutes);
router.use('/sepay-webhook', paymentRoutes);

export default router;
