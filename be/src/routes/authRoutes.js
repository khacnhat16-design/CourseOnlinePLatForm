import { Router } from 'express';
import { authController } from '../controllers/authController.js';

const router = Router();

// Gửi OTP xác thực đăng ký tài khoản (qua Gmail SMTP tiếng Việt)
router.post('/register-send-otp', authController.sendRegisterOtp);

// Xác thực OTP và kích hoạt tài khoản
router.post('/register-verify-otp', authController.verifyRegisterOtp);

// Gửi OTP quên mật khẩu
router.post('/forgot-password-send-otp', authController.sendForgotPasswordOtp);

// Xác thực OTP và đặt lại mật khẩu mới
router.post('/reset-password-verify-otp', authController.verifyResetPasswordOtp);

export default router;
