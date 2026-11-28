import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../../components/common/Header.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { enrollmentApi } from '../../api/enrollmentApi.js';
import { orderApi } from '../../api/orderApi.js';
import { supabase } from '../../config/supabase.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { formatDate } from '../../utils/formatDate.js';
import Pagination from '../../components/common/Pagination.jsx';

export default function AccountHistoryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const { user, logout, updateProfile } = useAuth() || {};

  const [activeTab, setActiveTab] = useState(tabParam === 'history' ? 'history' : tabParam === 'courses' ? 'courses' : 'profile');
  const [enrollments, setEnrollments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [orderPage, setOrderPage] = useState(1);
  const ordersPerPage = 6;

  // Profile Form States
  const [profileName, setProfileName] = useState(user?.full_name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  useEffect(() => {
    if (user?.full_name) {
      setProfileName(user.full_name);
    }
  }, [user?.full_name]);

  useEffect(() => {
    async function loadUserData() {
      if (!user?.id) return;
      try {
        setLoading(true);
        // Tải khóa học đã mua qua Backend API
        const enrollData = await enrollmentApi.getMyCourses();
        const enrollList = Array.isArray(enrollData) ? enrollData : (enrollData?.courses || []);
        setEnrollments(enrollList);

        // Tải lịch sử đơn hàng qua Backend API
        const orderData = await orderApi.getMyOrders();
        const orderList = Array.isArray(orderData) ? orderData : (orderData?.orders || []);
        setOrders(orderList);
      } catch (err) {
        console.error('Lỗi tải dữ liệu tài khoản:', err);
      } finally {
        setLoading(false);
      }
    }

    loadUserData();
  }, [user?.id]); // Chỉ trigger khi user.id thay đổi, tránh re-render khi alt-tab

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSuccess('');
    setProfileError('');

    if (!profileName.trim()) {
      setProfileError('Vui lòng nhập họ và tên.');
      return;
    }

    // Nếu người dùng muốn đổi mật khẩu
    if (newPassword || currentPassword) {
      if (!currentPassword) {
        setProfileError('Vui lòng nhập mật khẩu hiện tại để xác thực trước khi đổi mật khẩu mới.');
        return;
      }

      if (newPassword.length < 6) {
        setProfileError('Mật khẩu mới phải có tối thiểu 6 ký tự.');
        return;
      }

      if (newPassword !== confirmPassword) {
        setProfileError('Mật khẩu xác nhận không khớp.');
        return;
      }
    }

    try {
      setProfileSaving(true);

      // Nếu có đổi mật khẩu, xác thực mật khẩu hiện tại trước
      if (newPassword && currentPassword) {
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });

        if (authErr) {
          setProfileError('Mật khẩu hiện tại không chính xác. Vui lòng kiểm tra lại.');
          setProfileSaving(false);
          return;
        }

        // Cập nhật mật khẩu mới
        const { error: updatePwdErr } = await supabase.auth.updateUser({
          password: newPassword,
        });

        if (updatePwdErr) throw updatePwdErr;
      }

      // Cập nhật thông tin họ tên
      await updateProfile({ fullName: profileName.trim() });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setProfileSuccess('Cập nhật thông tin tài khoản thành công!');
    } catch (err) {
      console.error('Lỗi lưu thông tin:', err);
      setProfileError(err.message || 'Không thể cập nhật thông tin.');
    } finally {
      setProfileSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col font-body">
        <Header />
        <div className="flex-1 max-w-md mx-auto px-4 py-16 text-center">
          <div className="p-8 rounded-xl bg-surface border border-border shadow-xs flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-primary text-[48px]">lock</span>
            <h2 className="text-headline-sm font-headline text-navy">Yêu cầu đăng nhập</h2>
            <p className="text-secondary-text text-body-md">
              Vui lòng đăng nhập để xem thông tin cá nhân và các khóa học đã mua.
            </p>
            <Link
              to="/login"
              className="w-full py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors font-semibold"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const safeOrders = Array.isArray(orders) ? orders : (orders?.orders || []);
  const safeEnrollments = Array.isArray(enrollments) ? enrollments : (enrollments?.courses || []);

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col font-body">
      <Header />

      <div className="flex-1 max-w-7xl w-full mx-auto px-md sm:px-lg py-lg lg:py-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar */}
        <aside className="lg:col-span-3 flex flex-col gap-2 bg-surface rounded-xl border border-border p-4 shadow-xs">
          {/* User Profile Summary */}
          <div className="flex items-center gap-3 pb-4 mb-2 border-b border-border">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shrink-0">
              {user.full_name ? user.full_name.charAt(0).toUpperCase() : (user.role === 'admin' ? 'A' : 'U')}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="font-title text-title-md text-navy font-semibold truncate">
                  {user.full_name || (user.role === 'admin' ? 'Quản trị viên' : 'Học viên')}
                </p>
                {user.role === 'admin' && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-navy text-on-navy">Admin</span>
                )}
              </div>
              <p className="text-body-sm text-secondary-text truncate">{user.email}</p>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-navy text-on-navy text-[12px] font-semibold hover:bg-navy/90 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">admin_panel_settings</span>
                  <span>Vào Cổng Admin</span>
                </Link>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleTabChange('profile')}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg text-left transition-colors cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-primary-container text-primary font-semibold'
                : 'text-secondary-text hover:bg-surface-subtle hover:text-navy'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">person</span>
            <span>Thông tin cá nhân & Mật khẩu</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('history')}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg text-left transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-primary-container text-primary font-semibold'
                : 'text-secondary-text hover:bg-surface-subtle hover:text-navy'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">receipt_long</span>
            <span>Lịch sử giao dịch ({safeOrders.length})</span>
          </button>

          <Link
            to="/my-courses"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg text-secondary-text hover:bg-surface-subtle hover:text-primary transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">school</span>
            <span>Đến Khóa học của tôi ({safeEnrollments.length})</span>
            <span className="material-symbols-outlined text-[16px] ml-auto">arrow_forward</span>
          </Link>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-md text-error-text hover:bg-error-container/20 font-label text-label-lg mt-4 pt-3 border-t border-border transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span>Đăng xuất</span>
          </button>
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 flex flex-col gap-6">
          {activeTab === 'courses' ? (
            /* Tab 1: Khóa học của tôi */
            <section className="flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <h1 className="font-headline text-headline-sm text-navy">Khóa học đã sở hữu</h1>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 text-primary font-label text-label-md hover:underline font-medium"
                >
                  <span>Khám phá thêm khóa học</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
              </div>

              {loading ? (
                <div className="flex justify-center py-12">
                  <span className="material-symbols-outlined text-primary text-[32px] animate-spin">
                    progress_activity
                  </span>
                </div>
              ) : safeEnrollments.length === 0 ? (
                <div className="p-8 text-center bg-surface rounded-xl border border-border flex flex-col items-center gap-3">
                  <span className="material-symbols-outlined text-secondary-text text-[40px]">menu_book</span>
                  <p className="text-secondary-text text-body-md">Bạn chưa sở hữu khóa học nào.</p>
                  <Link
                    to="/"
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors font-medium"
                  >
                    Xem danh sách khóa học
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {safeEnrollments.map((en) => {
                    const c = en.course || en.courses;
                    return (
                      <div
                        key={en.enrollmentId || en.id}
                        className="bg-surface rounded-xl border border-border overflow-hidden shadow-xs flex flex-col"
                      >
                        <img
                          src={c?.thumbnail_url || '/images/img_06_1.png'}
                          alt={c?.title}
                          className="w-full h-40 object-cover"
                        />
                        <div className="p-5 flex flex-col flex-1 justify-between gap-3">
                          <div>
                            <h3 className="font-title text-title-md text-navy font-semibold line-clamp-1">
                              {c?.title}
                            </h3>
                            <p className="text-body-sm text-secondary-text mt-1">
                              Giảng viên: {c?.instructor_name || 'CourseOnline'}
                            </p>
                          </div>
                          <Link
                            to={`/courses/${c?.slug}`}
                            className="w-full text-center py-2.5 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors font-semibold"
                          >
                            Vào học tiếp
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : activeTab === 'history' ? (
            /* Tab 2: Lịch sử giao dịch */
            <section className="flex flex-col gap-5">
              <h1 className="font-headline text-headline-sm text-navy pb-3 border-b border-border">
                Lịch sử giao dịch
              </h1>

              {loading ? (
                <div className="flex justify-center py-12">
                  <span className="material-symbols-outlined text-primary text-[32px] animate-spin">
                    progress_activity
                  </span>
                </div>
              ) : safeOrders.length === 0 ? (
                <div className="p-8 text-center bg-surface rounded-xl border border-border flex flex-col items-center gap-2">
                  <span className="material-symbols-outlined text-secondary-text text-[40px]">receipt_long</span>
                  <p className="text-secondary-text text-body-md">Chưa có giao dịch nào được ghi nhận.</p>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-surface overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-body-sm">
                      <thead className="bg-surface-subtle border-b border-border font-label text-secondary-text">
                        <tr>
                          <th className="p-4">Mã đơn hàng</th>
                          <th className="p-4">Khóa học</th>
                          <th className="p-4">Số tiền</th>
                          <th className="p-4">Thời gian</th>
                          <th className="p-4">Trạng thái</th>
                          <th className="p-4">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {safeOrders
                          .slice((orderPage - 1) * ordersPerPage, orderPage * ordersPerPage)
                          .map((ord) => (
                            <tr key={ord.id} className="hover:bg-surface-subtle/50 transition-colors">
                              <td className="p-4 font-mono font-bold text-navy">{ord.order_code}</td>
                              <td className="p-4 font-medium text-navy max-w-xs truncate">
                                {ord.course_title_snapshot || ord.courses?.title}
                              </td>
                              <td className="p-4 font-semibold text-primary">{formatCurrency(ord.amount)}</td>
                              <td className="p-4 text-secondary-text">{formatDate(ord.created_at)}</td>
                              <td className="p-4">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                    ord.status === 'paid'
                                      ? 'bg-success-container text-on-success-container'
                                      : ord.status === 'pending'
                                      ? 'bg-primary-container text-primary'
                                      : 'bg-error-container text-error-text'
                                  }`}
                                >
                                  {ord.status === 'paid'
                                    ? 'Thành công'
                                    : ord.status === 'pending'
                                    ? 'Chờ thanh toán'
                                    : 'Thất bại'}
                                </span>
                              </td>
                              <td className="p-4">
                                {ord.status === 'paid' ? (
                                  <Link
                                    to={`/payment-result/${ord.order_code}`}
                                    className="text-primary hover:underline font-medium"
                                  >
                                    Xem hóa đơn
                                  </Link>
                                ) : (
                                  <Link
                                    to={`/checkout/${ord.course_id}`}
                                    className="text-primary hover:underline font-medium"
                                  >
                                    Thanh toán lại
                                  </Link>
                                )}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  <Pagination
                    currentPage={orderPage}
                    totalPages={Math.ceil(safeOrders.length / ordersPerPage) || 1}
                    onPageChange={setOrderPage}
                    totalItems={safeOrders.length}
                    itemsPerPage={ordersPerPage}
                    itemName="đơn hàng"
                  />
                </div>
              )}
            </section>
          ) : (
            /* Tab 3: Thông tin cá nhân (Profile) */
            <section className="flex flex-col gap-5">
              <h1 className="font-headline text-headline-sm text-navy pb-3 border-b border-border">
                Thông tin cá nhân
              </h1>

              {profileSuccess && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-success-container text-on-success-container border border-success/20 text-body-sm">
                  <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-success">check_circle</span>
                  <p>{profileSuccess}</p>
                </div>
              )}

              {profileError && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-error-container text-on-error-container border border-error/20 text-body-sm">
                  <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-error-text">error</span>
                  <p className="text-error-text">{profileError}</p>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="bg-surface rounded-xl border border-border p-6 shadow-xs flex flex-col gap-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Họ và tên */}
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-navy font-medium">Họ và tên</span>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      required
                      className="w-full rounded-md border border-border bg-surface px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                    />
                  </label>

                  {/* Email */}
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-navy font-medium">Địa chỉ Email</span>
                    <input
                      type="email"
                      value={user.email}
                      disabled
                      className="w-full rounded-md border border-border bg-surface-subtle px-3.5 py-2.5 text-body-md text-secondary-text cursor-not-allowed"
                    />
                  </label>

                  {/* Vai trò */}
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-navy font-medium">Vai trò hệ thống</span>
                    <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1.5 rounded-full bg-primary-container text-primary font-semibold text-body-sm">
                      <span className="material-symbols-outlined text-[16px]">school</span>
                      <span>Học viên chính thức</span>
                    </span>
                  </div>
                </div>

                {/* Đổi mật khẩu bảo mật: Cần nhập mật khẩu hiện tại */}
                <div className="pt-6 border-t border-border flex flex-col gap-4">
                  <h3 className="font-title text-title-md text-navy font-semibold">Thay đổi mật khẩu</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Mật khẩu hiện tại */}
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-navy font-medium">
                        Mật khẩu hiện tại
                      </span>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Nhập mật khẩu đang dùng"
                        className="w-full rounded-md border border-border bg-surface px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                      />
                    </label>

                    {/* Mật khẩu mới */}
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-navy font-medium">
                        Mật khẩu mới
                      </span>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Tối thiểu 6 ký tự"
                        className="w-full rounded-md border border-border bg-surface px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                      />
                    </label>

                    {/* Xác nhận mật khẩu mới */}
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-navy font-medium">
                        Xác nhận mật khẩu mới
                      </span>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Nhập lại mật khẩu mới"
                        className="w-full rounded-md border border-border bg-surface px-3.5 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                      />
                    </label>
                  </div>
                </div>

                <div className="pt-4 border-t border-border flex justify-end">
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-6 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors shadow-xs font-semibold cursor-pointer"
                  >
                    {profileSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </div>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
