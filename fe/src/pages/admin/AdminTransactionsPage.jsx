import { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { formatDate } from '../../utils/formatDate.js';
import Pagination from '../../components/common/Pagination.jsx';

export default function AdminTransactionsPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    async function fetchTransactions() {
      try {
        setLoading(true);
        const data = await adminApi.getTransactions({
          page: 1,
          limit: 100,
          search: searchTerm,
          status: statusFilter,
        });
        setOrders(data?.transactions || []);
      } catch (err) {
        console.error('Lỗi tải danh sách giao dịch:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchTransactions();
  }, [searchTerm, statusFilter]);

  const safeOrders = Array.isArray(orders) ? orders : [];
  const totalOrders = safeOrders.length;
  let totalRevenue = 0;
  let paidCount = 0;
  let pendingCount = 0;
  let failedCount = 0;

  safeOrders.forEach((o) => {
    if (o.status === 'paid') {
      totalRevenue += Number(o.amount || 0);
      paidCount += 1;
    } else if (o.status === 'pending') {
      pendingCount += 1;
    } else {
      failedCount += 1;
    }
  });

  const totalPages = Math.ceil(safeOrders.length / itemsPerPage) || 1;
  const paginatedOrders = safeOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-md text-navy">Giao dịch &amp; Đối soát SePay</h1>
        <p className="text-body-md text-secondary-text">
          Lịch sử giao dịch thanh toán chuyển khoản qua VietQR được xử lý qua Backend API.
        </p>
      </div>

      {/* 4 Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Tổng giao dịch</p>
          <p className="font-headline text-headline-md text-navy tabular-nums mt-1 font-bold">
            {totalOrders}
          </p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Tổng tiền thực thu (Paid)</p>
          <p className="font-headline text-headline-md text-on-success-container tabular-nums mt-1 font-bold">
            {formatCurrency(totalRevenue)}
          </p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Đang chờ (Pending)</p>
          <p className="font-headline text-headline-md text-on-warning-container tabular-nums mt-1 font-bold">
            {pendingCount}
          </p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Hủy / Thất bại</p>
          <p className="font-headline text-headline-md text-error-text tabular-nums mt-1 font-bold">
            {failedCount}
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-surface rounded-xl border border-border p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1 flex items-center">
          <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo mã đơn hàng (OC...), email hoặc khóa học..."
            className="w-full rounded-md border border-border bg-background pl-9 pr-3 py-2 text-body-md focus:border-primary focus:bg-surface focus:outline-none transition-colors"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-body-md text-navy focus:border-primary focus:outline-none cursor-pointer"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="paid">Paid (Đã thanh toán)</option>
          <option value="pending">Pending (Chờ thanh toán)</option>
          <option value="cancelled">Cancelled (Đã hủy)</option>
        </select>
      </section>

      {/* Reconciliation Table */}
      <section className="bg-surface rounded-xl border border-border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead className="bg-surface-subtle border-b border-border">
              <tr>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-subtle">Mã đơn hàng</th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-subtle">Khách hàng</th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-subtle">Khóa học</th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-subtle">Số tiền</th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-subtle">Thời gian</th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-subtle">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-secondary-text">
                    <span className="material-symbols-outlined text-primary text-[28px] animate-spin">
                      progress_activity
                    </span>
                    <p className="mt-2 text-body-sm">Đang tải lịch sử giao dịch...</p>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-secondary-text text-body-md">
                    Không tìm thấy giao dịch nào phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-background transition-colors">
                    <td className="px-4 py-3.5 font-mono text-mono-md text-navy font-semibold">
                      {o.order_code}
                    </td>
                    <td className="px-4 py-3.5 text-body-md text-navy">
                      <p className="font-medium">{o.user_name || 'Khách hàng'}</p>
                      <p className="text-body-sm text-secondary-text">{o.user_email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-body-md text-navy">
                      {o.course_title}
                    </td>
                    <td className="px-4 py-3.5 text-body-md text-navy font-bold tabular-nums">
                      {formatCurrency(o.amount)}
                    </td>
                    <td className="px-4 py-3.5 text-body-sm text-secondary-text tabular-nums">
                      {formatDate(o.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      {o.status === 'paid' ? (
                        <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md font-semibold">
                          Đã thanh toán
                        </span>
                      ) : o.status === 'pending' ? (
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

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={orders.length}
          itemsPerPage={itemsPerPage}
          itemName="giao dịch"
        />
      </section>
    </div>
  );
}
