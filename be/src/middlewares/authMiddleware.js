import { supabaseAdmin } from '../config/supabase.js';

/**
 * Middleware bắt buộc xác thực:
 * 1. Kiểm tra Bearer Token hợp lệ từ Supabase
 * 2. Kiểm tra tài khoản tồn tại trong bảng profiles
 * 3. Bắt buộc kiểm tra status === 'active' (chặn user bị khóa)
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Vui lòng đăng nhập để thực hiện thao tác.',
      });
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({
        success: false,
        message: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.',
      });
    }

    // Truy vấn thông tin profile và trạng thái hoạt động
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, avatar_url, role, status')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileErr || !profile) {
      return res.status(401).json({
        success: false,
        message: 'Không tìm thấy hồ sơ người dùng trong hệ thống.',
      });
    }

    if (profile.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.',
      });
    }

    req.user = data.user;
    req.userId = data.user.id;
    req.profile = profile;
    req.userRole = profile.role;

    next();
  } catch (error) {
    console.error('Lỗi xác thực authenticate middleware:', error);
    next(error);
  }
};

/**
 * Middleware xác thực tùy chọn (Không bắt buộc login):
 * Nếu có token thì giải mã và gắn thông tin user, không có token thì bỏ qua tiếp tục
 */
export const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return next();
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (!error && data?.user) {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('id, email, full_name, avatar_url, role, status')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile && profile.status === 'active') {
        req.user = data.user;
        req.userId = data.user.id;
        req.profile = profile;
        req.userRole = profile.role;
      }
    }

    next();
  } catch (error) {
    // Không làm gián đoạn request công khai nếu token lỗi
    next();
  }
};
