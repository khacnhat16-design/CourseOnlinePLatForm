import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import Header from '../../components/common/Header.jsx';
import { paymentApi } from '../../api/paymentApi.js';
import { orderApi } from '../../api/orderApi.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { formatDate } from '../../utils/formatDate.js';

export default function PaymentResultPage() {
  const { orderCode } = useParams();
  const [order, setOrder] = useState(null);
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    async function checkOrder() {
      try {
        setLoading(true);
        if (orderCode) {
          const res = await paymentApi.checkOrder(orderCode);
          if (res?.order) {
            setOrder(res.order);
            setCourse(res.order.courses);
          } else {
            const orderData = await orderApi.getOrderByCode(orderCode);
            setOrder(orderData);
            setCourse(orderData?.courses);
          }
        }
      } catch (err) {
        console.error('Lỗi kiểm tra đơn hàng:', err);
      } finally {
        setLoading(false);
      }
    }
    checkOrder();
  }, [orderCode]);

  // Polling mỗi 3 giây nếu đơn hàng vẫn đang pending
  useEffect(() => {
    if (!orderCode || order?.status === 'paid') return;

    const interval = setInterval(async () => {
      try {
        const res = await paymentApi.checkOrder(orderCode);
        if (res?.order && res.order.status === 'paid') {
          setOrder(res.order);
          setCourse(res.order.courses);
          clearInterval(interval);
        }
      } catch (e) {
        console.error('Polling trạng thái đơn hàng lỗi:', e);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [orderCode, order?.status]);

  const handleManualCheck = async () => {
    try {
      setChecking(true);
      const res = await paymentApi.confirmTransfer(orderCode);
      if (res?.order) {
        setOrder(res.order);
        setCourse(res.order.courses);
      }
    } catch (err) {
      console.error('Lỗi đối soát đơn hàng:', err);
    } finally {
      setChecking(false);
    }
  };

  const isPaid = order?.status === 'paid';

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col font-body">
      <Header />

      <main className="flex-1 max-w-3xl w-full mx-auto px-md sm:px-lg py-xl flex flex-col gap-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <span className="material-symbols-outlined text-primary text-[36px] animate-spin">
              progress_activity
            </span>
            <p className="text-secondary-text">Đang kiểm tra kết quả giao dịch...</p>
          </div>
        ) : isPaid ? (
          /* Trạng thái 1: Thanh toán thành công */
          <>
            <div className="bg-surface rounded-xl border border-border p-lg sm:p-xl shadow-xs flex flex-col items-center text-center gap-4">
              <span className="w-16 h-16 rounded-full bg-success-container text-success flex items-center justify-center">
                <span className="material-symbols-outlined text-[40px]">check_circle</span>
              </span>
              <div className="flex flex-col gap-1.5">
                <h1 className="font-headline text-headline-lg text-navy">Thanh toán thành công!</h1>
                <p className="text-body-md text-secondary-text max-w-md">
                  Giao dịch chuyển khoản của bạn đã được xác nhận. Quyền sở hữu khóa học đã được kích hoạt thành công vào tài khoản.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 w-full sm:w-auto">
                <Link
                  to={course?.slug ? `/courses/${course.slug}` : '/account'}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors shadow-xs font-semibold"
                >
                  <span className="material-symbols-outlined text-[20px]">play_arrow</span>
                  <span>Vào học khóa học ngay</span>
                </Link>
                <Link
                  to="/account"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md border border-border bg-surface text-navy font-label text-label-lg hover:bg-surface-subtle transition-colors"
                >
                  <span>Xem lịch sử đơn hàng</span>
                </Link>
              </div>
            </div>

            {/* Hóa đơn điện tử */}
            <article className="bg-surface rounded-xl border border-border p-6 sm:p-8 shadow-xs flex flex-col gap-5">
              <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                <div>
                  <h2 className="font-headline text-headline-sm text-navy">Hóa đơn thanh toán khóa học</h2>
                  <p className="text-body-sm text-secondary-text">Biên nhận chuyển khoản VietQR tự động</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md font-semibold">
                  <span className="material-symbols-outlined text-[15px]">verified</span>
                  <span>Đã thanh toán</span>
                </span>
              </header>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-md">
                <div>
                  <dt className="text-secondary-text text-body-sm">Mã đơn hàng</dt>
                  <dd className="font-mono text-navy font-bold">{orderCode}</dd>
                </div>
                <div>
                  <dt className="text-secondary-text text-body-sm">Thời gian thanh toán</dt>
                  <dd className="text-navy">{order?.paid_at ? formatDate(order.paid_at) : formatDate(new Date())}</dd>
                </div>
                <div>
                  <dt className="text-secondary-text text-body-sm">Khóa học</dt>
                  <dd className="font-medium text-navy">{order?.course_title_snapshot || course?.title}</dd>
                </div>
                <div>
                  <dt className="text-secondary-text text-body-sm">Phương thức thanh toán</dt>
                  <dd className="text-navy font-medium">Chuyển khoản VietQR (MBBank)</dd>
                </div>
                <div className="sm:col-span-2 pt-3 border-t border-border flex items-center justify-between">
                  <dt className="font-label text-label-lg text-navy">Số tiền đã thanh toán</dt>
                  <dd className="font-headline text-headline-sm text-primary font-bold">
                    {order?.amount ? formatCurrency(order.amount) : '0 ₫'}
                  </dd>
                </div>
              </dl>
            </article>
          </>
        ) : (
          /* Trạng thái 2: Đang chờ xử lý chuyển khoản */
          <div className="bg-surface rounded-xl border border-border p-lg sm:p-xl shadow-xs flex flex-col items-center text-center gap-5">
            <span className="w-16 h-16 rounded-full bg-primary-container text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px] animate-spin">sync</span>
            </span>
            <div className="flex flex-col gap-2 max-w-md">
              <h1 className="font-headline text-headline-md text-navy">Đang xác nhận giao dịch chuyển khoản...</h1>
              <p className="text-body-md text-secondary-text">
                Hệ thống đang tự động kiểm tra biến động số dư cho mã đơn hàng <strong className="text-navy">{orderCode}</strong>.
                Quá trình này thường diễn ra từ 5 - 30 giây.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 w-full sm:w-auto">
              <button
                type="button"
                disabled={checking}
                onClick={handleManualCheck}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors shadow-xs font-semibold cursor-pointer"
              >
                {checking && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
                <span>{checking ? 'Đang kiểm tra...' : 'Kiểm tra trạng thái ngay'}</span>
              </button>
              <Link
                to={`/checkout/${course?.id || order?.course_id}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md border border-border bg-surface text-navy font-label text-label-lg hover:bg-surface-subtle transition-colors"
              >
                <span>Xem lại mã QR</span>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
