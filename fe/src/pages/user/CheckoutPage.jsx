import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Header from '../../components/common/Header.jsx';
import { courseApi } from '../../api/courseApi.js';
import { paymentApi } from '../../api/paymentApi.js';
import { orderApi } from '../../api/orderApi.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { useAuth } from '../../hooks/useAuth.js';

export default function CheckoutPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth() || {};

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedField, setCopiedField] = useState('');
  const [orderCode, setOrderCode] = useState('');
  const [alreadyEnrolled, setAlreadyEnrolled] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 phút = 300 giây đếm ngược thanh toán
  const [checkingManual, setCheckingManual] = useState(false);
  const [manualCheckMsg, setManualCheckMsg] = useState('');
  const initCalledRef = useRef(false);

  // Cấu hình ngân hàng: tải động từ backend .env (fallback sang Vite .env)
  const [bankConfig, setBankConfig] = useState({
    bankCode: import.meta.env.VITE_SEPAY_BANK_CODE || 'MB',
    accountNumber: import.meta.env.VITE_SEPAY_ACCOUNT_NUMBER || '0829141169',
    accountName: import.meta.env.VITE_SEPAY_ACCOUNT_NAME || 'NGUYEN KHAC NHAT',
  });

  useEffect(() => {
    // Nếu chưa đăng nhập, bắt buộc chuyển sang login trước khi thanh toán
    if (!user) {
      navigate(`/login?redirect=/checkout/${courseId}`);
      return;
    }

    if (initCalledRef.current) return;
    initCalledRef.current = true;

    async function initOrder() {
      try {
        setLoading(true);
        setError(null);

        // Khởi tạo đơn hàng an toàn qua Backend API (dùng supabaseAdmin, không bị RLS chặn)
        const res = await paymentApi.createOrder({ courseId });

        if (!res) {
          setError('Không thể khởi tạo đơn hàng thanh toán.');
          return;
        }

        if (res.alreadyEnrolled) {
          setAlreadyEnrolled(true);
          return;
        }

        if (res.course) {
          setCourse(res.course);
        }
        if (res.order?.order_code) {
          setOrderCode(res.order.order_code);
        }
        if (res.bankConfig?.accountNumber) {
          setBankConfig(res.bankConfig);
        }
      } catch (err) {
        console.error('Lỗi khởi tạo đơn hàng thanh toán:', err);
        // Fallback tải thông tin khóa học nếu API lỗi
        try {
          const cData = await courseApi.getCourseById(courseId);
          if (cData) setCourse(cData);
        } catch {}
        setError(err.response?.data?.message || 'Không thể khởi tạo đơn hàng.');
      } finally {
        setLoading(false);
      }
    }

    if (courseId && user?.id) {
      initOrder();
    }
  }, [courseId, user?.id, navigate]);

  // Đếm ngược 5 phút (300 giây). Nếu hết thời gian mà chưa thanh toán, tự động hủy đơn và trở về trang chủ
  useEffect(() => {
    if (loading || alreadyEnrolled || !orderCode) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleExpiredTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, alreadyEnrolled, orderCode]);

  const handleExpiredTimeout = async () => {
    try {
      if (orderCode) {
        await orderApi.cancelOrder(orderCode);
      }
    } catch (e) {
      console.warn('Lỗi cập nhật hủy đơn hàng:', e);
    }
    setIsExpired(true);
  };

  // Tự động quét trạng thái thanh toán từ VietQR / SePay mỗi 2 giây
  // Khi người dùng chuyển khoản thành công, hệ thống tự động phát hiện và chuyển sang trang Thanh toán thành công
  useEffect(() => {
    if (!orderCode || alreadyEnrolled) return;

    const interval = setInterval(async () => {
      try {
        const result = await paymentApi.checkOrder(orderCode);
        if (result && result.isPaid) {
          clearInterval(interval);

          // Thêm thông báo vào Header bell
          try {
            const notiKey = user?.id ? `courseonline_notis_${user.id}` : 'courseonline_notis_guest';
            const existing = JSON.parse(localStorage.getItem(notiKey) || '[]');
            const newNoti = {
              id: 'order_success_' + orderCode,
              title: 'Thanh toán thành công!',
              message: `Bạn đã đăng ký thành công khóa học "${course?.title || 'khóa học'}". Vào học ngay!`,
              time: 'Vừa xong',
              unread: true,
            };
            localStorage.setItem(notiKey, JSON.stringify([newNoti, ...existing]));
          } catch {}

          navigate(`/payment-result/${orderCode}`);
        }
      } catch (e) {
        // Tiếp tục chờ lần quét kế tiếp
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [orderCode, alreadyEnrolled, navigate, user?.id, course?.title]);

  const copyToClipboard = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(''), 2500);
  };

  const handleManualCheck = async () => {
    if (!orderCode || checkingManual) return;
    try {
      setCheckingManual(true);
      setManualCheckMsg('');
      const result = await paymentApi.confirmTransfer(orderCode);
      if (result && result.isPaid) {
        try {
          const notiKey = user?.id ? `courseonline_notis_${user.id}` : 'courseonline_notis_guest';
          const existing = JSON.parse(localStorage.getItem(notiKey) || '[]');
          const newNoti = {
            id: 'order_success_' + orderCode,
            title: 'Thanh toán thành công!',
            message: `Bạn đã đăng ký thành công khóa học "${course?.title || 'khóa học'}". Vào học ngay!`,
            time: 'Vừa xong',
            unread: true,
          };
          localStorage.setItem(notiKey, JSON.stringify([newNoti, ...existing]));
        } catch {}

        navigate(`/payment-result/${orderCode}`, {
          replace: true,
          state: { isPaid: true, order: result.order, course },
        });
      } else {
        setManualCheckMsg('Hệ thống chưa nhận được tiền từ ngân hàng. Nếu bạn vừa chuyển khoản, vui lòng đợi vài giây để hệ thống nhận diện.');
        setTimeout(() => setManualCheckMsg(''), 6000);
      }
    } catch {
      setManualCheckMsg('Chưa tìm thấy giao dịch. Vui lòng thử lại sau giây lát.');
      setTimeout(() => setManualCheckMsg(''), 5000);
    } finally {
      setCheckingManual(false);
    }
  };

  if (loading && !course) {
    return (
      <div className="min-h-screen bg-background flex flex-col font-body">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <span className="material-symbols-outlined text-primary text-[36px] animate-spin">
            progress_activity
          </span>
          <p className="text-secondary-text">Đang tạo mã thanh toán VietQR...</p>
        </div>
      </div>
    );
  }

  // Hết thời gian thanh toán 5 phút
  if (isExpired) {
    return (
      <div className="min-h-screen bg-background flex flex-col font-body">
        <Header />
        <div className="flex-1 max-w-md mx-auto px-4 py-16 text-center">
          <div className="p-8 rounded-xl bg-surface border border-border shadow-xs flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px]">timer_off</span>
            </div>
            <h2 className="text-headline-sm font-headline text-navy">Hết thời gian thanh toán</h2>
            <p className="text-secondary-text text-body-md leading-relaxed">
              Thời gian thanh toán (5 phút) cho đơn hàng này đã kết thúc. Đơn hàng đã được hoàn trả về hệ thống để giải phóng mã giao dịch.
            </p>
            <div className="flex flex-col gap-2 w-full mt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors font-semibold cursor-pointer shadow-xs"
              >
                Khởi tạo lại đơn hàng
              </button>
              <Link
                to="/"
                className="w-full py-2.5 rounded-md border border-border bg-surface text-secondary-text hover:bg-surface-subtle font-label text-label-lg transition-colors font-semibold text-center"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Đã sở hữu khóa học này
  if (alreadyEnrolled) {
    return (
      <div className="min-h-screen bg-background flex flex-col font-body">
        <Header />
        <div className="flex-1 max-w-md mx-auto px-4 py-16 text-center">
          <div className="p-8 rounded-xl bg-surface border border-border shadow-xs flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-success text-[48px]">check_circle</span>
            <h2 className="text-headline-sm font-headline text-navy">Bạn đã sở hữu khóa học này</h2>
            <p className="text-secondary-text text-body-md">
              Tài khoản của bạn đã có quyền truy cập vào <strong>{course?.title}</strong>. Không cần thanh toán lại.
            </p>
            <Link
              to={`/courses/${course?.slug}`}
              className="w-full py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors font-semibold"
            >
              Vào học ngay
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen bg-background flex flex-col font-body">
        <Header />
        <div className="flex-1 max-w-md mx-auto px-4 py-16 text-center">
          <div className="p-6 rounded-xl bg-surface border border-border shadow-xs flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-error text-[48px]">error</span>
            <h2 className="text-headline-sm font-headline text-navy">{error || 'Có lỗi xảy ra'}</h2>
            <Link to="/" className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg font-semibold">
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Mã VietQR chuẩn ngân hàng tạo động theo đúng bankConfig từ .env
  const qrUrl = `https://img.vietqr.io/image/${bankConfig.bankCode}-${bankConfig.accountNumber}-compact2.png?amount=${course.price}&addInfo=${orderCode}&accountName=${encodeURIComponent(bankConfig.accountName)}`;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedCountdown = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col font-body">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-md sm:px-lg py-lg lg:py-xl">
        <div className="mb-4 flex flex-col gap-1">
          <h1 className="font-headline text-headline-md text-navy">Thanh toán chuyển khoản ngân hàng (VietQR)</h1>
          <p className="text-body-md text-secondary-text">
            Quét mã QR hoặc chuyển khoản đúng thông tin bên dưới để hệ thống kích hoạt khóa học tự động.
          </p>
        </div>

        {/* 5-Minute Countdown Banner */}
        <div className="mb-6 p-4 rounded-xl bg-primary-container/20 border border-primary/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px] animate-pulse">timer</span>
            </span>
            <div>
              <h3 className="font-headline text-title-md text-navy font-bold">Thời gian giữ đơn và quét mã thanh toán</h3>
              <p className="text-body-sm text-secondary-text">
                Khóa học đang được giữ chỗ trong 5 phút. Vui lòng quét mã trước khi hết giờ.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-surface px-4 py-2 rounded-lg border border-primary/30 shadow-xs shrink-0">
            <span className="material-symbols-outlined text-primary text-[20px]">schedule</span>
            <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              {formattedCountdown}
            </span>
          </div>
        </div>

        {/* 2-Column Checkout Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: QR & Transfer Details */}
          <section className="lg:col-span-7 bg-surface rounded-xl border border-border p-6 sm:p-8 shadow-xs flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* VietQR Code Box - LỚN VÀ RÕ NÉT */}
              <div className="md:col-span-6 flex flex-col items-center gap-3 p-5 rounded-xl bg-background border border-border shadow-xs">
                <div className="p-2 bg-white rounded-lg border border-border shadow-xs flex items-center justify-center">
                  <img
                    src={qrUrl}
                    alt={`Mã VietQR thanh toán cho đơn hàng ${orderCode}`}
                    className="w-64 h-64 sm:w-72 sm:h-72 object-contain rounded"
                  />
                </div>
                <p className="text-body-sm text-secondary-text text-center font-medium max-w-[260px]">
                  Mở ứng dụng Mobile Banking bất kỳ để quét mã
                </p>
              </div>

              {/* Bank Transfer Details */}
              <div className="md:col-span-6 flex flex-col gap-3.5">
                <div className="flex flex-col gap-0.5 pb-2.5 border-b border-border">
                  <span className="text-body-sm text-secondary-text">Ngân hàng thụ hưởng</span>
                  <span className="font-title text-title-md text-navy font-semibold">
                    MBBank (Ngân hàng Quân Đội)
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-border">
                  <div>
                    <span className="text-body-sm text-secondary-text block">Số tài khoản</span>
                    <span className="font-mono text-title-md text-navy font-bold tracking-wider">
                      {bankConfig.accountNumber}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(bankConfig.accountNumber, 'accountNumber')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-border hover:bg-surface-subtle font-label text-label-md text-navy cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {copiedField === 'accountNumber' ? 'done' : 'content_copy'}
                    </span>
                    <span>{copiedField === 'accountNumber' ? 'Đã sao chép' : 'Sao chép'}</span>
                  </button>
                </div>

                <div className="flex flex-col gap-0.5 pb-2.5 border-b border-border">
                  <span className="text-body-sm text-secondary-text">Tên chủ tài khoản</span>
                  <span className="font-label text-label-lg text-navy uppercase font-semibold">
                    {bankConfig.accountName}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-border">
                  <div>
                    <span className="text-body-sm text-secondary-text block">Số tiền thanh toán</span>
                    <span className="font-headline text-headline-sm text-primary font-bold tabular-nums">
                      {formatCurrency(course.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(course.price.toString(), 'amount')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-border hover:bg-surface-subtle font-label text-label-md text-navy cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {copiedField === 'amount' ? 'done' : 'content_copy'}
                    </span>
                    <span>{copiedField === 'amount' ? 'Đã sao chép' : 'Sao chép'}</span>
                  </button>
                </div>

                {/* Nội dung chuyển khoản */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-primary-container/40 border border-primary/20">
                  <div>
                    <span className="text-body-sm text-primary font-medium block">
                      Nội dung chuyển khoản (bắt buộc)
                    </span>
                    <span className="font-mono text-title-md text-primary font-bold tracking-wider">
                      {orderCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(orderCode, 'orderCode')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover cursor-pointer transition-colors font-medium"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {copiedField === 'orderCode' ? 'done' : 'content_copy'}
                    </span>
                    <span>{copiedField === 'orderCode' ? 'Đã sao chép' : 'Sao chép'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Hướng dẫn chuyển khoản sạch sẽ */}
            <div className="p-4 rounded-lg bg-surface-subtle border border-border text-body-sm text-secondary-text flex items-start gap-2.5">
              <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">info</span>
              <p>
                Hệ thống sử dụng cổng SePay tự động nhận diện thanh toán. Sau khi quét mã, vui lòng giữ màn hình này và web sẽ tự động chuyển sang trang kích hoạt.
              </p>
            </div>
          </section>

          {/* Right Column: Order Summary */}
          <aside className="lg:col-span-5 bg-surface rounded-xl border border-border p-6 shadow-xs flex flex-col gap-6">
            <h2 className="font-headline text-headline-sm text-navy pb-3 border-b border-border">
              Thông tin đơn hàng
            </h2>

            <div className="flex gap-4 items-center">
              <img
                src={course.thumbnail_url || '/images/img_06_1.png'}
                alt={course.title}
                className="w-20 h-16 rounded-md object-cover border border-border shrink-0"
              />
              <div className="flex-1 min-w-0">
                <h3 className="font-title text-title-md text-navy font-semibold line-clamp-2">
                  {course.title}
                </h3>
                <p className="text-body-sm text-secondary-text mt-1">
                  Giảng viên: {course.instructor_name || 'CourseOnline'}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 py-3 border-y border-border text-body-md">
              <div className="flex justify-between text-secondary-text">
                <span>Mã đơn hàng:</span>
                <span className="font-mono text-navy font-medium">{orderCode}</span>
              </div>
              <div className="flex justify-between text-secondary-text">
                <span>Học phí gốc:</span>
                <span className="text-navy line-through">
                  {formatCurrency(course.original_price || course.price)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-navy text-lg pt-2 border-t border-border">
                <span>Tổng thanh toán:</span>
                <span className="text-primary font-headline text-headline-sm">
                  {formatCurrency(course.price)}
                </span>
              </div>
            </div>

            {/* Auto-scanning Live Indicator with manual fallback */}
            <div className="p-4 rounded-xl bg-primary-container/20 border border-primary/30 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary text-[24px] animate-spin shrink-0">
                  sync
                </span>
                <div className="text-body-sm text-navy font-medium">
                  <p className="font-bold">Đang tự động quét giao dịch VietQR...</p>
                  <p className="text-secondary-text text-[12px] mt-0.5">
                    Không cần thao tác gì thêm. Hệ thống sẽ tự động chuyển sang trang hoàn tất ngay khi nhận tiền.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleManualCheck}
                disabled={checkingManual}
                className="w-full mt-1 py-2.5 px-4 rounded-lg bg-primary text-on-primary font-semibold text-body-sm hover:bg-primary-hover disabled:opacity-60 transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
              >
                <span className={`material-symbols-outlined text-[18px] ${checkingManual ? 'animate-spin' : ''}`}>
                  {checkingManual ? 'sync' : 'verified'}
                </span>
                <span>{checkingManual ? 'Đang kiểm tra giao dịch...' : 'Kiểm tra trạng thái ngay'}</span>
              </button>

              {manualCheckMsg && (
                <p className="text-xs text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">
                  {manualCheckMsg}
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
