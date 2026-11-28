import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { sendOrderSuccessEmail } from '../utils/emailHelper.js';

export const paymentService = {
  /**
   * Gửi email xác nhận thanh toán khóa học
   */
  async sendPaymentNotification(order, cleanCode) {
    try {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('email, full_name')
        .eq('id', order.user_id)
        .maybeSingle();

      if (profile?.email) {
        await sendOrderSuccessEmail({
          to: profile.email,
          fullName: profile.full_name || 'Học viên',
          courseTitle: order.course_title_snapshot || order.courses?.title || 'Khóa học trực tuyến',
          orderCode: cleanCode,
          amount: order.amount,
        });
      }
    } catch (err) {
      console.warn('Lỗi gửi email xác nhận đơn hàng:', err.message);
    }
  },
  /**
   * Lấy cấu hình ngân hàng SePay hiện tại từ môi trường backend
   */
  getPaymentConfig() {
    return {
      bankCode: env.sepayBankCode || 'MB',
      accountNumber: env.sepayAccountNumber || '0829141169',
      accountName: env.sepayAccountName || 'NGUYEN KHAC NHAT',
    };
  },

  /**
   * Tạo đơn hàng mới trong database một cách an toàn qua supabaseAdmin
   */
  async createOrder({ userId, courseId }) {
    if (!userId || !courseId) {
      throw new Error('Vui lòng cung cấp đầy đủ thông tin người dùng và khóa học.');
    }

    // 1. Kiểm tra khóa học
    const { data: course, error: courseErr } = await supabaseAdmin
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .maybeSingle();

    if (courseErr || !course) {
      throw new Error('Khóa học không tồn tại hoặc đã ngừng phát hành.');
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

    // 3. Kiểm tra xem có đơn hàng pending nào còn hiệu lực (< 15 phút) cho khóa học này không
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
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

    let order = recentOrder;

    if (!order) {
      // Tạo mã đơn hàng độc nhất OC + timestamp + 4 ký tự ngẫu nhiên
      const randomCode =
        'OC' +
        Date.now().toString(36).toUpperCase() +
        Math.random().toString(36).substring(2, 6).toUpperCase();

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
        })
        .select('*, courses(*)')
        .single();

      if (createErr || !newOrder) {
        console.error('Lỗi tạo đơn hàng trong DB:', createErr);
        throw new Error('Không thể khởi tạo đơn hàng thanh toán.');
      }
      order = newOrder;
    }

    return {
      alreadyEnrolled: false,
      order,
      course,
      bankConfig: this.getPaymentConfig(),
    };
  },

  /**
   * Tự động quét trạng thái thanh toán từ DB hoặc từ SePay API trực tiếp
   */
  async checkOrderStatus(orderCode, userId = null) {
    if (!orderCode) {
      return { status: 'not_found', isPaid: false };
    }

    const cleanCode = orderCode.trim().toUpperCase();

    // 1. Kiểm tra đơn hàng trong DB
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select('*, courses(*)')
      .eq('order_code', cleanCode)
      .maybeSingle();

    if (error || !order) {
      return { status: 'not_found', isPaid: false, orderCode: cleanCode };
    }
    if (userId && order.user_id !== userId) {
      throw new Error('Bạn không có quyền xem đơn hàng này.');
    }

    // Nếu đã paid rồi thì trả về ngay
    if (order.status === 'paid') {
      return {
        status: 'paid',
        isPaid: true,
        order,
      };
    }

    // 2. Nếu vẫn đang pending và có cấu hình SEPAY_API_KEY, chủ động gọi SePay API quét giao dịch
    if (env.sepayApiKey) {
      const endpoints = [
        'https://userapi.sepay.vn/v2/transactions',
        'https://my.sepay.vn/userapi/transactions/list',
      ];

      for (const url of endpoints) {
        try {
          const sepayRes = await fetch(url, {
            headers: {
              'Authorization': `Bearer ${env.sepayApiKey}`,
              'Content-Type': 'application/json',
            },
          });

          if (sepayRes.ok) {
            const sepayData = await sepayRes.json();
            const txList = sepayData?.transactions || sepayData?.messages || [];

            // Tìm giao dịch ngân hàng có nội dung chứa cleanCode và số tiền >= order.amount
            const matchedTx = txList.find((tx) => {
              const content = (tx.transaction_content || tx.content || tx.description || '').toUpperCase();
              const amountIn = Number(tx.amount_in || tx.transferAmount || tx.amount || 0);
              return content.includes(cleanCode) && amountIn >= Number(order.amount);
            });

            if (matchedTx) {
              const now = new Date().toISOString();
              const sepayTxId = (matchedTx.id || `SEPAY_${Date.now()}`).toString();

              // Cập nhật trạng thái đơn hàng thành paid
              const { data: updatedOrder } = await supabaseAdmin
                .from('orders')
                .update({
                  status: 'paid',
                  paid_at: now,
                })
                .eq('id', order.id)
                .select('*, courses(*)')
                .single();

              // Cấp quyền sở hữu khóa học (Enrollment)
              await supabaseAdmin.from('enrollments').upsert(
                {
                  user_id: order.user_id,
                  course_id: order.course_id,
                  order_id: order.id,
                  enrolled_at: now,
                },
                { onConflict: 'user_id,course_id' }
              );

              // Lưu giao dịch
              await supabaseAdmin.from('transactions').upsert(
                {
                  sepay_transaction_id: sepayTxId,
                  order_id: order.id,
                  order_code: cleanCode,
                  gateway: 'sepay',
                  transfer_type: 'in',
                  amount: order.amount,
                  reference_code: matchedTx.reference_number || cleanCode,
                  transfer_content: matchedTx.transaction_content || cleanCode,
                  transaction_date: matchedTx.transaction_date || now,
                  status: 'processed',
                  raw_payload: matchedTx,
                },
                { onConflict: 'sepay_transaction_id' }
              );

              // Gửi email xác nhận thanh toán thành công
              this.sendPaymentNotification(order, cleanCode).catch(() => {});

              return {
                status: 'paid',
                isPaid: true,
                order: updatedOrder || order,
              };
            }
          }
        } catch (apiErr) {
          console.warn('Lỗi quét SePay API:', apiErr.message);
        }
      }
    }

    return {
      status: order.status,
      isPaid: order.status === 'paid',
      order,
    };
  },

  /**
   * Xử lý webhook từ SePay khi có biến động số dư chuyển khoản
   */
  async processSepayWebhook(payload) {
    if (!payload || typeof payload !== 'object') {
      return { success: true, message: 'SePay Webhook ping received.' };
    }

    const sepayTxId = (
      payload.id ??
      payload.transaction_id ??
      payload.transactionId ??
      payload.referenceCode ??
      `TEST_${Date.now()}`
    ).toString();

    // 1. Kiểm tra Idempotency - nếu giao dịch này đã được xử lý rồi thì bỏ qua
    const { data: existingTx } = await supabaseAdmin
      .from('transactions')
      .select('id, status')
      .eq('sepay_transaction_id', sepayTxId)
      .maybeSingle();

    if (existingTx) {
      return { success: true, message: 'Giao dịch đã được xử lý trước đó.' };
    }

    const transferContent = payload.content || payload.description || '';
    const transferAmount = Number(payload.transferAmount || payload.amountIn || payload.amount || 0);

    // 2. Trích xuất mã đơn hàng từ nội dung chuyển khoản (Regex OC[A-Z0-9]+)
    const match = transferContent.match(/OC[A-Z0-9]+/i);
    const orderCode = match ? match[0].toUpperCase() : null;

    if (!orderCode) {
      await supabaseAdmin.from('transactions').insert({
        sepay_transaction_id: sepayTxId,
        order_id: null,
        order_code: null,
        gateway: 'sepay',
        transfer_type: 'in',
        amount: transferAmount,
        reference_code: payload.referenceCode || null,
        transfer_content: transferContent,
        transaction_date: payload.transactionDate || new Date().toISOString(),
        status: 'ignored',
        raw_payload: payload,
      });

      return { success: true, message: 'Nội dung chuyển khoản không chứa mã đơn hàng hợp lệ.' };
    }

    // 3. Tìm đơn hàng tương ứng trong DB
    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('*, courses(*)')
      .eq('order_code', orderCode)
      .maybeSingle();

    if (orderErr || !order) {
      await supabaseAdmin.from('transactions').insert({
        sepay_transaction_id: sepayTxId,
        order_id: null,
        order_code: orderCode,
        gateway: 'sepay',
        transfer_type: 'in',
        amount: transferAmount,
        reference_code: payload.referenceCode || null,
        transfer_content: transferContent,
        transaction_date: payload.transactionDate || new Date().toISOString(),
        status: 'mismatch',
        raw_payload: payload,
      });

      return { success: true, message: 'Không tìm thấy đơn hàng tương ứng trong hệ thống.' };
    }

    // Kiểm tra số tiền chuyển khoản
    const expectedAmount = Number(order.amount);
    if (transferAmount < expectedAmount) {
      await supabaseAdmin.from('transactions').insert({
        sepay_transaction_id: sepayTxId,
        order_id: order.id,
        order_code: orderCode,
        gateway: 'sepay',
        transfer_type: 'in',
        amount: transferAmount,
        reference_code: payload.referenceCode || null,
        transfer_content: transferContent,
        transaction_date: payload.transactionDate || new Date().toISOString(),
        status: 'mismatch',
        raw_payload: payload,
      });

      return { success: true, message: 'Số tiền chuyển khoản không đủ theo giá trị đơn hàng.' };
    }

    // 4. Kích hoạt đơn hàng -> Đổi status thành 'paid'
    const now = new Date().toISOString();
    await supabaseAdmin
      .from('orders')
      .update({
        status: 'paid',
        paid_at: now,
      })
      .eq('id', order.id);

    // 5. Lưu bản ghi giao dịch thành công
    await supabaseAdmin.from('transactions').insert({
      sepay_transaction_id: sepayTxId,
      order_id: order.id,
      order_code: orderCode,
      gateway: 'sepay',
      transfer_type: 'in',
      amount: transferAmount,
      reference_code: payload.referenceCode || null,
      transfer_content: transferContent,
      transaction_date: payload.transactionDate || now,
      status: 'processed',
      raw_payload: payload,
    });

    // 6. Cấp quyền sở hữu khóa học (Enrollment) cho học viên
    await supabaseAdmin.from('enrollments').upsert(
      {
        user_id: order.user_id,
        course_id: order.course_id,
        order_id: order.id,
        enrolled_at: now,
      },
      { onConflict: 'user_id,course_id' }
    );

    // Gửi email xác nhận thanh toán thành công
    this.sendPaymentNotification(order, orderCode).catch(() => {});

    return {
      success: true,
      message: `Đơn hàng ${orderCode} đã được thanh toán và kích hoạt thành công.`,
      orderId: order.id,
      userId: order.user_id,
    };
  },

  /**
   * Xác nhận thanh toán từ phía giao diện học viên
   */
  async confirmTransfer({ orderCode, userId }) {
    if (!orderCode) {
      throw new Error('Vui lòng cung cấp mã đơn hàng.');
    }

    const cleanCode = orderCode.trim().toUpperCase();
    const checkResult = await this.checkOrderStatus(cleanCode, userId);
    if (checkResult.isPaid) {
      return checkResult;
    }

    return checkResult;
  },
};
