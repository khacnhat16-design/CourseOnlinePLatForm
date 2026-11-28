/**
 * Middleware phân quyền người dùng (Authorization)
 * Bắt buộc chạy sau middleware authenticate
 * @param  {...string} allowedRoles Các quyền được phép (ví dụ: 'admin')
 */
export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.profile || !req.userId) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập để thực hiện chức năng này.',
    });
  }

  if (req.profile.status !== 'active') {
    return res.status(403).json({
      success: false,
      message: 'Tài khoản của bạn đã bị khóa. Không thể thực hiện thao tác.',
    });
  }

  if (!allowedRoles.includes(req.profile.role)) {
    return res.status(403).json({
      success: false,
      message: 'Bạn không có quyền thực hiện thao tác quản trị này.',
    });
  }

  next();
};
