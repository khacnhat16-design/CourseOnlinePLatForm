import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';

export const orderService = {
  /**
   * Lấy cấu hình thông tin ngân hàng phục vụ thanh toán VietQR
   */
  getBankConfig() {
    return {
      bankCode: env.sepayBankCode || 'MB',
      accountNumber: env.sepayAccountNumber || '0829141169',
      accountName: env.sepayAccountName || 'NGUYEN KHAC NHAT',
    };
  },

  /**
   * Tạo hoặc tái sử dụng đơn hàng đang chờ thanh toán
   */
  async createOrder({ userId, courseId }) {
    if (!userId || !courseId) {
      throw new Error('Vui lòng cung cấp đầy đủ thông tin người dùng và khóa học.');
    }

    // 1. Kiểm tra khóa học tồn tại
    const { data: course, error: courseErr } = await supabaseAdmin
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .maybeSingle();

    if (courseErr || !course) {
      throw new Error('Khóa học không tồn tại hoặc đã ngừng cung cấp.');
    }

    // 2. Kiểm tra xem người dùng đã sở hữu khóa học này chưa
    const { data: existingEnrollment } = await supabaseAdmin
      .from('enrollments')
      .select('id')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .maybeSingle();

    if (existingEnrollment) {
      return {
        alreadyEnrolled: true,
        message: 'Bạn đã sở hữu khóa học này.',
        course,
      };
    }

    // 3. Kiểm tra xem có đơn hàng pending nào còn hiệu lực (< 15 phút) không
    const now = new Date();
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000).toISOString();

    const { data: recentOrder } = await supabaseAdmin
      .from('orders')
      .select('*, courses(*)')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .eq('status', 'pending')
      .gte('created_at', fifteenMinutesAgo)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentOrder) {
      return {
        alreadyEnrolled: false,
        order: recentOrder,
        course,
        bankConfig: this.getBankConfig(),
      };
    }

    // 4. Tạo mã đơn hàng độc nhất OC + timestamp + 4 ký tự ngẫu nhiên
    const randomCode =
      'OC' +
      Date.now().toString(36).toUpperCase() +
      Math.random().toString(36).substring(2, 6).toUpperCase();

    const expiredAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();

    const { data: newOrder, error: createErr } = await supabaseAdmin
      .from('orders')
      .insert({
        order_code: randomCode,
        user_id: userId,
        course_id: course.id,
        course_title_snapshot: course.title,
        amount: course.price,
        currency: 'VND',
        status: 'pending',
        payment_method: 'sepay',
        expired_at: expiredAt,
      })
      .select('*, courses(*)')
      .single();

    if (createErr || !newOrder) {
      console.error('Lỗi insert đơn hàng:', createErr);
      throw new Error('Không thể khởi tạo đơn hàng thanh toán.');
    }

    return {
      alreadyEnrolled: false,
      order: newOrder,
      course,
      bankConfig: this.getBankConfig(),
    };
  },

  /**
   * Lấy danh sách lịch sử đơn hàng của học viên hiện tại
   */
  async getMyOrders({ userId, page = 1, limit = 10, status = 'all' }) {
    if (!userId) {
      throw new Error('Vui lòng cung cấp ID người dùng.');
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.max(1, Number(limit) || 10);
    const offset = (currentPage - 1) * pageSize;

    // 1. Tự động kiểm tra và chuyển các đơn pending quá 15 phút thành cancelled
    const nowIso = new Date().toISOString();
    await supabaseAdmin
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('user_id', userId)
      .eq('status', 'pending')
      .lt('expired_at', nowIso);

    // 2. Query danh sách đơn hàng
    let query = supabaseAdmin
      .from('orders')
      .select('*, courses(title, slug, thumbnail_url)', { count: 'exact' })
      .eq('user_id', userId);

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data: orders, count, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      console.error('Lỗi lấy danh sách đơn hàng:', error);
      throw new Error('Không thể tải lịch sử đơn hàng.');
    }

    return {
      orders: orders || [],
      pagination: {
        total: count || 0,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil((count || 0) / pageSize) || 1,
      },
    };
  },

  /**
   * Xem chi tiết một đơn hàng theo mã đơn
   */
  async getOrderByCode({ orderCode, userId, userRole = 'user' }) {
    if (!orderCode) {
      throw new Error('Vui lòng cung cấp mã đơn hàng.');
    }

    const cleanCode = orderCode.trim().toUpperCase();

    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select('*, courses(*), profiles(full_name, email)')
      .eq('order_code', cleanCode)
      .maybeSingle();

    if (error || !order) {
      throw new Error('Không tìm thấy thông tin đơn hàng này.');
    }

    // Bảo mật: Chỉ chủ sở hữu đơn hàng hoặc Admin mới được xem
    if (userRole !== 'admin' && order.user_id !== userId) {
      throw new Error('Bạn không có quyền truy cập vào đơn hàng này.');
    }

    // Kiểm tra hết hạn ở backend: nếu quá hạn mà vẫn pending thì tự động hủy
    if (order.status === 'pending' && order.expired_at) {
      if (new Date() > new Date(order.expired_at)) {
        await supabaseAdmin
          .from('orders')
          .update({ status: 'cancelled' })
          .eq('id', order.id);

        order.status = 'cancelled';
      }
    }

    return {
      order,
      bankConfig: this.getBankConfig(),
    };
  },

  /**
   * Hủy một đơn hàng đang chờ thanh toán
   */
  async cancelOrder({ orderCode, userId, userRole = 'user' }) {
    if (!orderCode) {
      throw new Error('Vui lòng cung cấp mã đơn hàng cần hủy.');
    }

    const cleanCode = orderCode.trim().toUpperCase();

    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('order_code', cleanCode)
      .maybeSingle();

    if (error || !order) {
      throw new Error('Không tìm thấy đơn hàng cần hủy.');
    }

    if (userRole !== 'admin' && order.user_id !== userId) {
      throw new Error('Bạn không có quyền hủy đơn hàng của người khác.');
    }

    if (order.status !== 'pending') {
      throw new Error(`Đơn hàng đang ở trạng thái "${order.status}", không thể hủy.`);
    }

    const { data: cancelledOrder, error: updateErr } = await supabaseAdmin
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', order.id)
      .select('*')
      .single();

    if (updateErr) {
      throw new Error('Không thể cập nhật trạng thái hủy đơn hàng.');
    }

    return {
      success: true,
      message: `Đơn hàng ${cleanCode} đã được hủy thành công.`,
      order: cancelledOrder,
    };
  },
};
