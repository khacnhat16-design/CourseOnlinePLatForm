import { supabaseAdmin } from '../config/supabase.js';

export const adminService = {
  /**
   * Thống kê tổng quan cho Admin Dashboard
   */
  async getDashboardStats() {
    // 1. Thống kê đơn hàng và doanh thu
    const { data: allOrders, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('id, amount, status, created_at, user_id, course_title_snapshot, courses(title), profiles(full_name, email)')
      .order('created_at', { ascending: false });

    if (orderErr) {
      console.error('Lỗi truy vấn đơn hàng thống kê:', orderErr);
    }

    const orders = allOrders || [];

    const totalOrdersCount = orders.length;
    const paidOrders = orders.filter((o) => o.status === 'paid');
    const pendingOrders = orders.filter((o) => o.status === 'pending');
    const cancelledOrders = orders.filter((o) => o.status === 'cancelled');

    const totalRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

    // 2. Thống kê người dùng
    const { count: totalUsers, error: userErr } = await supabaseAdmin
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (userErr) {
      console.error('Lỗi đếm số lượng người dùng:', userErr);
    }

    // 3. Thống kê khóa học
    const { count: totalCourses, error: courseErr } = await supabaseAdmin
      .from('courses')
      .select('*', { count: 'exact', head: true });

    if (courseErr) {
      console.error('Lỗi đếm số lượng khóa học:', courseErr);
    }

    // 4. Lấy 6 đơn hàng / giao dịch gần nhất
    const recentOrders = orders.slice(0, 6).map((o) => ({
      id: o.id,
      order_code: o.order_code,
      amount: o.amount,
      status: o.status,
      created_at: o.created_at,
      course_title: o.course_title_snapshot || o.courses?.title || 'Khóa học',
      course_title_snapshot: o.course_title_snapshot,
      courses: o.courses,
      user_name: o.profiles?.full_name || 'Học viên',
      user_email: o.profiles?.email || '',
      profiles: o.profiles,
    }));

    return {
      stats: {
        totalRevenue,
        totalUsers: totalUsers || 0,
        totalCourses: totalCourses || 0,
        totalOrders: totalOrdersCount,
        paidOrdersCount: paidOrders.length,
        pendingOrdersCount: pendingOrders.length,
        cancelledOrdersCount: cancelledOrders.length,
      },
      recentOrders,
    };
  },

  /**
   * Lấy danh sách người dùng kèm phân trang, tìm kiếm và lọc trạng thái
   */
  async getUsers({ page = 1, limit = 10, search = '', status = 'all', role = 'all' }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 10);
    const offset = (pageNum - 1) * limitNum;

    let query = supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, role, status, created_at, enrollments(count)', { count: 'exact' });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    if (role && role !== 'all') {
      query = query.eq('role', role);
    }

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(`full_name.ilike.%${s}%,email.ilike.%${s}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limitNum - 1);

    const { data: users, count, error } = await query;
    if (error) {
      console.error('Lỗi lấy danh sách người dùng:', error);
      throw new Error('Không thể tải danh sách người dùng.');
    }

    const total = count || 0;
    const totalPages = Math.ceil(total / limitNum) || 1;

    const formattedUsers = (users || []).map((u) => ({
      id: u.id,
      email: u.email,
      full_name: u.full_name || 'Chưa cập nhật',
      role: u.role || 'user',
      status: u.status || 'active',
      created_at: u.created_at,
      enrolled_count: u.enrollments?.[0]?.count || 0,
    }));

    return {
      users: formattedUsers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
    };
  },

  /**
   * Cập nhật trạng thái hoạt động của tài khoản (active / inactive)
   */
  async updateUserStatus(targetUserId, status, currentAdminId) {
    if (!targetUserId) {
      throw new Error('Vui lòng cung cấp ID người dùng.');
    }

    if (!['active', 'inactive'].includes(status)) {
      throw new Error('Trạng thái không hợp lệ (phải là active hoặc inactive).');
    }

    // Không cho phép admin tự khóa tài khoản của chính mình
    if (targetUserId === currentAdminId && status === 'inactive') {
      throw new Error('Bạn không thể tự khóa tài khoản quản trị viên của chính mình.');
    }

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', targetUserId)
      .select('id, email, full_name, role, status')
      .single();

    if (error) {
      console.error('Lỗi cập nhật trạng thái người dùng:', error);
      throw new Error('Không thể cập nhật trạng thái: ' + error.message);
    }

    return data;
  },

  /**
   * Cập nhật vai trò người dùng (user / admin)
   */
  async updateUserRole(targetUserId, role, currentAdminId) {
    if (!targetUserId) {
      throw new Error('Vui lòng cung cấp ID người dùng.');
    }

    if (!['user', 'admin'].includes(role)) {
      throw new Error('Vai trò không hợp lệ (phải là user hoặc admin).');
    }

    // Không cho phép admin tự hạ quyền của chính mình
    if (targetUserId === currentAdminId && role !== 'admin') {
      throw new Error('Bạn không thể tự hạ quyền quản trị viên của chính mình.');
    }

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({ role, updated_at: new Date().toISOString() })
      .eq('id', targetUserId)
      .select('id, email, full_name, role, status')
      .single();

    if (error) {
      console.error('Lỗi cập nhật vai trò người dùng:', error);
      throw new Error('Không thể cập nhật quyền: ' + error.message);
    }

    return data;
  },

  /**
   * Lấy danh sách giao dịch & đơn hàng cho trang Quản lý Giao dịch của Admin
   */
  async getTransactions({ page = 1, limit = 10, search = '', status = 'all' }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 10);
    const offset = (pageNum - 1) * limitNum;

    let query = supabaseAdmin
      .from('orders')
      .select(
        'id, order_code, amount, currency, status, payment_method, created_at, course_title_snapshot, courses(id, title, price, thumbnail_url), profiles(id, full_name, email)',
        { count: 'exact' }
      );

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(`order_code.ilike.%${s}%,course_title_snapshot.ilike.%${s}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limitNum - 1);

    const { data: orders, count, error } = await query;
    if (error) {
      console.error('Lỗi lấy danh sách giao dịch:', error);
      throw new Error('Không thể tải danh sách giao dịch.');
    }

    const total = count || 0;
    const totalPages = Math.ceil(total / limitNum) || 1;

    const formatted = (orders || []).map((o) => ({
      id: o.id,
      order_code: o.order_code,
      amount: o.amount,
      currency: o.currency || 'VND',
      status: o.status,
      payment_method: o.payment_method || 'VietQR (SePay)',
      created_at: o.created_at,
      course_id: o.courses?.id || null,
      course_title: o.course_title_snapshot || o.courses?.title || 'Khóa học',
      course_thumbnail: o.courses?.thumbnail_url || '/images/img_06_1.png',
      user_id: o.profiles?.id || null,
      user_name: o.profiles?.full_name || 'Học viên',
      user_email: o.profiles?.email || '',
    }));

    return {
      transactions: formatted,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
    };
  },
};
