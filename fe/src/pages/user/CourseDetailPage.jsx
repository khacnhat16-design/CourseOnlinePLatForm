import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Header from '../../components/common/Header.jsx';
import { courseApi } from '../../api/courseApi.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { useAuth } from '../../hooks/useAuth.js';
import PreviewVideoPlayer from '../../components/video/PreviewVideoPlayer.jsx';
import {
  toYouTubeWatchUrl,
  formatDuration,
  formatDurationReadable,
} from '../../utils/youtubeHelper.js';

export default function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth() || {};

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [activePreviewLesson, setActivePreviewLesson] = useState(null);

  // Khóa cứng trạng thái đã xem hết thời lượng học thử
  const getPreviewStorageKey = (courseId, lessonId) => `preview_locked_${courseId}_${lessonId}`;

  const checkLessonPreviewExpired = (lessonId) => {
    if (isEnrolled || !lessonId || !course?.id) return false;
    try {
      return localStorage.getItem(getPreviewStorageKey(course.id, lessonId)) === 'true';
    } catch {
      return false;
    }
  };

  useEffect(() => {
    async function loadCourse() {
      try {
        setError(null);
        const data = await courseApi.getCourseBySlug(slug, user?.id);
        if (!data) {
          setError('Không tìm thấy khóa học này.');
          return;
        }
        setCourse(data);

        // Kiểm tra xem user hiện tại đã mua khóa học này chưa từ dữ liệu backend
        setIsEnrolled(Boolean(data.isEnrolled));
      } catch (err) {
        console.error('Lỗi tải chi tiết khóa học:', err);
        setError('Không thể tải thông tin khóa học.');
      } finally {
        setLoading(false);
      }
    }

    if (slug) {
      loadCourse();
    }
  }, [slug, user?.id]);

  const handleStartLesson = (lesson) => {
    setActivePreviewLesson(lesson);
    setTimeout(() => {
      const playerEl = document.getElementById('lesson-player-section');
      if (playerEl) {
        playerEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  const handleBuyNow = () => {
    if (!user) {
      navigate(`/login?redirect=/checkout/${course.id}`);
    } else {
      navigate(`/checkout/${course.id}`);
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
          <p className="text-secondary-text">Đang tải thông tin khóa học...</p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen bg-background flex flex-col font-body">
        <Header />
        <div className="flex-1 max-w-xl mx-auto px-4 py-16 text-center">
          <div className="p-6 rounded-xl bg-surface border border-border shadow-xs flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-error text-[48px]">info</span>
            <h2 className="text-headline-sm font-headline text-navy">{error || 'Khóa học không tồn tại'}</h2>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors font-semibold"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const lessons = course.lessons || [];

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col font-body">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-md sm:px-lg lg:px-xl py-lg lg:py-xl">
        {/* Breadcrumb & Back Navigation */}
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body-sm text-secondary-text">
            <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <Link to="/#featured-courses" className="hover:text-primary transition-colors">Khám phá khóa học</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-navy font-semibold line-clamp-1">{course.title}</span>
          </nav>

          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate('/');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-border bg-surface text-secondary-text hover:text-navy hover:bg-surface-subtle transition-colors text-body-sm font-semibold cursor-pointer shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Quay lại danh sách khóa học</span>
          </button>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Course Info & Lessons */}
          <div className="lg:col-span-8 flex flex-col gap-8">
            {/* Header Card */}
            <section className="bg-surface rounded-xl border border-border p-6 sm:p-8 flex flex-col gap-4 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md font-semibold">
                  Khóa học trực tuyến
                </span>
                {isEnrolled ? (
                  <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md font-semibold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">verified</span>
                    <span>Đã sở hữu khóa học</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md font-semibold">
                    Đang mở bán
                  </span>
                )}
              </div>

              <h1 className="font-headline text-headline-md sm:text-headline-lg text-navy">
                {course.title}
              </h1>

              <p className="text-body-lg text-secondary-text leading-relaxed">
                {course.description || course.short_description}
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-border text-body-md text-secondary-text">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                    {course.instructor_name ? course.instructor_name.charAt(0) : 'G'}
                  </div>
                  <div>
                    <p className="text-body-sm text-secondary-text">Giảng viên</p>
                    <p className="font-label text-label-md text-navy font-semibold">
                      {course.instructor_name || 'CourseOnline'}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-primary">play_lesson</span>
                  <span>{lessons.length} bài học thực chiến</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-primary">all_inclusive</span>
                  <span>Sở hữu trọn đời</span>
                </span>
              </div>
            </section>

            {/* Video Player Section if active */}
            {activePreviewLesson && (
              <section id="lesson-player-section" className="bg-surface rounded-xl border border-primary p-6 shadow-md flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-headline-sm text-navy flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">play_circle</span>
                    <span>{isEnrolled ? 'Bài học: ' : 'Xem thử: '}{activePreviewLesson.title}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActivePreviewLesson(null)}
                    className="p-1 rounded hover:bg-surface-subtle text-secondary-text cursor-pointer"
                    title="Đóng trình phát"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                {/* Trình phát video chuyên dụng bảo mật */}
                <PreviewVideoPlayer
                  url={activePreviewLesson.content_url}
                  previewDuration={activePreviewLesson.preview_duration_seconds || 60}
                  fullDuration={activePreviewLesson.duration_seconds || 600}
                  lessonTitle={activePreviewLesson.title}
                  coursePrice={course.price}
                  isEnrolled={isEnrolled}
                  courseId={course.id}
                  lessonId={activePreviewLesson.id}
                  onBuyNow={handleBuyNow}
                />
              </section>
            )}

            {/* Curriculum / Syllabus */}
            <section className="bg-surface rounded-xl border border-border p-6 sm:p-8 flex flex-col gap-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-navy">
                  Nội dung chi tiết ({lessons.length} bài học)
                </h2>
                {!isEnrolled && (
                  <span className="text-body-sm text-secondary-text">
                    (Bài học có nhãn &quot;Học thử&quot; được bảo vệ giới hạn thời lượng xem trước)
                  </span>
                )}
              </div>

              <div className="divide-y divide-border border border-border rounded-lg overflow-hidden">
                {lessons.map((lesson, idx) => {
                  const previewSec = lesson.preview_duration_seconds || 60;
                  const fullSec = lesson.duration_seconds || 600;
                  const isLocked = checkLessonPreviewExpired(lesson.id);

                  return (
                    <div
                      key={lesson.id}
                      className="p-4 flex items-center justify-between gap-4 hover:bg-surface-subtle transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-primary-container text-primary font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-title text-title-md text-navy font-medium">
                            {lesson.title}
                          </p>
                          <p className="text-body-sm text-secondary-text line-clamp-1 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-navy/70">
                              {isEnrolled
                                ? formatDurationReadable(fullSec)
                                : lesson.is_preview
                                ? `${formatDurationReadable(previewSec)} học thử`
                                : formatDurationReadable(fullSec)}
                            </span>
                            {lesson.content_body && (
                              <>
                                <span>•</span>
                                <span>{lesson.content_body}</span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isEnrolled ? (
                          <button
                            type="button"
                            onClick={() => handleStartLesson(lesson)}
                            className="px-3.5 py-1.5 rounded-md bg-success-container text-on-success-container text-body-sm font-semibold hover:bg-success hover:text-on-success transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-[16px]">play_circle</span>
                            <span>Vào học</span>
                          </button>
                        ) : lesson.is_preview ? (
                          isLocked ? (
                            <button
                              type="button"
                              onClick={() => handleStartLesson(lesson)}
                              className="px-3.5 py-1.5 rounded-md bg-surface-subtle text-secondary-text text-body-sm font-semibold hover:bg-error-container hover:text-error-text transition-colors cursor-pointer inline-flex items-center gap-1 border border-border"
                              title={`Đã xem hết ${formatDurationReadable(previewSec)} học thử. Mua khóa học để xem toàn bộ.`}
                            >
                              <span className="material-symbols-outlined text-[16px]">lock_clock</span>
                              <span>Đã hết {formatDuration(previewSec)} học thử</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartLesson(lesson)}
                              className="px-3.5 py-1.5 rounded-md bg-primary-container text-primary text-body-sm font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                              <span>Học thử ({formatDuration(previewSec)})</span>
                            </button>
                          )
                        ) : (
                          <span
                            className="material-symbols-outlined text-secondary-text text-[20px] select-none"
                            title="Cần mua khóa học để mở khóa bài học này"
                          >
                            lock
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Pricing & Checkout CTA Card */}
          <div className="lg:col-span-4 sticky top-24 flex flex-col gap-4">
            <div className="bg-surface rounded-xl border border-border overflow-hidden shadow-sm flex flex-col">
              <div className="aspect-video relative bg-surface-subtle overflow-hidden">
                <img
                  src={course.thumbnail_url || '/images/img_06_1.png'}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 flex flex-col gap-5">
                {isEnrolled ? (
                  <>
                    <div className="flex items-center gap-2.5 p-3.5 rounded-lg bg-success-container/30 border border-success/20 text-on-success-container">
                      <span className="material-symbols-outlined text-success text-[26px]">verified</span>
                      <div>
                        <p className="font-label text-label-md font-bold text-navy">Bạn đã sở hữu khóa học này</p>
                        <p className="text-[12px] text-secondary-text">Quyền học tập trọn đời đã kích hoạt</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (lessons[0]) handleStartLesson(lessons[0]);
                      }}
                      className="w-full py-3.5 px-5 rounded-md bg-success text-on-primary font-label text-label-lg hover:bg-success/90 transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer font-semibold"
                    >
                      <span className="material-symbols-outlined text-[22px]">play_circle</span>
                      <span>Vào học ngay</span>
                    </button>

                    <ul className="flex flex-col gap-3 pt-4 border-t border-border text-body-sm text-secondary-text">
                      <li className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-success">check_circle</span>
                        <span>Mở khóa toàn bộ {lessons.length} bài học thực chiến</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-success">check_circle</span>
                        <span>Xem không giới hạn thời gian tất cả bài giảng</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-success">check_circle</span>
                        <span>Tài liệu & mã nguồn dự án thực tế đầy đủ</span>
                      </li>
                    </ul>
                  </>
                ) : (
                  <>
                    <div className="flex items-baseline gap-3">
                      <span className="font-headline text-headline-lg text-primary font-bold">
                        {formatCurrency(course.price)}
                      </span>
                      {course.original_price && course.original_price > course.price && (
                        <span className="text-body-lg text-secondary-text line-through">
                          {formatCurrency(course.original_price)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="w-full py-3 px-5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer font-semibold"
                    >
                      <span className="material-symbols-outlined text-[20px]">shopping_cart_checkout</span>
                      <span>Mua khóa học ngay</span>
                    </button>

                    <ul className="flex flex-col gap-3 pt-4 border-t border-border text-body-sm text-secondary-text">
                      <li className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-primary">check</span>
                        <span>Truy cập trọn đời tất cả {lessons.length} bài học</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-primary">check</span>
                        <span>Thanh toán tự động 24/7 qua VietQR</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-primary">check</span>
                        <span>Tài liệu và mã nguồn dự án thực tế</span>
                      </li>
                    </ul>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
