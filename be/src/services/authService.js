import crypto from 'crypto';
import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { sendRegisterOtpEmail, sendResetPasswordOtpEmail } from '../utils/emailHelper.js';

const hashOtp = (otp) => {
  return crypto.createHmac('sha256', env.otpSecret || 'default_otp_secret').update(otp.trim()).digest('hex');
};

const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const authService = {
  /**
   * Gửi OTP đăng ký tài khoản mới về email
   */
  async sendRegisterOtp({ email, fullName, password }) {
    if (!email || !password) {
      throw new Error('Vui lòng cung cấp đầy đủ email và mật khẩu.');
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. Kiểm tra tài khoản đã tồn tại trong profiles chưa
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (existingProfile) {
      throw new Error('Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.');
    }

    // 2. Tạo mã OTP 6 số
    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + (env.otpExpiresMinutes || 10) * 60 * 1000).toISOString();

    // 3. Vô hiệu hóa các OTP chưa dùng trước đó của email này
    await supabaseAdmin
      .from('password_reset_otps')
      .update({ is_used: true })
      .eq('email', cleanEmail)
      .eq('is_used', false);

    // 4. Lưu OTP mới vào bảng password_reset_otps
    const { error: insertError } = await supabaseAdmin
      .from('password_reset_otps')
      .insert({
        email: cleanEmail,
        otp_hash: otpHash,
        expires_at: expiresAt,
        is_used: false,
      });

    if (insertError) {
      console.error('Lỗi lưu OTP đăng ký:', insertError);
      throw new Error('Không thể khởi tạo mã xác thực. Vui lòng thử lại sau.');
    }

    // 5. Gửi email chứa OTP trực tiếp qua Nodemailer SMTP
    try {
      await sendRegisterOtpEmail({
        to: cleanEmail,
        fullName: fullName?.trim() || 'Học viên',
        otp,
      });
    } catch (mailErr) {
      console.error('Lỗi gửi email OTP:', mailErr);
      throw new Error('Không thể gửi email xác thực. Vui lòng kiểm tra lại địa chỉ email hoặc thử lại sau.');
    }

    return {
      message: `Mã OTP xác thực gồm 6 số đã được gửi tới email ${cleanEmail}. Vui lòng kiểm tra hộp thư.`,
    };
  },

  /**
   * Xác thực mã OTP và kích hoạt tạo tài khoản Supabase (email_confirm: true)
   */
  async verifyRegisterOtp({ email, fullName, password, otp }) {
    if (!email || !otp || !password) {
      throw new Error('Vui lòng nhập đầy đủ thông tin xác thực.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.toString().trim();

    // 1. Tìm bản ghi OTP hợp lệ
    const { data: records, error: fetchError } = await supabaseAdmin
      .from('password_reset_otps')
      .select('*')
      .eq('email', cleanEmail)
      .eq('is_used', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1);

    if (fetchError || !records || records.length === 0) {
      throw new Error('Mã OTP không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu mã mới.');
    }

    const currentRecord = records[0];
    const incomingHash = hashOtp(cleanOtp);

    if (incomingHash !== currentRecord.otp_hash) {
      await supabaseAdmin
        .from('password_reset_otps')
        .update({ attempt_count: (currentRecord.attempt_count || 0) + 1 })
        .eq('id', currentRecord.id);

      throw new Error('Mã OTP xác thực không chính xác.');
    }

    // 2. Đánh dấu OTP đã được sử dụng
    await supabaseAdmin
      .from('password_reset_otps')
      .update({
        is_used: true,
        used_at: new Date().toISOString(),
      })
      .eq('id', currentRecord.id);

    // 3. Tạo tài khoản trong Supabase Auth bằng Admin API (tự động verify email, không gửi mail link tiếng Anh)
    const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password: password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName?.trim() || '',
      },
    });

    if (createError) {
      console.error('Lỗi tạo user Supabase Admin:', createError);
      throw new Error(createError.message || 'Không thể hoàn tất tạo tài khoản.');
    }

    // 4. Đảm bảo profile tồn tại với vai trò user
    if (userData?.user?.id) {
      await supabaseAdmin
        .from('profiles')
        .upsert(
          {
            id: userData.user.id,
            email: cleanEmail,
            full_name: fullName?.trim() || '',
            role: 'user',
            status: 'active',
          },
          { onConflict: 'id' }
        );
    }

    return {
      message: 'Đăng ký tài khoản thành công! Bạn có thể đăng nhập ngay.',
      user: {
        id: userData.user.id,
        email: cleanEmail,
        fullName: fullName?.trim() || '',
      },
    };
  },

  /**
   * Gửi OTP quên mật khẩu
   */
  async sendForgotPasswordOtp({ email }) {
    if (!email) {
      throw new Error('Vui lòng nhập địa chỉ email.');
    }

    const cleanEmail = email.trim().toLowerCase();

    // Kiểm tra user có tồn tại trong hệ thống không
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id, email')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (!profile) {
      throw new Error('Không tìm thấy tài khoản tương ứng với email này.');
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + (env.otpExpiresMinutes || 10) * 60 * 1000).toISOString();

    // Vô hiệu hóa OTP cũ
    await supabaseAdmin
      .from('password_reset_otps')
      .update({ is_used: true })
      .eq('email', cleanEmail)
      .eq('is_used', false);

    // Lưu OTP
    await supabaseAdmin
      .from('password_reset_otps')
      .insert({
        user_id: profile.id,
        email: cleanEmail,
        otp_hash: otpHash,
        expires_at: expiresAt,
        is_used: false,
      });

    // Gửi email
    await sendResetPasswordOtpEmail({
      to: cleanEmail,
      otp,
    });

    return {
      message: `Mã OTP đặt lại mật khẩu đã được gửi đến email ${cleanEmail}. Vui lòng kiểm tra hộp thư.`,
    };
  },

  /**
   * Xác thực OTP và đặt lại mật khẩu mới
   */
  async verifyResetPasswordOtp({ email, otp, newPassword }) {
    if (!email || !otp || !newPassword) {
      throw new Error('Vui lòng điền đầy đủ các thông tin cần thiết.');
    }

    if (newPassword.length < 6) {
      throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.toString().trim();

    // Tìm OTP hợp lệ
    const { data: records } = await supabaseAdmin
      .from('password_reset_otps')
      .select('*')
      .eq('email', cleanEmail)
      .eq('is_used', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1);

    if (!records || records.length === 0) {
      throw new Error('Mã OTP không hợp lệ hoặc đã hết hạn.');
    }

    const currentRecord = records[0];
    const incomingHash = hashOtp(cleanOtp);

    if (incomingHash !== currentRecord.otp_hash) {
      await supabaseAdmin
        .from('password_reset_otps')
        .update({ attempt_count: (currentRecord.attempt_count || 0) + 1 })
        .eq('id', currentRecord.id);

      throw new Error('Mã OTP không chính xác.');
    }

    // Đánh dấu OTP đã dùng
    await supabaseAdmin
      .from('password_reset_otps')
      .update({ is_used: true, used_at: new Date().toISOString() })
      .eq('id', currentRecord.id);

    // Cập nhật mật khẩu trong Supabase Auth
    // Lấy user_id từ profile nếu record chưa có
    let userId = currentRecord.user_id;
    if (!userId) {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .single();
      userId = profile?.id;
    }

    if (!userId) {
      throw new Error('Không tìm thấy thông tin tài khoản người dùng.');
    }

    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: newPassword,
    });

    if (updateError) {
      console.error('Lỗi cập nhật mật khẩu:', updateError);
      throw new Error(updateError.message || 'Không thể cập nhật mật khẩu.');
    }

    return {
      message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.',
    };
  },
};
