import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi.js';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Thông tin, 2: Nhập OTP

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Status states
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // Timer cooldown cho nút gửi lại OTP ở Step 2
  useEffect(() => {
    let timer;
    if (step === 2 && resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, resendCooldown]);

  // Bước 1: Gửi thông tin đăng ký & backend gửi mã OTP 6 số qua email
  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMessage('Vui lòng điền đầy đủ các trường bắt buộc.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Mật khẩu phải có tối thiểu 6 ký tự.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.sendRegisterOtp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });

      setSuccessMessage(res?.message || `Mã xác thực OTP gồm 6 số đã được gửi đến email ${email}. Vui lòng kiểm tra hộp thư.`);
      setStep(2);
      setResendCooldown(60);
      setCanResend(false);
    } catch (err) {
      console.error('Lỗi gửi OTP đăng ký:', err);
      const msg = err.response?.data?.message || err.message || 'Không thể gửi mã xác thực. Vui lòng thử lại sau.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // Gửi lại mã OTP
  const handleResendOtp = async () => {
    if (!canResend || loading) return;
    setErrorMessage('');

    try {
      setLoading(true);
      const res = await authApi.sendRegisterOtp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });

      setSuccessMessage(res?.message || `Đã gửi lại mã OTP mới đến email ${email}.`);
      setResendCooldown(60);
      setCanResend(false);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Không thể gửi lại mã OTP.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Xác thực mã OTP để tạo và kích hoạt tài khoản
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setErrorMessage('Vui lòng nhập chính xác 6 chữ số mã OTP.');
      return;
    }

    try {
      setLoading(true);
      await authApi.verifyRegisterOtp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        otp: otpCode.trim(),
      });

      navigate(`/login?registered=true&email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      console.error('Lỗi xác thực OTP:', err);
      const msg = err.response?.data?.message || err.message || 'Mã OTP không hợp lệ hoặc đã hết hạn.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 font-body bg-background text-on-background">
      {/* Left Column: Brand & Learning Illustration */}
      <aside className="hidden lg:flex flex-col justify-between bg-navy text-on-navy p-xl">
        <Link to="/" className="inline-flex items-center gap-2.5 w-fit">
          <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">school</span>
          </span>
          <span className="font-headline text-headline-sm text-on-navy">CourseOnline</span>
        </Link>

        <div className="max-w-lg mx-auto flex flex-col gap-6">
          <div className="rounded-xl overflow-hidden border border-on-navy/10 bg-primary-container/10">
            <img
              src="/images/img_02_1.png"
              alt="Minh họa học tập trực tuyến CourseOnline"
              className="w-full h-72 object-cover"
            />
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="font-headline text-headline-lg text-on-navy text-balance">
              Bắt đầu hành trình nâng tầm sự nghiệp
            </h2>
            <p className="text-body-lg text-on-navy/80 text-pretty">
              Tham gia cộng đồng hơn 10.000 học viên. Học các khóa học thực chiến từ chuyên gia và nhận chứng nhận hoàn thành.
            </p>
          </div>
        </div>

        <p className="text-body-sm text-on-navy/60">
          © 2026 CourseOnline. Nền tảng bán khóa học trực tuyến.
        </p>
      </aside>

      {/* Right Column: Register Form & OTP */}
      <main className="flex flex-col justify-center items-center px-md py-xl sm:px-lg">
        <div className="w-full max-w-md bg-surface rounded-xl border border-border p-lg sm:p-xl shadow-xs flex flex-col gap-6">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="w-8 h-8 rounded-md bg-primary text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">school</span>
              </span>
              <span className="font-headline text-headline-sm text-navy">CourseOnline</span>
            </Link>
          </div>

          <header className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 mb-1">
              <span className={`h-1.5 flex-1 rounded-full ${step === 1 ? 'bg-primary' : 'bg-primary/40'}`}></span>
              <span className={`h-1.5 flex-1 rounded-full ${step === 2 ? 'bg-primary' : 'bg-border'}`}></span>
            </div>
            <h1 className="font-headline text-headline-md text-navy">
              {step === 1 ? 'Đăng ký tài khoản' : 'Xác thực mã OTP'}
            </h1>
            <p className="text-body-md text-secondary-text">
              {step === 1
                ? 'Nhập thông tin để tạo tài khoản học tập của bạn'
                : `Nhập mã OTP gồm 6 chữ số đã được gửi về email ${email}`}
            </p>
          </header>

          {/* Success / Info Alert */}
          {successMessage && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-success-container text-on-success-container border border-success/20 text-body-sm">
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-success">
                check_circle
              </span>
              <p>{successMessage}</p>
            </div>
          )}

          {/* Error Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-md bg-error-container text-on-error-container border border-error/20 text-body-sm"
            >
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-error-text">error</span>
              <p className="text-error-text">{errorMessage}</p>
            </div>
          )}

          {step === 1 ? (
            /* Bước 1: Form điền thông tin */
            <form onSubmit={handleRegister} method="POST" className="flex flex-col gap-4">
              {/* Họ và tên */}
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-navy">
                  Họ và tên <span className="text-error-text">*</span>
                </span>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none">
                    person
                  </span>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nhập họ và tên đầy đủ"
                    autoComplete="name"
                    required
                    className="w-full rounded-md border border-border bg-surface pl-10 pr-3.5 py-2.5 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                  />
                </div>
              </label>

              {/* Email */}
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-navy">
                  Địa chỉ Email <span className="text-error-text">*</span>
                </span>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none">
                    mail
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Nhập địa chỉ email của bạn"
                    autoComplete="username"
                    required
                    className="w-full rounded-md border border-border bg-surface pl-10 pr-3.5 py-2.5 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                  />
                </div>
              </label>

              {/* Mật khẩu */}
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-navy">
                  Mật khẩu <span className="text-error-text">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none">
                    lock
                  </span>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    autoComplete="new-password"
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

              {/* Xác nhận mật khẩu */}
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-navy">
                  Xác nhận mật khẩu <span className="text-error-text">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none">
                    lock_reset
                  </span>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                    required
                    className="w-full rounded-md border border-border bg-surface pl-10 pr-3.5 py-2.5 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Nút gửi */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors cursor-pointer shadow-xs font-semibold"
              >
                {loading && (
                  <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                )}
                <span>{loading ? 'Đang gửi mã OTP...' : 'Đăng ký & Nhận mã OTP'}</span>
              </button>
            </form>
          ) : (
            /* Bước 2: Form nhập mã OTP */
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
              <div className="p-3.5 rounded-lg bg-surface-subtle border border-border text-body-sm text-secondary-text">
                <p>
                  Mã OTP 6 số đã được gửi qua email đến: <strong className="text-navy">{email}</strong>.
                  Vui lòng kiểm tra hộp thư đến (hoặc thư mục Spam/Quảng cáo).
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-navy">
                  Nhập mã OTP 6 số <span className="text-error-text">*</span>
                </span>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  // placeholder="Ví dụ: 123456"
                  required
                  autoFocus
                  autoComplete="off"
                  className="w-full text-center tracking-[0.5em] text-headline-sm font-mono rounded-md border border-border bg-surface py-3 text-navy placeholder:text-secondary-text placeholder:tracking-normal placeholder:font-body focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                />
              </label>

              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors cursor-pointer shadow-xs font-semibold"
              >
                {loading && (
                  <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                )}
                <span>{loading ? 'Đang kích hoạt...' : 'Xác thực & Kích hoạt tài khoản'}</span>
              </button>

              <div className="flex items-center justify-between text-body-sm text-secondary-text pt-2 border-t border-border mt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="hover:text-primary transition-colors cursor-pointer"
                >
                  ← Đổi thông tin khác
                </button>
                <button
                  type="button"
                  disabled={!canResend || loading}
                  onClick={handleResendOtp}
                  className={`font-medium transition-colors cursor-pointer ${
                    canResend ? 'text-primary hover:text-primary-hover' : 'text-secondary-text/60 cursor-not-allowed'
                  }`}
                >
                  {canResend ? 'Gửi lại mã OTP' : `Gửi lại sau (${resendCooldown}s)`}
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-body-md text-secondary-text pt-2">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-label text-label-lg text-primary hover:text-primary-hover font-semibold">
              Đăng nhập
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
