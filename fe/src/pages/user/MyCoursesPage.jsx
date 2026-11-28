import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/common/Header.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { enrollmentApi } from '../../api/enrollmentApi.js';
import Pagination from '../../components/common/Pagination.jsx';

export default function MyCoursesPage() {
  const { user } = useAuth() || {};
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    async function loadEnrolledCourses() {
      if (!user?.id) return;
      try {
        setLoading(true);
        const data = await enrollmentApi.getMyCourses();
        setEnrollments(data || []);
      } catch (err) {
        console.error('Lỗi tải danh sách khóa học của tôi:', err);
      } finally {
        setLoading(false);
      }
    }

    loadEnrolledCourses();
  }, [user?.id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const safeEnrollments = Array.isArray(enrollments) ? enrollments : [];
  const filteredEnrollments = safeEnrollments.filter((e) => {
    const c = e.course || e.courses;
    if (!c) return false;
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      c.title.toLowerCase().includes(term) ||
      (c.instructor && c.instructor.toLowerCase().includes(term)) ||
      (c.instructor_name && c.instructor_name.toLowerCase().includes(term))
    );
  });

  const totalPages = Math.ceil(filteredEnrollments.length / itemsPerPage) || 1;
  const paginatedEnrollments = filteredEnrollments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col font-body">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-md sm:px-lg lg:px-xl py-lg lg:py-xl flex flex-col gap-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body-sm text-secondary-text">
          <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          <span className="text-navy font-semibold">Khóa học của tôi</span>
        </nav>

        {/* Page Title & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <h1 className="font-headline text-headline-lg text-navy">Khóa học của tôi</h1>
            <p className="text-body-lg text-secondary-text mt-1">
              Các khóa học bạn đã đăng ký. Tiếp tục học tập và làm chủ kiến thức thực chiến.
            </p>
          </div>

          {enrollments.length > 0 && (
            <div className="relative w-full sm:w-72">
              <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm khóa học của bạn..."
                className="w-full rounded-md border border-border bg-surface pl-9 pr-3 py-2 text-body-md focus:border-primary focus:outline-none transition-colors"
              />
            </div>
          )}
        </div>

        {/* Content Section */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <span className="material-symbols-outlined text-primary text-[36px] animate-spin">
              progress_activity
            </span>
            <p className="text-secondary-text text-body-md">Đang tải danh sách khóa học của bạn...</p>
          </div>
        ) : enrollments.length === 0 ? (
          /* Empty State */
          <div className="p-12 text-center bg-surface rounded-xl border border-border flex flex-col items-center gap-4 max-w-xl mx-auto shadow-xs">
            <div className="w-16 h-16 rounded-full bg-primary-container text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px]">school</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="font-headline text-headline-sm text-navy">Bạn chưa đăng ký khóa học nào</h2>
              <p className="text-secondary-text text-body-md leading-relaxed">
                Khám phá ngay các khóa học Lập trình, Thiết kế UI/UX, Marketing và Dữ liệu chất lượng cao với hình thức thanh toán tự động qua VietQR.
              </p>
            </div>
            <Link
              to="/#featured-courses"
              className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors font-semibold shadow-xs"
            >
              <span>Khám phá khóa học ngay</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
        ) : filteredEnrollments.length === 0 ? (
          <div className="p-8 text-center bg-surface rounded-xl border border-border flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-secondary-text text-[36px]">search_off</span>
            <p className="text-secondary-text text-body-md">Không tìm thấy khóa học nào khớp với từ khóa &quot;{searchTerm}&quot;.</p>
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="text-primary hover:underline text-body-sm font-medium mt-1 cursor-pointer"
            >
              Xóa tìm kiếm
            </button>
          </div>
        ) : (
          /* Course Cards Grid */
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {paginatedEnrollments.map((item) => {
                const c = item.course || item.courses;
                if (!c) return null;
                const lessonCount = c.totalLessons || (c.lessons && c.lessons[0] && c.lessons[0].count) || 1;
                const progress = c.progressPercent || 0;

                return (
                  <article
                    key={item.enrollmentId || item.id}
                    className="bg-surface rounded-xl border border-border overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col h-full group"
                  >
                    <div className="relative overflow-hidden aspect-video bg-surface-subtle">
                      <img
                        src={c.thumbnail_url || '/images/img_06_1.png'}
                        alt={c.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-success text-on-primary text-xs font-semibold flex items-center gap-1 shadow-sm">
                        <span className="material-symbols-outlined text-[14px]">verified</span>
                        <span>Đã sở hữu</span>
                      </span>
                    </div>

                    <div className="p-5 flex flex-col flex-1 gap-3">
                      <header className="flex flex-col gap-1">
                        <h3 className="font-title text-title-md text-navy font-semibold line-clamp-2">
                          {c.title}
                        </h3>
                        <p className="text-body-sm text-secondary-text flex items-center gap-1.5 mt-0.5">
                          <span className="material-symbols-outlined text-[16px]">person</span>
                          <span>Giảng viên: {c.instructor || c.instructor_name || 'CourseOnline'}</span>
                          <span>•</span>
                          <span>{lessonCount} bài học</span>
                        </p>
                      </header>

                      {/* Tiến độ học */}
                      <div className="flex flex-col gap-1.5 mt-1">
                        <div className="flex items-center justify-between text-xs text-secondary-text font-medium">
                          <span>Tiến độ học tập</span>
                          <span className="text-navy font-semibold">{progress}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-2 mt-auto border-t border-border flex items-center justify-between gap-3">
                        <Link
                          to={`/courses/${c.slug}`}
                          className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors font-semibold flex items-center justify-center gap-2 shadow-xs"
                        >
                          <span className="material-symbols-outlined text-[18px]">play_circle</span>
                          <span>Vào học tiếp</span>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={filteredEnrollments.length}
              itemsPerPage={itemsPerPage}
              itemName="khóa học"
            />
          </div>
        )}
      </main>
    </div>
  );
}
