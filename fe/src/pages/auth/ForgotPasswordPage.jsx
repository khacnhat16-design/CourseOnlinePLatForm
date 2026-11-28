import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi.js';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Nhập email, 2: Nhập OTP & Mật khẩu mới
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Bước 1: Gửi OTP reset password về Gmail
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim()) {
      setErrorMessage('Vui lòng nhập địa chỉ email của bạn.');
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.sendForgotPasswordOtp({ email: email.trim() });
      setSuccessMessage(res?.message || `Mã xác thực OTP đã được gửi đến ${email}. Vui lòng kiểm tra hộp thư.`);
      setStep(2);
    } catch (err) {
      console.error('Lỗi gửi OTP:', err);
      const msg = err.response?.data?.message || err.message || 'Không thể gửi mã OTP. Vui lòng thử lại sau.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Xác thực OTP và đặt lại mật khẩu mới
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setErrorMessage('Vui lòng nhập chính xác 6 chữ số mã OTP.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setLoading(true);
      await authApi.verifyResetPasswordOtp({
        email: email.trim(),
        otp: otpCode.trim(),
        newPassword,
      });

      // Thành công -> chuyển về đăng nhập với thông báo
      navigate('/login?reset=true');
    } catch (err) {
      console.error('Lỗi đặt lại mật khẩu:', err);
      const msg = err.response?.data?.message || err.message || 'Xác thực thất bại. Vui lòng kiểm tra lại mã OTP.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-md py-xl font-body bg-background text-on-background">
      {/* Brand Mark */}
      <Link to="/" className="inline-flex items-center gap-2.5 mb-lg">
        <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-xs">
          <span className="material-symbols-outlined text-[22px]">school</span>
        </span>
        <span className="font-headline text-headline-sm text-navy">CourseOnline</span>
      </Link>

      <main className="w-full max-w-md bg-surface rounded-xl border border-border p-lg sm:p-xl shadow-xs flex flex-col gap-6">
        {/* Back Link */}
        <Link to="/login" className="inline-flex items-center gap-1.5 text-body-md text-secondary-text hover:text-navy w-fit">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Quay lại đăng nhập</span>
        </Link>

        {/* Step Indicator */}
        <div className="flex items-center gap-2">
          <span className={`h-1.5 flex-1 rounded-full ${step === 1 ? 'bg-primary' : 'bg-primary/40'}`}></span>
          <span className={`h-1.5 flex-1 rounded-full ${step === 2 ? 'bg-primary' : 'bg-border'}`}></span>
        </div>

        <header className="flex flex-col gap-1.5">
          <h1 className="font-headline text-headline-md text-navy">
            {step === 1 ? 'Quên mật khẩu' : 'Đặt lại mật khẩu'}
          </h1>
          <p className="text-body-md text-secondary-text">
            {step === 1
              ? 'Nhập địa chỉ email để nhận mã OTP khôi phục tài khoản'
              : `Nhập mã 6 số gửi về email ${email} và tạo mật khẩu mới`}
          </p>
        </header>

        {/* Alerts */}
        {successMessage && (
          <div className="p-3.5 rounded-md bg-success-container text-on-success-container border border-success/20 text-body-sm flex items-start gap-2">
            <span className="material-symbols-outlined text-[20px] text-success shrink-0 mt-0.5">check_circle</span>
            <p>{successMessage}</p>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-md bg-error-container text-on-error-container border border-error/20 text-body-sm flex items-start gap-2">
            <span className="material-symbols-outlined text-[20px] text-error-text shrink-0 mt-0.5">error</span>
            <p className="text-error-text">{errorMessage}</p>
          </div>
        )}

        {step === 1 ? (
          /* Form Step 1: Nhập email */
          <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-navy">
                Địa chỉ Email <span className="text-error-text">*</span>
              </span>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none">
                  mail
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  autoFocus
                  className="w-full rounded-md border border-border bg-surface pl-10 pr-3.5 py-2.5 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
            >
              {loading && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
              <span>{loading ? 'Đang gửi mã...' : 'Nhận mã OTP khôi phục'}</span>
            </button>
          </form>
        ) : (
          /* Form Step 2: Nhập OTP & Đặt mật khẩu mới */
          <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-navy">
                Mã OTP 6 số <span className="text-error-text">*</span>
              </span>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                // placeholder="Ví dụ: 123456"
                required
                autoFocus
                className="w-full text-center tracking-[0.5em] text-headline-sm font-mono rounded-md border border-border bg-surface py-3 text-navy placeholder:text-secondary-text placeholder:tracking-normal placeholder:font-body focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-navy">
                Mật khẩu mới <span className="text-error-text">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none">
                  lock
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  required
                  className="w-full rounded-md border border-border bg-surface pl-10 pr-11 py-2.5 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Hiển thị mật khẩu"
                  className="absolute right-3 text-secondary-text hover:text-navy p-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-navy">
                Xác nhận mật khẩu mới <span className="text-error-text">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none">
                  lock_reset
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  required
                  className="w-full rounded-md border border-border bg-surface pl-10 pr-3.5 py-2.5 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || otpCode.length !== 6}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
            >
              {loading && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
              <span>{loading ? 'Đang cập nhật...' : 'Xác thực & Cập nhật mật khẩu'}</span>
            </button>

            <div className="flex items-center justify-between text-body-sm text-secondary-text pt-2 border-t border-border mt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="hover:text-primary transition-colors cursor-pointer"
              >
                ← Gửi lại mã khác
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
