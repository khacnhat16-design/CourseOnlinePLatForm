import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/adminApi.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { formatDate } from '../../utils/formatDate.js';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalUsers: 0,
    totalCourses: 0,
    totalOrders: 0,
    paidOrdersCount: 0,
    pendingOrdersCount: 0,
    cancelledOrdersCount: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setLoading(true);
        const data = await adminApi.getDashboardStats();
        if (data) {
          setStats(data.stats || {});
          setRecentOrders(data.recentOrders || []);
        }
      } catch (err) {
        console.error('Lỗi tải dữ liệu dashboard admin:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  const totalOrders = stats.totalOrders || 0;
  const paidOrders = stats.paidOrdersCount || 0;
  const pendingOrders = stats.pendingOrdersCount || 0;
  const cancelledOrders = stats.cancelledOrdersCount || 0;

  const successRate = totalOrders > 0 ? Math.round((paidOrders / totalOrders) * 100) : 100;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-md text-navy">Tổng quan hệ thống</h1>
          <p className="text-body-md text-secondary-text">
            Theo dõi doanh thu thực tế, người dùng và đơn hàng qua API quản trị tập trung.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/admin/courses"
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-md font-semibold hover:bg-primary-hover transition-colors shadow-xs flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Quản lý khóa học</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Doanh thu */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-secondary-text">Tổng doanh thu</span>
            <div className="w-10 h-10 rounded-lg bg-success-container text-success flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">payments</span>
            </div>
          </div>
          <div className="mt-4">
            <span className="font-headline text-headline-lg text-navy font-bold tabular-nums">
              {formatCurrency(stats.totalRevenue || 0)}
            </span>
            <p className="text-body-sm text-secondary-text mt-1">Đã đối soát thành công qua VietQR</p>
          </div>
        </div>

        {/* Khách hàng */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-secondary-text">Tổng học viên</span>
            <div className="w-10 h-10 rounded-lg bg-primary-container text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">group</span>
            </div>
          </div>
          <div className="mt-4">
            <span className="font-headline text-headline-lg text-navy font-bold tabular-nums">
              {stats.totalUsers || 0}
            </span>
            <p className="text-body-sm text-secondary-text mt-1">Tài khoản học viên trên hệ thống</p>
          </div>
        </div>

        {/* Khóa học */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-secondary-text">Khóa học hiện có</span>
            <div className="w-10 h-10 rounded-lg bg-warning-container text-on-warning-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">menu_book</span>
            </div>
          </div>
          <div className="mt-4">
            <span className="font-headline text-headline-lg text-navy font-bold tabular-nums">
              {stats.totalCourses || 0}
            </span>
            <p className="text-body-sm text-secondary-text mt-1">Tổng số khóa học trong catalog</p>
          </div>
        </div>

        {/* Tỷ lệ thanh toán */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-secondary-text">Tỷ lệ thanh toán</span>
            <div className="w-10 h-10 rounded-lg bg-primary-container text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">check_circle</span>
            </div>
          </div>
          <div className="mt-4">
            <span className="font-headline text-headline-lg text-navy font-bold tabular-nums">
              {successRate}%
            </span>
            <p className="text-body-sm text-secondary-text mt-1">
              {paidOrders} / {totalOrders} đơn hoàn tất
            </p>
          </div>
        </div>
      </section>

      {/* Trạng thái đơn hàng */}
      <section className="bg-surface rounded-xl border border-border p-6 shadow-xs">
        <h2 className="font-headline text-headline-sm text-navy mb-4">Chi tiết trạng thái đơn hàng</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-success-container/30 border border-success/20 flex flex-col gap-1">
            <span className="text-body-sm font-medium text-success">Đã thanh toán</span>
            <span className="font-headline text-headline-md text-navy tabular-nums font-bold">
              {paidOrders}
            </span>
            <span className="text-[12px] text-secondary-text">Đã mở quyền sở hữu khóa học</span>
          </div>

          <div className="p-4 rounded-xl bg-warning-container/30 border border-warning/20 flex flex-col gap-1">
            <span className="text-body-sm font-medium text-warning-text">Chờ chuyển khoản</span>
            <span className="font-headline text-headline-md text-navy tabular-nums font-bold">
              {pendingOrders}
            </span>
            <span className="text-[12px] text-secondary-text">Đang chờ webhook ngân hàng</span>
          </div>

          <div className="p-4 rounded-xl bg-error-container/30 border border-error/20 flex flex-col gap-1">
            <span className="text-body-sm font-medium text-error-text">Đã hủy / Hết hạn</span>
            <span className="font-headline text-headline-md text-navy tabular-nums font-bold">
              {cancelledOrders}
            </span>
            <span className="text-[12px] text-secondary-text">Đã hủy hoặc hết hạn thời gian giữ đơn</span>
          </div>
        </div>
      </section>

      {/* Bảng giao dịch gần đây */}
      <section className="bg-surface rounded-xl border border-border shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h2 className="font-headline text-headline-sm text-navy">Giao dịch gần đây</h2>
          <Link to="/admin/transactions" className="font-label text-label-md text-primary hover:underline">
            Xem tất cả
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead className="bg-surface-subtle border-b border-border">
              <tr>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Mã đơn hàng</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Khách hàng</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Khóa học</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Số tiền</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Thời gian</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-secondary-text">
                    <span className="material-symbols-outlined text-primary text-[28px] animate-spin">
                      progress_activity
                    </span>
                    <p className="mt-2 text-body-sm">Đang tải dữ liệu giao dịch...</p>
                  </td>
                </tr>
              ) : recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-secondary-text text-body-md">
                    Chưa có giao dịch phát sinh nào trên hệ thống.
                  </td>
                </tr>
              ) : (
                recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-background transition-colors">
                    <td className="px-5 py-3.5 font-mono text-mono-md text-navy font-medium">
                      {order.order_code}
                    </td>
                    <td className="px-5 py-3.5 text-body-md text-navy">
                      <p className="font-medium">{order.user_name || order.profiles?.full_name || 'Khách hàng'}</p>
                      <p className="text-body-sm text-secondary-text">{order.user_email || order.profiles?.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-body-md text-navy">
                      {order.course_title || order.course_title_snapshot || order.courses?.title}
                    </td>
                    <td className="px-5 py-3.5 text-body-md text-navy font-semibold tabular-nums">
                      {formatCurrency(order.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-body-sm text-secondary-text tabular-nums">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      {order.status === 'paid' ? (
                        <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md font-semibold">
                          Đã thanh toán
                        </span>
                      ) : order.status === 'pending' ? (
                        <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-md font-semibold">
                          Chờ thanh toán
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-error-container text-error-text font-label text-label-md font-semibold">
                          Đã hủy
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
