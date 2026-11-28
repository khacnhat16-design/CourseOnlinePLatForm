import { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi.js';
import { formatDate } from '../../utils/formatDate.js';
import Pagination from '../../components/common/Pagination.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Xác nhận',
    isDanger: false,
    onConfirm: null,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const showToast = (msg, type = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await adminApi.getUsers({
        page: 1,
        limit: 100,
        search: searchTerm,
        status: statusFilter,
      });
      setUsers(data?.users || []);
    } catch (err) {
      console.error('Lỗi tải danh sách người dùng:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [searchTerm, statusFilter]);

  const safeUsers = Array.isArray(users) ? users : [];
  const totalUsers = safeUsers.length;
  const activeUsers = safeUsers.filter((u) => u.status === 'active').length;
  const inactiveUsers = safeUsers.filter((u) => u.status === 'inactive').length;

  const totalPages = Math.ceil(safeUsers.length / itemsPerPage) || 1;
  const paginatedUsers = safeUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Chuyển đổi trạng thái tài khoản (Active <-> Inactive) qua ConfirmModal
  const handleToggleStatus = (user) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    const actionLabel = newStatus === 'inactive' ? 'tạm khóa' : 'kích hoạt lại';

    setConfirmDialog({
      isOpen: true,
      title: `Xác nhận ${actionLabel} tài khoản`,
      message: `Bạn có chắc chắn muốn ${actionLabel} tài khoản "${user.email}"?`,
      confirmText: newStatus === 'inactive' ? 'Khóa tài khoản' : 'Mở khóa',
      isDanger: newStatus === 'inactive',
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        try {
          await adminApi.updateUserStatus(user.id, newStatus);
          setUsers((prev) =>
            prev.map((u) => (u.id === user.id ? { ...u, status: newStatus } : u))
          );
          showToast(`Đã ${actionLabel} tài khoản ${user.email} thành công.`);
        } catch (err) {
          console.error('Lỗi cập nhật trạng thái người dùng:', err);
          showToast('Không thể cập nhật trạng thái: ' + (err.response?.data?.message || err.message), 'error');
        }
      },
    });
  };

  // Cập nhật vai trò (Role: user / admin) qua ConfirmModal
  const handleToggleRole = (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    const roleLabel = newRole === 'admin' ? 'Quản trị viên (Admin)' : 'Học viên (User)';

    setConfirmDialog({
      isOpen: true,
      title: 'Xác nhận thay đổi vai trò',
      message: `Bạn có chắc chắn muốn chuyển vai trò của "${user.email}" thành "${roleLabel}"?`,
      confirmText: 'Đổi vai trò',
      isDanger: false,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        try {
          await adminApi.updateUserRole(user.id, newRole);
          setUsers((prev) =>
            prev.map((u) => (u.id === user.id ? { ...u, role: newRole } : u))
          );
          showToast(`Đã đổi vai trò ${user.email} thành ${roleLabel}.`);
        } catch (err) {
          console.error('Lỗi đổi vai trò:', err);
          showToast('Không thể đổi vai trò: ' + (err.response?.data?.message || err.message), 'error');
        }
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg shadow-lg border flex items-center gap-2 animate-bounce ${
            toastType === 'error'
              ? 'bg-error-container text-error-text border-error/20'
              : 'bg-navy text-on-navy border-border'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[20px] ${
              toastType === 'error' ? 'text-error-text' : 'text-success'
            }`}
          >
            {toastType === 'error' ? 'error' : 'check_circle'}
          </span>
          <span className="text-body-md font-medium">{toastMessage}</span>
        </div>
      )}

      {/* In-app Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        isDanger={confirmDialog.isDanger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />

      <div>
        <h1 className="font-headline text-headline-md text-navy">Quản lý người dùng</h1>
        <p className="text-body-md text-secondary-text">
          Xem thông tin học viên, tìm kiếm và quản lý trạng thái tài khoản (Hoạt động / Tạm khóa) qua Backend API.
        </p>
      </div>

      {/* 3 Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Tổng người dùng</p>
          <p className="font-headline text-headline-md text-navy tabular-nums mt-1 font-bold">
            {totalUsers}
          </p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Đang hoạt động (Active)</p>
          <p className="font-headline text-headline-md text-on-success-container tabular-nums mt-1 font-bold">
            {activeUsers}
          </p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Ngưng hoạt động (Inactive)</p>
          <p className="font-headline text-headline-md text-error-text tabular-nums mt-1 font-bold">
            {inactiveUsers}
          </p>
        </div>
      </section>

      {/* Search & Filters */}
      <section className="bg-surface rounded-xl border border-border p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1 flex items-center">
          <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo họ tên hoặc email..."
            className="w-full rounded-md border border-border bg-background pl-9 pr-3 py-2 text-body-md focus:border-primary focus:bg-surface focus:outline-none transition-colors"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-body-md text-navy focus:border-primary focus:outline-none cursor-pointer"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Active (Đang hoạt động)</option>
          <option value="inactive">Inactive (Tạm khóa)</option>
        </select>
      </section>

      {/* Users Table */}
      <section className="bg-surface rounded-xl border border-border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead className="bg-surface-subtle border-b border-border">
              <tr>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Học viên</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Email</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Vai trò</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Ngày đăng ký</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Khóa học đã mua</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Trạng thái</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle text-right">Quản lý trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-secondary-text">
                    <span className="material-symbols-outlined text-primary text-[28px] animate-spin">
                      progress_activity
                    </span>
                    <p className="mt-2 text-body-sm">Đang tải danh sách người dùng...</p>
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-secondary-text text-body-md">
                    Không tìm thấy người dùng phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-background transition-colors">
                    <td className="px-5 py-3.5 text-body-md text-navy font-medium">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-container text-primary font-bold text-xs flex items-center justify-center">
                          {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <span>{user.full_name || 'Chưa cập nhật'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-body-md text-secondary-text">{user.email}</td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleRole(user)}
                        title="Bấm để thay đổi vai trò (User <-> Admin)"
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm font-semibold cursor-pointer border transition-colors ${
                          user.role === 'admin'
                            ? 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200'
                            : 'bg-surface-subtle text-secondary-text border-border hover:bg-surface-subtle/80'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {user.role === 'admin' ? 'shield_person' : 'person'}
                        </span>
                        <span>{user.role === 'admin' ? 'Admin' : 'Học viên'}</span>
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-body-sm text-secondary-text tabular-nums">
                      {formatDate(user.created_at)}
                    </td>
                    <td className="px-5 py-3.5 text-body-md text-navy font-semibold tabular-nums">
                      {user.enrolled_count || 0} khóa
                    </td>
                    <td className="px-5 py-3.5">
                      {user.status === 'active' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-success"></span>
                          <span>Đang hoạt động</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error-container text-error-text font-label text-label-md font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-error"></span>
                          <span>Tạm khóa</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {user.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user)}
                          className="px-3 py-1.5 rounded-md border border-error/30 text-error-text hover:bg-error-container text-body-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[16px]">lock</span>
                          <span>Khóa tài khoản</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user)}
                          className="px-3 py-1.5 rounded-md border border-success/30 text-success hover:bg-success-container text-body-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[16px]">lock_open</span>
                          <span>Mở khóa</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </section>
    </div>
  );
}
