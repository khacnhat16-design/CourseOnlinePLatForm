import axiosClient from './axiosClient.js';

export const authApi = {
  sendRegisterOtp: async ({ fullName, email, password }) => {
    const res = await axiosClient.post('/auth/register-send-otp', {
      fullName,
      email,
      password,
    });
    return res.data;
  },

  verifyRegisterOtp: async ({ fullName, email, password, otp }) => {
    const res = await axiosClient.post('/auth/register-verify-otp', {
      fullName,
      email,
      password,
      otp,
    });
    return res.data;
  },

  sendForgotPasswordOtp: async ({ email }) => {
    const res = await axiosClient.post('/auth/forgot-password-send-otp', {
      email,
    });
    return res.data;
  },

  verifyResetPasswordOtp: async ({ email, otp, newPassword }) => {
    const res = await axiosClient.post('/auth/reset-password-verify-otp', {
      email,
      otp,
      newPassword,
    });
    return res.data;
  },
};
