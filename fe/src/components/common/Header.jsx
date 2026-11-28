import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout } = useAuth() || {};

  const [headerSearch, setHeaderSearch] = useState(searchParams.get('q') || '');
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notiRef = useRef(null);

  useEffect(() => {
    setHeaderSearch(searchParams.get('q') || '');
  }, [searchParams]);

  // Tải danh sách thông báo của người dùng
  useEffect(() => {
    const notiKey = user?.id ? `courseonline_notis_${user.id}` : 'courseonline_notis_guest';
    try {
      const data = localStorage.getItem(notiKey);
      if (data) {
        setNotifications(JSON.parse(data));
      } else {
        const defaultNotis = [
          {
            id: 'welcome',
            title: 'Chào mừng đến với CourseOnline',
            message: 'Khám phá các khóa học thực chiến và thanh toán tiện lợi qua VietQR.',
            time: 'Hôm nay',
            unread: false,
          },
        ];
        setNotifications(defaultNotis);
      }
    } catch {}
  }, [user?.id]);

  // Đóng thông báo khi click ngoài
  useEffect(() => {
    function handleClickOutside(e) {
      if (notiRef.current && !notiRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAllRead = () => {
    const updated = notifications.map((n) => ({ ...n, unread: false }));
    setNotifications(updated);
    const notiKey = user?.id ? `courseonline_notis_${user.id}` : 'courseonline_notis_guest';
    try {
      localStorage.setItem(notiKey, JSON.stringify(updated));
    } catch {}
  };

  const handleNotificationClick = (item) => {
    // 1. Đánh dấu thông báo này là đã đọc
    const notiKey = user?.id ? `courseonline_notis_${user.id}` : 'courseonline_notis_guest';
    const updated = notifications.map((n) =>
      n.id === item.id ? { ...n, unread: false } : n
    );
    setNotifications(updated);
    try {
      localStorage.setItem(notiKey, JSON.stringify(updated));
    } catch {}

    // 2. Đóng dropdown
    setShowNotifications(false);

    // 3. Chuyển hướng đến khóa học hoặc trang cá nhân tương ứng
    if (item.url) {
      if (item.url.startsWith('/#')) {
        const targetId = item.url.replace('/#', '');
        navigate('/');
        setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } else {
        navigate(item.url);
      }
    } else if (item.courseSlug) {
      navigate(`/courses/${item.courseSlug}`);
    } else {
      navigate('/account');
    }
  };

  const handleLogoOrHomeClick = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleExploreCourses = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const el = document.getElementById('featured-courses');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/#featured-courses');
    }
  };

  const handleCategoriesClick = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const el = document.getElementById('categories');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/#categories');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (headerSearch.trim()) {
      navigate(`/?q=${encodeURIComponent(headerSearch.trim())}`);
      setTimeout(() => {
        const el = document.getElementById('featured-courses');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      navigate('/');
    }
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-50 bg-surface border-b border-border shadow-xs">
      <div className="max-w-7xl mx-auto px-md sm:px-lg lg:px-xl h-16 flex items-center justify-between gap-4">
        {/* Logo & Main Nav */}
        <div className="flex items-center gap-6 lg:gap-8">
          <a
            href="/"
            onClick={handleLogoOrHomeClick}
            className="inline-flex items-center gap-2.5 shrink-0 cursor-pointer"
            title="CourseOnline - Về đầu trang chủ"
          >
            <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[22px]">school</span>
            </span>
            <span className="font-headline text-headline-sm text-navy tracking-tight font-bold">CourseOnline</span>
          </a>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Điều hướng chính">
            <a
              href="/"
              onClick={handleLogoOrHomeClick}
              className={`font-label text-label-lg transition-colors py-1 cursor-pointer ${
                isActive('/')
                  ? 'text-primary font-semibold border-b-2 border-primary'
                  : 'text-secondary-text hover:text-navy'
              }`}
            >
              Trang chủ
            </a>

            <button
              type="button"
              onClick={handleExploreCourses}
              className="font-label text-label-lg text-secondary-text hover:text-navy transition-colors py-1 cursor-pointer"
            >
              Khám phá khóa học
            </button>

            <button
              type="button"
              onClick={handleCategoriesClick}
              className="font-label text-label-lg text-secondary-text hover:text-navy transition-colors py-1 cursor-pointer"
            >
              Danh mục
            </button>

            {user && (
              <Link
                to="/my-courses"
                className={`font-label text-label-lg transition-colors py-1 ${
                  isActive('/my-courses')
                    ? 'text-primary font-semibold border-b-2 border-primary'
                    : 'text-secondary-text hover:text-navy'
                }`}
              >
                Khóa học của tôi
              </Link>
            )}
          </nav>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-sm relative items-center">
          <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3.5 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={headerSearch}
            onChange={(e) => setHeaderSearch(e.target.value)}
            placeholder="Tìm khóa học ReactJS, Node.js, UI/UX..."
            className="w-full rounded-md border border-border bg-background pl-10 pr-3.5 py-2 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
          />
        </form>

        {/* Actions (Notifications / Admin Link / Login / Profile) */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Notification Bell */}
          <div className="relative" ref={notiRef}>
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                if (!showNotifications && unreadCount > 0) {
                  handleMarkAllRead();
                }
              }}
              title="Thông báo"
              className="relative p-2 rounded-md border border-border bg-surface text-secondary-text hover:text-navy hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px] block">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-error text-on-error font-bold text-[10px] flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-surface border border-border rounded-xl shadow-lg z-50 overflow-hidden py-2">
                <div className="px-4 py-2 border-b border-border flex items-center justify-between">
                  <h4 className="font-headline text-title-md text-navy font-bold">Thông báo</h4>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-primary text-[12px] font-medium hover:underline"
                    >
                      Đánh dấu đã đọc
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-secondary-text text-body-sm">
                      Không có thông báo mới.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        className={`w-full text-left p-3.5 hover:bg-surface-subtle transition-colors flex gap-3 cursor-pointer group ${
                          n.unread ? 'bg-primary-container/20' : ''
                        }`}
                      >
                        <span className="w-8 h-8 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                          <span className="material-symbols-outlined text-[18px]">
                            {n.title.includes('thành công') ? 'check_circle' : 'notifications'}
                          </span>
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="font-title text-body-md font-semibold text-navy line-clamp-1 group-hover:text-primary transition-colors">
                            {n.title}
                          </p>
                          <p className="text-body-sm text-secondary-text line-clamp-2 mt-0.5">
                            {n.message}
                          </p>
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-[11px] text-secondary-text block">
                              {n.time}
                            </span>
                            <span className="text-[11px] text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                              <span>Xem ngay</span>
                              <span className="material-symbols-outlined text-[12px]">arrow_forward</span>
                            </span>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Admin Portal Button for Admin Users */}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-navy text-on-navy font-label text-label-md hover:bg-navy/90 transition-colors shadow-xs font-semibold"
              title="Vào trang quản trị hệ thống"
            >
              <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
              <span>Admin Portal</span>
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/account?tab=profile"
                title="Thông tin tài khoản & Lịch sử giao dịch"
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md hover:bg-surface-subtle transition-colors cursor-pointer ${
                  isActive('/account') ? 'bg-surface-subtle border border-border' : ''
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                  {user?.full_name ? user.full_name.charAt(0).toUpperCase() : (user?.role === 'admin' ? 'A' : 'U')}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-body-md font-semibold text-navy leading-tight">
                    {user?.role === 'admin'
                      ? (user?.full_name && user.full_name !== 'Học viên' ? user.full_name : 'Quản trị viên')
                      : (user?.full_name || user?.email || 'Học viên')}
                  </span>
                  {user?.role === 'admin' && (
                    <span className="text-[11px] text-primary font-bold">Admin Portal</span>
                  )}
                </div>
              </Link>
              <button
                type="button"
                onClick={logout}
                title="Đăng xuất"
                className="p-2 rounded-md text-secondary-text hover:text-error-text hover:bg-error-container/20 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">logout</span>
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-md border border-border bg-surface text-navy font-label text-label-lg hover:bg-surface-subtle transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors shadow-xs font-semibold"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
