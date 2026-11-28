import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../config/supabase.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const registered = searchParams.get('registered');
  const resetSuccess = searchParams.get('reset');
  const redirectParam = searchParams.get('redirect');

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Dọn dẹp cache lưu cũ nếu có để trình duyệt hoàn toàn tự quản lý mật khẩu
  useEffect(() => {
    try {
      localStorage.removeItem('courseonline_remembered_accounts');
    } catch {}
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email || !password) {
      setErrorMessage('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          setErrorMessage('Email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.');
        } else {
          setErrorMessage(error.message);
        }
        return;
      }

      if (data?.user) {
        // Kiểm tra role của user trong bảng profiles
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, status, full_name')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile?.status === 'inactive') {
          await supabase.auth.signOut();
          setErrorMessage('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.');
          return;
        }

        if (redirectParam) {
          navigate(redirectParam);
        } else if (profile?.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/');
        }
      }
    } catch (err) {
      console.error('Lỗi đăng nhập:', err);
      setErrorMessage('Đã có lỗi xảy ra. Vui lòng thử lại sau.');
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
              src="/images/img_01_1.png"
              alt="Minh họa học tập trực tuyến CourseOnline"
              className="w-full h-72 object-cover"
            />
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="font-headline text-headline-lg text-on-navy text-balance">
              Khai phá tiềm năng – Làm chủ tương lai
            </h2>
            <p className="text-body-lg text-on-navy/80 text-pretty">
              Truy cập các khóa học thực chiến về Lập trình, Thiết kế UI/UX, Marketing và Dữ liệu. Học mọi lúc, nhận quyền sở hữu khóa học ngay sau khi thanh toán SePay.
            </p>
          </div>
        </div>

        <p className="text-body-sm text-on-navy/60">
          © 2026 CourseOnline. Nền tảng bán khóa học trực tuyến.
        </p>
      </aside>

      {/* Right Column: Login Form */}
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
            <h1 className="font-headline text-headline-md text-navy">Chào mừng trở lại</h1>
            <p className="text-body-md text-secondary-text">Đăng nhập để tiếp tục hành trình học tập của bạn</p>
          </header>

          {/* Registration Success Alert */}
          {registered && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-success-container text-on-success-container border border-success/20 text-body-sm">
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-success">check_circle</span>
              <p>Đăng ký và kích hoạt tài khoản thành công! Vui lòng đăng nhập để bắt đầu học tập.</p>
            </div>
          )}

          {/* Reset Password Success Alert */}
          {resetSuccess && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-success-container text-on-success-container border border-success/20 text-body-sm">
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-success">check_circle</span>
              <p>Đặt lại mật khẩu thành công! Vui lòng đăng nhập với mật khẩu mới.</p>
            </div>
          )}

          {/* Error Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-md bg-error-container text-on-error-container border border-error/20"
            >
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-error-text">error</span>
              <div className="text-body-sm">
                <p className="font-label text-label-md font-semibold text-error-text">Đăng nhập không thành công</p>
                <p className="text-error-text">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Standard Browser Credential Form for Chrome / Edge Password Manager Autofill */}
          <form onSubmit={handleSubmit} method="POST" action="/login" className="flex flex-col gap-4">
            {/* Email Field */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-email" className="font-label text-label-md text-navy">
                Địa chỉ Email <span className="text-error-text">*</span>
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none"
                >
                  mail
                </span>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập email tài khoản"
                  autoComplete="username"
                  required
                  className="w-full rounded-md border border-border bg-surface pl-10 pr-3.5 py-2.5 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="font-label text-label-md text-navy">
                  Mật khẩu <span className="text-error-text">*</span>
                </label>
                <Link to="/forgot-password" className="font-label text-label-md text-primary hover:text-primary-hover">
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none"
                >
                  lock
                </span>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  autoComplete="current-password"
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

            {/* Ghi nhớ đăng nhập */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="rememberMe"
                name="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-primary border-border cursor-pointer"
              />
              <label htmlFor="rememberMe" className="text-body-sm text-secondary-text cursor-pointer select-none">
                Ghi nhớ đăng nhập cho lần sau
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors cursor-pointer shadow-xs font-semibold"
            >
              {loading && (
                <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
              )}
              <span>{loading ? 'Đang xử lý...' : 'Đăng nhập'}</span>
            </button>
          </form>

          <p className="text-center text-body-md text-secondary-text pt-2">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-semibold text-primary hover:text-primary-hover">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
