import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../../components/common/Header.jsx';
import { courseApi } from '../../api/courseApi.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

const CATEGORIES = [
  { id: 'all', name: 'Tất cả', icon: 'apps' },
  { id: 'dev', name: 'Lập trình', icon: 'code', keywords: ['react', 'node', 'lập trình', 'javascript', 'postgresql'] },
  { id: 'design', name: 'Thiết kế', icon: 'palette', keywords: ['figma', 'ui/ux', 'thiết kế', 'design'] },
  { id: 'marketing', name: 'Marketing', icon: 'trending_up', keywords: ['marketing', 'growth'] },
  { id: 'data', name: 'Dữ liệu', icon: 'database', keywords: ['python', 'pandas', 'dữ liệu', 'data', 'sql'] },
  { id: 'language', name: 'Ngoại ngữ', icon: 'translate', keywords: ['tiếng anh', 'english', 'giao tiếp'] },
];

export default function HomePage() {
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const queryParam = searchParams.get('q') || '';
  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('cat') || 'all');
  const [currentPage, setCurrentPage] = useState(1);
  const coursesPerPage = 6;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    setSearchQuery(queryParam);
  }, [queryParam]);

  useEffect(() => {
    const cat = searchParams.get('cat');
    if (cat) {
      setSelectedCategory(cat);
    }
  }, [searchParams]);

  useEffect(() => {
    async function fetchCourses() {
      try {
        setLoading(true);
        const data = await courseApi.getAllCourses();
        setCourses(data || []);
      } catch (err) {
        console.error('Lỗi tải khóa học:', err);
        setError('Không thể tải danh sách khóa học. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    }
    fetchCourses();
  }, []);

  const handleSelectCategory = (catId) => {
    setSelectedCategory(catId);
    const element = document.getElementById('featured-courses');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const safeCourses = Array.isArray(courses) ? courses : [];
  const filteredCourses = safeCourses.filter((course) => {
    const matchesSearch =
      !searchQuery.trim() ||
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (course.instructor_name && course.instructor_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (course.short_description && course.short_description.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (selectedCategory === 'all') return true;

    const catObj = CATEGORIES.find((c) => c.id === selectedCategory);
    if (!catObj || !catObj.keywords) return true;

    const textToMatch = `${course.title} ${course.slug} ${course.short_description || ''}`.toLowerCase();
    return catObj.keywords.some((kw) => textToMatch.includes(kw));
  });

  const totalPages = Math.ceil(filteredCourses.length / coursesPerPage) || 1;
  const paginatedCourses = filteredCourses.slice(
    (currentPage - 1) * coursesPerPage,
    currentPage * coursesPerPage
  );

  const handlePageChange = (page) => {
    setCurrentPage(page);
    const element = document.getElementById('featured-courses');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col font-body">
      {/* Shared User Navigation Bar */}
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-surface border-b border-border">
          <div className="max-w-7xl mx-auto px-md sm:px-lg lg:px-xl py-xl lg:py-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col gap-5">
              <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md font-semibold">
                <span className="material-symbols-outlined text-[16px]">verified</span>
                <span>Nền tảng học trực tuyến chuẩn thực chiến</span>
              </span>
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-navy text-balance">
                Khai phá tiềm năng – Làm chủ tương lai
              </h1>
              <p className="text-body-lg text-secondary-text text-pretty max-w-xl">
                Học cùng chuyên gia qua các khóa học Lập trình, Thiết kế UI/UX, Marketing và Dữ liệu. Thanh toán tự động qua VietQR và sở hữu khóa học trọn đời.
              </p>

              {/* Hero Search & CTA */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <div className="relative flex-1 flex items-center">
                  <span className="material-symbols-outlined text-[20px] text-secondary-text absolute left-3.5 pointer-events-none">
                    search
                  </span>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Bạn muốn học kỹ năng gì hôm nay?"
                    className="w-full rounded-md border border-border bg-background pl-11 pr-4 py-3 text-body-md text-on-surface placeholder:text-secondary-text focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                  />
                </div>
                <a
                  href="#featured-courses"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors shrink-0 shadow-xs font-semibold"
                >
                  <span>Khám phá khóa học</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-border shadow-sm bg-gradient-to-br from-primary-container/20 to-surface-subtle p-6 flex items-center justify-center">
                <img
                  src="/images/img_01_1.png"
                  alt="Minh họa học tập trực tuyến cùng chuyên gia CourseOnline"
                  className="w-full max-h-80 sm:max-h-96 object-contain drop-shadow-md"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section id="categories" className="max-w-7xl mx-auto px-md sm:px-lg lg:px-xl py-xl border-b border-border">
          <div className="flex flex-col gap-1 mb-8">
            <h2 className="font-headline text-headline-md text-navy">Danh mục khóa học</h2>
            <p className="text-body-md text-secondary-text">
              Chọn lĩnh vực bạn muốn phát triển kỹ năng và sự nghiệp
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`p-4 rounded-xl border text-center flex flex-col items-center gap-2.5 transition-all cursor-pointer group ${
                    isSelected
                      ? 'border-primary bg-primary-container/30 shadow-xs'
                      : 'border-border bg-surface hover:border-primary/50 hover:bg-surface-subtle'
                  }`}
                >
                  <span
                    className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-subtle text-navy group-hover:bg-primary-container/40 group-hover:text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[24px]">{cat.icon}</span>
                  </span>
                  <span className={`font-label text-label-md font-semibold ${isSelected ? 'text-primary' : 'text-navy'}`}>
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Featured Courses Section */}
        <section id="featured-courses" className="max-w-7xl mx-auto px-md sm:px-lg lg:px-xl py-xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-headline text-headline-md text-navy">Khóa học nổi bật</h2>
              <p className="text-body-md text-secondary-text mt-1">
                Các khóa học lập trình và thiết kế được học viên đánh giá cao nhất
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-label-md font-label shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-primary text-on-primary font-semibold'
                      : 'bg-surface border border-border text-secondary-text hover:text-navy hover:bg-surface-subtle'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <span className="material-symbols-outlined text-primary text-[36px] animate-spin">
                progress_activity
              </span>
              <p className="text-secondary-text text-body-md">Đang tải danh sách khóa học...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-md bg-error-container text-on-error-container border border-error/20">
              {error}
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="text-center py-12 bg-surface rounded-xl border border-border flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-secondary-text text-[40px]">search_off</span>
              <p className="text-body-md text-secondary-text">Không tìm thấy khóa học nào phù hợp.</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md font-semibold cursor-pointer"
              >
                Xem tất cả khóa học
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {paginatedCourses.map((course) => {
                  const lessonCount =
                    course.lessons && course.lessons[0] && course.lessons[0].count !== undefined
                      ? course.lessons[0].count
                      : (course.lessons?.length || 5);

                  return (
                    <article
                      key={course.id}
                      className="bg-surface rounded-xl border border-border overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col h-full group"
                    >
                      <div className="relative overflow-hidden aspect-video bg-surface-subtle">
                        <img
                          src={course.thumbnail_url || '/images/img_06_1.png'}
                          alt={course.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-5 flex flex-col flex-1 gap-3">
                        <header className="flex flex-col gap-1">
                          <h3 className="font-title text-title-md text-navy font-semibold line-clamp-2">
                            {course.title}
                          </h3>
                          <p className="text-body-sm text-secondary-text flex items-center gap-1.5 mt-0.5">
                            <span className="material-symbols-outlined text-[16px]">person</span>
                            <span>Giảng viên: {course.instructor_name || 'CourseOnline'}</span>
                            <span>•</span>
                            <span>{lessonCount} bài học</span>
                          </p>
                        </header>
                        <p className="text-body-md text-secondary-text flex-1 line-clamp-2">
                          {course.short_description || course.description}
                        </p>
                        <footer className="pt-3 border-t border-border flex items-center justify-between gap-3 mt-auto">
                          <div className="flex flex-col">
                            <span className="font-headline text-headline-sm text-navy tabular-nums font-bold">
                              {formatCurrency(course.price)}
                            </span>
                            {course.original_price && course.original_price > course.price && (
                              <span className="text-body-sm text-secondary-text line-through">
                                {formatCurrency(course.original_price)}
                              </span>
                            )}
                          </div>
                          <Link
                            to={`/courses/${course.slug}`}
                            className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors shadow-xs font-semibold"
                          >
                            Xem chi tiết
                          </Link>
                        </footer>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-border">
                  <p className="text-body-sm text-secondary-text">
                    Hiển thị <span className="font-semibold text-navy">{(currentPage - 1) * coursesPerPage + 1}</span> - <span className="font-semibold text-navy">{Math.min(currentPage * coursesPerPage, filteredCourses.length)}</span> trên tổng số <span className="font-semibold text-navy">{filteredCourses.length}</span> khóa học
                  </p>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => handlePageChange(currentPage - 1)}
                      className="px-3 py-1.5 rounded-md border border-border bg-surface text-secondary-text hover:text-navy hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-label text-label-md flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                      <span className="hidden sm:inline">Trang trước</span>
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handlePageChange(p)}
                        className={`w-9 h-9 rounded-md font-label text-label-md font-semibold transition-colors cursor-pointer ${
                          currentPage === p
                            ? 'bg-primary text-on-primary shadow-xs'
                            : 'border border-border bg-surface text-secondary-text hover:text-navy hover:bg-surface-subtle'
                        }`}
                      >
                        {p}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() => handlePageChange(currentPage + 1)}
                      className="px-3 py-1.5 rounded-md border border-border bg-surface text-secondary-text hover:text-navy hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-label text-label-md flex items-center gap-1 cursor-pointer"
                    >
                      <span className="hidden sm:inline">Trang sau</span>
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* Shared Footer */}
      <footer className="bg-surface border-t border-border mt-auto">
        <div className="max-w-7xl mx-auto px-md sm:px-lg lg:px-xl py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-body-sm text-secondary-text">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-primary text-on-primary flex items-center justify-center text-xs">
              <span className="material-symbols-outlined text-[16px]">school</span>
            </span>
            <span className="font-headline font-semibold text-navy">CourseOnline</span>
            <span>© 2026. Nền tảng bán khóa học trực tuyến.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
            <Link to="/login" className="hover:text-primary transition-colors">Đăng nhập</Link>
            <Link to="/register" className="hover:text-primary transition-colors">Đăng ký</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
