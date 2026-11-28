import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth() || {};

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/admin', label: 'Tổng quan', icon: 'dashboard', exact: true },
    { path: '/admin/courses', label: 'Quản lý khóa học', icon: 'library_books' },
    { path: '/admin/users', label: 'Quản lý người dùng', icon: 'group' },
    { path: '/admin/transactions', label: 'Giao dịch & Doanh thu', icon: 'payments' },
  ];

  const isNavActive = (item) => {
    if (item.exact) {
      return location.pathname === item.path;
    }
    return location.pathname.startsWith(item.path);
  };

  const getBreadcrumbTitle = () => {
    if (location.pathname === '/admin/courses') return 'Quản lý khóa học';
    if (location.pathname === '/admin/users') return 'Quản lý người dùng';
    if (location.pathname === '/admin/transactions') return 'Giao dịch & Doanh thu';
    return 'Tổng quan';
  };

  return (
    <div className="min-h-screen flex bg-background font-body text-on-background">
      {/* Fixed Admin Sidebar */}
      <aside className="w-64 shrink-0 bg-surface border-r border-border min-h-screen flex flex-col justify-between p-4 sticky top-0 h-screen z-40">
        <div className="flex flex-col gap-6">
          <Link to="/admin" className="inline-flex items-center gap-2.5 px-2 pt-1">
            <span className="w-9 h-9 rounded-md bg-navy text-on-navy flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
            </span>
            <div>
              <span className="font-headline text-title-md text-navy block leading-tight font-bold">CourseOnline</span>
              <span className="text-body-sm text-primary font-label font-semibold">Admin Portal</span>
            </div>
          </Link>

          <nav className="flex flex-col gap-1.5" aria-label="Menu quản trị">
            {navItems.map((item) => {
              const active = isNavActive(item);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label text-label-lg transition-colors ${
                    active
                      ? 'bg-primary-container text-primary font-bold shadow-xs'
                      : 'text-secondary-text hover:bg-surface-subtle hover:text-navy font-medium'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Về trang học viên + Đăng xuất */}
        <div className="pt-4 border-t border-border flex flex-col gap-1.5">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-md text-secondary-text hover:bg-surface-subtle hover:text-navy text-body-md transition-colors font-medium"
          >
            <span className="material-symbols-outlined text-[18px]">storefront</span>
            <span>Về trang học viên</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3 py-2 rounded-md text-error-text hover:bg-error-container/20 text-body-md transition-colors cursor-pointer w-full text-left font-medium"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-surface border-b border-border px-6 flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body-sm text-secondary-text">
              <span>Admin</span>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              <span className="text-navy font-label font-semibold">{getBreadcrumbTitle()}</span>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5 pl-3 border-l border-border">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="hidden md:flex flex-col">
                <span className="font-label text-label-md text-navy font-semibold">
                  {user?.full_name && user.full_name !== 'Học viên' ? `${user.full_name} (Admin)` : 'Quản trị viên (Admin)'}
                </span>
                <span className="text-[11px] text-secondary-text">{user?.email}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất khỏi hệ thống"
              className="p-2 rounded-md text-secondary-text hover:text-error-text hover:bg-error-container/20 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Outlet */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
