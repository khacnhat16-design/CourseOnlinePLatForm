import { authService } from '../services/authService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const authController = {
  async sendRegisterOtp(req, res, next) {
    try {
      const { email, fullName, password } = req.body;
      const result = await authService.sendRegisterOtp({ email, fullName, password });
      return sendSuccess(res, result, result.message, 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async verifyRegisterOtp(req, res, next) {
    try {
      const { email, fullName, password, otp } = req.body;
      const result = await authService.verifyRegisterOtp({ email, fullName, password, otp });
      return sendSuccess(res, result, result.message, 201);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async sendForgotPasswordOtp(req, res, next) {
    try {
      const { email } = req.body;
      const result = await authService.sendForgotPasswordOtp({ email });
      return sendSuccess(res, result, result.message, 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },

  async verifyResetPasswordOtp(req, res, next) {
    try {
      const { email, otp, newPassword } = req.body;
      const result = await authService.verifyResetPasswordOtp({ email, otp, newPassword });
      return sendSuccess(res, result, result.message, 200);
    } catch (err) {
      return sendError(res, err.message, 400);
    }
  },
};
