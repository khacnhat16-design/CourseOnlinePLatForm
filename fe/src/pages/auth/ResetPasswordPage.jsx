import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/authApi.js';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') || '';
  const initialOtp = searchParams.get('otp') || '';

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState(initialOtp);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !otp.trim()) {
      setErrorMessage('Vui lòng nhập địa chỉ email và mã OTP.');
      return;
    }

    if (!password || !confirmPassword) {
      setErrorMessage('Vui lòng nhập mật khẩu mới và xác nhận mật khẩu.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setLoading(true);
      await authApi.verifyResetPasswordOtp({
        email: email.trim(),
        otp: otp.trim(),
        newPassword: password,
      });

      setIsSuccess(true);
    } catch (err) {
      console.error('Lỗi đặt lại mật khẩu:', err);
      const msg = err.response?.data?.message || err.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-md py-xl font-body bg-background text-on-background">
      {/* Brand */}
      <Link to="/" className="inline-flex items-center gap-2.5 mb-lg">
        <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-xs">
          <span className="material-symbols-outlined text-[22px]">school</span>
        </span>
        <span className="font-headline text-headline-sm text-navy">CourseOnline</span>
      </Link>

      <main className="w-full max-w-md bg-surface rounded-xl border border-border p-lg sm:p-xl shadow-xs flex flex-col gap-6">
        {isSuccess ? (
          /* Success Screen */
          <div className="flex flex-col items-center text-center gap-5 py-4">
            <span className="w-16 h-16 rounded-full bg-success-container text-success flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px]">check_circle</span>
            </span>
            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-headline-md text-navy">Đặt lại mật khẩu thành công!</h1>
              <p className="text-body-md text-secondary-text">
                Mật khẩu mới của bạn đã được cập nhật an toàn. Bây giờ bạn có thể đăng nhập vào tài khoản.
              </p>
            </div>
            <Link
              to="/login"
              className="w-full px-5 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors shadow-xs text-center"
            >
              Đăng nhập ngay
            </Link>
          </div>
        ) : (
          /* Form Reset Password */
          <>
            <header className="flex flex-col gap-1.5">
              <h1 className="font-headline text-headline-md text-navy">Thiết lập mật khẩu mới</h1>
              <p className="text-body-md text-secondary-text">
                Nhập mã OTP 6 số nhận được trong email và mật khẩu mới của bạn
              </p>
            </header>

            {errorMessage && (
              <div className="p-3.5 rounded-md bg-error-container text-on-error-container border border-error/20 text-body-sm flex items-start gap-2">
                <span className="material-symbols-outlined text-[20px] text-error-text shrink-0 mt-0.5">error</span>
                <p className="text-error-text">{errorMessage}</p>
              </div>
            )}

            <form onSubmit={handleReset} className="flex flex-col gap-4">
              {/* Email */}
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-navy">
                  Địa chỉ Email <span className="text-error-text">*</span>
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full rounded-md border border-border bg-surface px-3.5 py-2.5 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                />
              </label>

              {/* OTP */}
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-navy">
                  Mã OTP 6 số <span className="text-error-text">*</span>
                </span>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  required
                  className="w-full tracking-[0.25em] font-mono text-headline-sm text-center rounded-md border border-border bg-surface py-2.5 text-navy focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                />
              </label>

              {/* Mật khẩu mới */}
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
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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

              {/* Xác nhận mật khẩu mới */}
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
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
              >
                {loading && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
                <span>{loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
