import { mailerTransporter } from '../config/mailer.js';
import { env } from '../config/env.js';

/**
 * Gửi email chứa mã OTP xác thực đăng ký tài khoản
 */
export const sendRegisterOtpEmail = async ({ to, fullName, otp }) => {
  const mailOptions = {
    from: env.smtpFrom || `"CourseOnline" <${env.smtpUser}>`,
    to,
    subject: `[CourseOnline] Mã xác thực OTP đăng ký tài khoản: ${otp}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #0f172a; margin: 0; font-size: 24px; font-weight: 700;">CourseOnline</h1>
          <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Nền tảng học trực tuyến chuẩn thực chiến</p>
        </div>
        
        <div style="padding: 24px; background-color: #f8fafc; border-radius: 8px; margin-bottom: 24px;">
          <h2 style="color: #1e293b; font-size: 18px; margin-top: 0;">Xin chào ${fullName || 'bạn'},</h2>
          <p style="color: #475569; font-size: 15px; line-height: 1.6;">
            Cảm ơn bạn đã đăng ký tài khoản tại <strong>CourseOnline</strong>. Dưới đây là mã xác thực OTP 6 số của bạn để hoàn tất việc đăng ký:
          </p>
          
          <div style="text-align: center; margin: 28px 0;">
            <span style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #2563eb; background-color: #eff6ff; padding: 14px 28px; border-radius: 10px; border: 2px dashed #93c5fd;">
              ${otp}
            </span>
          </div>
          
          <p style="color: #64748b; font-size: 14px; line-height: 1.5; margin-bottom: 0;">
            ⏱ Mã OTP này có hiệu lực trong <strong>${env.otpExpiresMinutes || 10} phút</strong>.<br>
            🔒 Để bảo mật tài khoản, vui lòng <strong>không chia sẻ mã này</strong> cho bất kỳ ai.
          </p>
        </div>
        
        <div style="text-align: center; color: #94a3b8; font-size: 12px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
          <p style="margin: 0;">Nếu bạn không yêu cầu đăng ký tài khoản này, vui lòng bỏ qua email.</p>
          <p style="margin: 4px 0 0 0;">© 2026 CourseOnline. All rights reserved.</p>
        </div>
      </div>
    `,
  };

  return await mailerTransporter.sendMail(mailOptions);
};

/**
 * Gửi email chứa mã OTP đặt lại mật khẩu
 */
export const sendResetPasswordOtpEmail = async ({ to, otp }) => {
  const mailOptions = {
    from: env.smtpFrom || `"CourseOnline" <${env.smtpUser}>`,
    to,
    subject: `[CourseOnline] Mã OTP đặt lại mật khẩu: ${otp}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #0f172a; margin: 0; font-size: 24px; font-weight: 700;">CourseOnline</h1>
          <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Khôi phục mật khẩu tài khoản</p>
        </div>
        
        <div style="padding: 24px; background-color: #f8fafc; border-radius: 8px; margin-bottom: 24px;">
          <h2 style="color: #1e293b; font-size: 18px; margin-top: 0;">Yêu cầu đặt lại mật khẩu</h2>
          <p style="color: #475569; font-size: 15px; line-height: 1.6;">
            Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản liên kết với địa chỉ email này. Sử dụng mã OTP dưới đây để xác nhận:
          </p>
          
          <div style="text-align: center; margin: 28px 0;">
            <span style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #dc2626; background-color: #fef2f2; padding: 14px 28px; border-radius: 10px; border: 2px dashed #fca5a5;">
              ${otp}
            </span>
          </div>
          
          <p style="color: #64748b; font-size: 14px; line-height: 1.5; margin-bottom: 0;">
            ⏱ Mã OTP này có hiệu lực trong <strong>${env.otpExpiresMinutes || 10} phút</strong>.<br>
            🔒 Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email và đổi mật khẩu sớm nhất có thể.
          </p>
        </div>
        
        <div style="text-align: center; color: #94a3b8; font-size: 12px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
          <p style="margin: 0;">© 2026 CourseOnline. All rights reserved.</p>
        </div>
      </div>
    `,
  };

  return await mailerTransporter.sendMail(mailOptions);
};

/**
 * Gửi email xác nhận thanh toán khóa học thành công
 */
export const sendOrderSuccessEmail = async ({ to, fullName, courseTitle, orderCode, amount }) => {
  const mailOptions = {
    from: env.smtpFrom || `"CourseOnline" <${env.smtpUser}>`,
    to,
    subject: `[CourseOnline] Xác nhận thanh toán thành công khóa học: ${courseTitle}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #0f172a; margin: 0; font-size: 24px; font-weight: 700;">CourseOnline</h1>
          <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Nền tảng học trực tuyến chuẩn thực chiến</p>
        </div>
        
        <div style="padding: 24px; background-color: #f0fdf4; border-radius: 8px; border: 1px solid #bbf7d0; margin-bottom: 24px;">
          <h2 style="color: #166534; font-size: 18px; margin-top: 0;">🎉 Chúc mừng bạn đã đăng ký khóa học thành công!</h2>
          <p style="color: #374151; font-size: 15px; line-height: 1.6;">
            Xin chào <strong>${fullName || 'bạn'}</strong>, hệ thống đã nhận được khoản thanh toán và kích hoạt quyền sở hữu khóa học trọn đời cho bạn.
          </p>
          
          <div style="background-color: #ffffff; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 16px 0;">
            <p style="margin: 6px 0; color: #475569; font-size: 14px;"><strong>Mã đơn hàng:</strong> <span style="font-family: monospace; color: #0f172a; font-weight: 700;">${orderCode}</span></p>
            <p style="margin: 6px 0; color: #475569; font-size: 14px;"><strong>Khóa học:</strong> <span style="color: #2563eb; font-weight: 600;">${courseTitle}</span></p>
            <p style="margin: 6px 0; color: #475569; font-size: 14px;"><strong>Số tiền đã thanh toán:</strong> <span style="color: #16a34a; font-weight: 700;">${Number(amount).toLocaleString('vi-VN')} đ</span></p>
            <p style="margin: 6px 0; color: #475569; font-size: 14px;"><strong>Phương thức:</strong> Chuyển khoản VietQR (SePay)</p>
          </div>
          
          <p style="color: #475569; font-size: 14px; line-height: 1.5; margin-bottom: 0;">
            Bạn có thể đăng nhập vào nền tảng bất kỳ lúc nào để học toàn bộ các bài giảng và tài liệu đính kèm.
          </p>
        </div>
        
        <div style="text-align: center; color: #94a3b8; font-size: 12px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
          <p style="margin: 0;">Cảm ơn bạn đã tin tưởng đồng hành cùng CourseOnline!</p>
          <p style="margin: 4px 0 0 0;">© 2026 CourseOnline. All rights reserved.</p>
        </div>
      </div>
    `,
  };

  return await mailerTransporter.sendMail(mailOptions);
};

export const sendOtpEmail = sendRegisterOtpEmail;
