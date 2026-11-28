import { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi.js';
import { courseApi } from '../../api/courseApi.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { formatDate } from '../../utils/formatDate.js';
import {
  toYouTubeWatchUrl,
  formatDuration,
  formatDurationReadable,
} from '../../utils/youtubeHelper.js';
import Pagination from '../../components/common/Pagination.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  // Course Modal (Add / Edit / Pricing)
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    slug: '',
    short_description: '',
    description: '',
    price: 499000,
    original_price: 799000,
    instructor_name: '',
    thumbnail_url: '',
    status: 'published',
  });
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Lesson Management Modal
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [selectedCourseForLessons, setSelectedCourseForLessons] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [lessonForm, setLessonForm] = useState({
    title: '',
    content_url: '',
    duration_seconds: 60,
    sort_order: 1,
    is_preview: false,
    content_body: '',
  });
  const [lessonSaving, setLessonSaving] = useState(false);
  const [lessonError, setLessonError] = useState('');

  // Notification toast & Confirm Modal
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Xác nhận',
    isDanger: true,
    onConfirm: null,
  });

  const showToast = (msg, type = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getCourses({ page: 1, limit: 100 });
      setCourses(res?.courses || []);
    } catch (err) {
      console.error('Lỗi tải danh sách khóa học admin:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Đóng modal khi bấm phím Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsCourseModalOpen(false);
        setIsLessonModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const totalCourses = courses.length;
  const publishedCourses = courses.filter((c) => c.status === 'published').length;
  const draftCourses = courses.filter((c) => c.status === 'draft').length;
  const archivedCourses = courses.filter((c) => c.status === 'archived').length;

  const safeCourses = Array.isArray(courses) ? courses : [];
  const filteredCourses = safeCourses.filter((course) => {
    const matchesSearch =
      !searchTerm.trim() ||
      course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (course.instructor_name && course.instructor_name.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      statusFilter === 'all' || course.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredCourses.length / itemsPerPage) || 1;
  const paginatedCourses = filteredCourses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Tạo slug tự động từ tiêu đề
  const handleTitleChange = (val) => {
    const slugified = val
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');

    setCourseForm((prev) => ({
      ...prev,
      title: val,
      slug: editingCourse ? prev.slug : slugified,
    }));
  };

  // Mở modal thêm khóa học
  const handleOpenAddCourse = () => {
    setEditingCourse(null);
    setCourseForm({
      title: '',
      slug: '',
      short_description: '',
      description: '',
      price: 499000,
      original_price: 799000,
      instructor_name: '',
      thumbnail_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
      status: 'published',
    });
    setFormError('');
    setIsCourseModalOpen(true);
  };

  // Mở modal sửa khóa học / Định giá
  const handleOpenEditCourse = (course) => {
    setEditingCourse(course);
    setCourseForm({
      title: course.title || '',
      slug: course.slug || '',
      short_description: course.short_description || '',
      description: course.description || '',
      price: course.price || 0,
      original_price: course.original_price || course.price || 0,
      instructor_name: course.instructor_name || '',
      thumbnail_url: course.thumbnail_url || '',
      status: course.status || 'published',
    });
    setFormError('');
    setIsCourseModalOpen(true);
  };

  // Lưu khóa học (Thêm mới hoặc Cập nhật / Định giá)
  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!courseForm.title.trim()) {
      setFormError('Vui lòng nhập tên khóa học.');
      return;
    }
    if (!courseForm.slug.trim()) {
      setFormError('Vui lòng nhập đường dẫn slug.');
      return;
    }
    if (Number(courseForm.price) < 0) {
      setFormError('Giá bán không được âm.');
      return;
    }

    try {
      setFormSaving(true);
      const payload = {
        title: courseForm.title.trim(),
        slug: courseForm.slug.trim(),
        short_description: courseForm.short_description.trim(),
        description: courseForm.description.trim(),
        price: Number(courseForm.price),
        original_price: Number(courseForm.original_price) || Number(courseForm.price),
        instructor_name: courseForm.instructor_name.trim() || 'CourseOnline',
        thumbnail_url: courseForm.thumbnail_url.trim(),
        status: courseForm.status,
      };

      if (editingCourse) {
        await adminApi.updateCourse(editingCourse.id, payload);
        showToast('Cập nhật thông tin & giá khóa học thành công!');
      } else {
        await adminApi.createCourse(payload);
        showToast('Thêm khóa học mới thành công!');
      }

      setIsCourseModalOpen(false);
      await fetchCourses();
    } catch (err) {
      console.error('Lỗi lưu khóa học:', err);
      setFormError(err.response?.data?.message || err.message || 'Không thể lưu khóa học.');
    } finally {
      setFormSaving(false);
    }
  };

  // Đổi trạng thái trực tiếp trên bảng (draft / published / archived)
  const handleQuickStatusChange = async (courseId, newStatus) => {
    try {
      await adminApi.updateCourse(courseId, { status: newStatus });

      setCourses((prev) =>
        prev.map((c) => (c.id === courseId ? { ...c, status: newStatus } : c))
      );
      showToast(`Đã chuyển trạng thái sang "${newStatus === 'published' ? 'Đã xuất bản' : newStatus === 'draft' ? 'Bản nháp' : 'Ngừng bán'}".`);
    } catch (err) {
      console.error('Lỗi đổi trạng thái:', err);
      showToast('Không thể cập nhật trạng thái khóa học: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  // Xóa khóa học qua ConfirmModal
  const handleDeleteCourse = (course) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Xác nhận xóa khóa học',
      message: `Bạn có chắc chắn muốn xóa hoặc ngừng bán khóa học "${course.title}"?`,
      confirmText: 'Xác nhận xóa',
      isDanger: true,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        try {
          const res = await adminApi.deleteCourse(course.id);
          showToast(res?.message || `Đã xóa khóa học "${course.title}".`);
          await fetchCourses();
        } catch (err) {
          console.error('Lỗi xóa khóa học:', err);
          showToast('Không thể xóa khóa học: ' + (err.response?.data?.message || err.message), 'error');
        }
      },
    });
  };

  // ---------------- LESSON MANAGEMENT ----------------
  const handleOpenLessons = async (course) => {
    setSelectedCourseForLessons(course);
    setIsLessonModalOpen(true);
    setEditingLessonId(null);
    setLessonError('');
    await fetchLessons(course.id);
    resetLessonForm(course);
  };

  const fetchLessons = async (courseId) => {
    try {
      setLessonsLoading(true);
      const data = await courseApi.getLessonsByCourseId(courseId);
      setLessons(data || []);
    } catch (err) {
      console.error('Lỗi tải bài học:', err);
    } finally {
      setLessonsLoading(false);
    }
  };

  const resetLessonForm = (course) => {
    setEditingLessonId(null);
    setLessonForm({
      title: '',
      content_url: '',
      duration_seconds: 600,
      preview_duration_seconds: 60,
      sort_order: (lessons.length || 0) + 1,
      is_preview: false,
      content_body: '',
    });
  };

  const handleEditLesson = (lesson) => {
    setEditingLessonId(lesson.id);
    setLessonForm({
      title: lesson.title || '',
      content_url: lesson.content_url || '',
      duration_seconds: lesson.duration_seconds || 600,
      preview_duration_seconds: lesson.preview_duration_seconds || 60,
      sort_order: lesson.sort_order || 1,
      is_preview: Boolean(lesson.is_preview),
      content_body: lesson.content_body || '',
    });
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    setLessonError('');

    if (!lessonForm.title.trim()) {
      setLessonError('Vui lòng nhập tiêu đề bài học.');
      return;
    }
    if (!lessonForm.content_url.trim()) {
      setLessonError('Vui lòng nhập link video YouTube.');
      return;
    }

    try {
      setLessonSaving(true);
      // Chuẩn hóa link YouTube về dạng watch URL sạch (khi phát bài học sẽ tự chuyển sang embed)
      const sanitizedUrl = toYouTubeWatchUrl(lessonForm.content_url.trim());

      const payload = {
        title: lessonForm.title.trim(),
        content_type: 'video',
        content_url: sanitizedUrl,
        duration_seconds: Number(lessonForm.duration_seconds) || 600,
        preview_duration_seconds: Number(lessonForm.preview_duration_seconds) || 60,
        sort_order: Number(lessonForm.sort_order) || 1,
        is_preview: Boolean(lessonForm.is_preview),
        content_body: lessonForm.content_body.trim(),
      };

      if (editingLessonId) {
        await adminApi.updateLesson(selectedCourseForLessons.id, editingLessonId, payload);
        showToast('Cập nhật bài học thành công!');
      } else {
        await adminApi.addLesson(selectedCourseForLessons.id, payload);
        showToast('Thêm bài học mới thành công!');
      }

      await fetchLessons(selectedCourseForLessons.id);
      resetLessonForm(selectedCourseForLessons);
      await fetchCourses(); // Refresh lesson count
    } catch (err) {
      console.error('Lỗi lưu bài học:', err);
      setLessonError(err.response?.data?.message || err.message || 'Không thể lưu bài học.');
    } finally {
      setLessonSaving(false);
    }
  };

  const handleDeleteLesson = (lessonId) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Xác nhận xóa bài học',
      message: 'Bạn có chắc chắn muốn xóa bài giảng này khỏi khóa học?',
      confirmText: 'Xác nhận xóa',
      isDanger: true,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        try {
          await adminApi.deleteLesson(selectedCourseForLessons.id, lessonId);
          showToast('Đã xóa bài học thành công!');
          await fetchLessons(selectedCourseForLessons.id);
          await fetchCourses();
        } catch (err) {
          showToast('Không thể xóa bài học: ' + (err.response?.data?.message || err.message), 'error');
        }
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg shadow-lg border flex items-center gap-2 animate-bounce ${
            toastType === 'error'
              ? 'bg-error-container text-error-text border-error/20'
              : 'bg-navy text-on-navy border-border'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[20px] ${
              toastType === 'error' ? 'text-error-text' : 'text-success'
            }`}
          >
            {toastType === 'error' ? 'error' : 'check_circle'}
          </span>
          <span className="text-body-md font-medium">{toastMessage}</span>
        </div>
      )}

      {/* In-app Confirmation Modal (thay thế hoàn toàn hộp thoại localhost của trình duyệt) */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        isDanger={confirmDialog.isDanger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Header with Add Course Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-md text-navy">Quản lý khóa học</h1>
          <p className="text-body-md text-secondary-text">
            Thêm mới, chỉnh sửa thông tin, định giá học phí và quản lý danh sách bài học.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddCourse}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover shadow-xs cursor-pointer font-semibold transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add_circle</span>
          <span>Thêm khóa học mới</span>
        </button>
      </div>

      {/* 4 Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Tổng khóa học</p>
          <p className="font-headline text-headline-md text-navy tabular-nums mt-1 font-bold">
            {totalCourses}
          </p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Đang mở bán (Published)</p>
          <p className="font-headline text-headline-md text-on-success-container tabular-nums mt-1 font-bold">
            {publishedCourses}
          </p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Bản nháp (Draft)</p>
          <p className="font-headline text-headline-md text-on-warning-container tabular-nums mt-1 font-bold">
            {draftCourses}
          </p>
        </div>
        <div className="bg-surface rounded-xl border border-border p-4 shadow-xs">
          <p className="text-body-sm text-secondary-text">Ngừng bán (Archived)</p>
          <p className="font-headline text-headline-md text-secondary-text tabular-nums mt-1 font-bold">
            {archivedCourses}
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-surface rounded-xl border border-border p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1 flex items-center">
          <span className="material-symbols-outlined text-[18px] text-secondary-text absolute left-3 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên khóa học hoặc giảng viên..."
            className="w-full rounded-md border border-border bg-background pl-9 pr-3 py-2 text-body-md focus:border-primary focus:bg-surface focus:outline-none transition-colors"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-body-md text-navy focus:border-primary focus:outline-none cursor-pointer"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="published">Published (Đang mở bán)</option>
          <option value="draft">Draft (Bản nháp)</option>
          <option value="archived">Archived (Ngừng bán)</option>
        </select>
      </section>

      {/* Courses Table */}
      <section className="bg-surface rounded-xl border border-border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead className="bg-surface-subtle border-b border-border">
              <tr>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Khóa học</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Giảng viên</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Định giá bán</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Bài học</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle">Trạng thái</th>
                <th className="px-5 py-3 font-label text-label-md text-on-surface-subtle text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-secondary-text">
                    <span className="material-symbols-outlined text-primary text-[28px] animate-spin">
                      progress_activity
                    </span>
                    <p className="mt-2 text-body-sm">Đang tải danh sách khóa học...</p>
                  </td>
                </tr>
              ) : filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-secondary-text text-body-md">
                    Không tìm thấy khóa học nào phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedCourses.map((c) => {
                  const lessonCount =
                    c.lessons && c.lessons[0] && c.lessons[0].count !== undefined
                      ? c.lessons[0].count
                      : (c.lessons?.length || 0);

                  return (
                    <tr key={c.id} className="hover:bg-background transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={c.thumbnail_url || '/images/img_06_1.png'}
                            alt={c.title}
                            className="w-12 h-9 rounded-md object-cover border border-border shrink-0"
                          />
                          <div>
                            <span className="font-title text-body-md font-semibold text-navy line-clamp-1">
                              {c.title}
                            </span>
                            <span className="text-[12px] text-secondary-text font-mono">slug: {c.slug}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-body-md text-navy">
                        {c.instructor_name || 'CourseOnline'}
                      </td>
                      <td className="px-5 py-3.5 text-body-md text-navy tabular-nums font-semibold">
                        <p className="text-primary font-bold">{formatCurrency(c.price)}</p>
                        {c.original_price > c.price && (
                          <p className="text-[12px] text-secondary-text line-through">
                            {formatCurrency(c.original_price)}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-body-md text-secondary-text tabular-nums">
                        <button
                          type="button"
                          onClick={() => handleOpenLessons(c)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-primary-container text-primary text-body-sm font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                          title="Bấm để xem và sửa bài học"
                        >
                          <span className="material-symbols-outlined text-[16px]">menu_book</span>
                          <span>{lessonCount} bài học</span>
                        </button>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={c.status}
                          onChange={(e) => handleQuickStatusChange(c.id, e.target.value)}
                          className={`px-2.5 py-1 rounded-md text-[12px] font-semibold border cursor-pointer ${
                            c.status === 'published'
                              ? 'bg-success-container text-on-success-container border-success/30'
                              : c.status === 'draft'
                              ? 'bg-warning-container text-on-warning-container border-warning/30'
                              : 'bg-surface-subtle text-secondary-text border-border'
                          }`}
                        >
                          <option value="published">Đang mở bán</option>
                          <option value="draft">Bản nháp (Draft)</option>
                          <option value="archived">Ngừng bán (Archived)</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditCourse(c)}
                            title="Chỉnh sửa thông tin & định giá"
                            className="p-1.5 rounded hover:bg-surface-subtle text-primary cursor-pointer transition-colors"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(c)}
                            title="Xóa khóa học hoặc ngừng bán"
                            className="p-1.5 rounded hover:bg-error-container/20 text-error-text cursor-pointer transition-colors"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredCourses.length}
          itemsPerPage={itemsPerPage}
          itemName="khóa học"
        />
      </section>

      {/* ---------------- MODAL THÊM / SỬA / ĐỊNH GIÁ KHÓA HỌC ---------------- */}
      {isCourseModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCourseModalOpen(false);
          }}
        >
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-2xl w-full flex flex-col max-h-[92vh] overflow-hidden">
            {/* Header cố định */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface shrink-0">
              <h2 className="font-headline text-headline-sm text-navy font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">
                  {editingCourse ? 'edit_square' : 'add_box'}
                </span>
                <span>{editingCourse ? 'Chỉnh sửa & Định giá khóa học' : 'Thêm khóa học mới'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsCourseModalOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-surface-subtle text-secondary-text hover:text-navy flex items-center justify-center transition-colors cursor-pointer border border-border"
                title="Đóng (Esc)"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Thân modal cuộn duy nhất */}
            <form onSubmit={handleSaveCourse} className="flex-1 flex flex-col overflow-hidden">
              <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4">
                {formError && (
                  <div className="p-3 rounded-lg bg-error-container text-error-text text-body-sm border border-error/20">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-sm font-semibold text-navy">
                      Tên khóa học <span className="text-error-text">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={courseForm.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="VD: Lập trình Web với ReactJS"
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-sm font-semibold text-navy">
                      Slug URL <span className="text-error-text">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={courseForm.slug}
                      onChange={(e) => setCourseForm({ ...courseForm, slug: e.target.value })}
                      placeholder="lap-trinh-web-reactjs"
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background font-mono focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                {/* Định giá */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-surface-subtle border border-border">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-sm font-semibold text-navy">
                      Giá bán thực tế (VNĐ) <span className="text-error-text">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="1000"
                      value={courseForm.price}
                      onChange={(e) => setCourseForm({ ...courseForm, price: e.target.value })}
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background font-bold text-primary focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-sm font-semibold text-navy">Giá gốc niêm yết (VNĐ)</label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={courseForm.original_price}
                      onChange={(e) => setCourseForm({ ...courseForm, original_price: e.target.value })}
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-sm font-semibold text-navy">Trạng thái bán</label>
                    <select
                      value={courseForm.status}
                      onChange={(e) => setCourseForm({ ...courseForm, status: e.target.value })}
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background text-navy focus:border-primary focus:outline-none"
                    >
                      <option value="published">Đang mở bán (Published)</option>
                      <option value="draft">Bản nháp (Draft)</option>
                      <option value="archived">Ngừng bán (Archived)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-sm font-semibold text-navy">Giảng viên phụ trách</label>
                    <input
                      type="text"
                      value={courseForm.instructor_name}
                      onChange={(e) => setCourseForm({ ...courseForm, instructor_name: e.target.value })}
                      placeholder="VD: Trần Quốc Bảo"
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-sm font-semibold text-navy">Link ảnh bìa (Thumbnail URL)</label>
                    <input
                      type="url"
                      value={courseForm.thumbnail_url}
                      onChange={(e) => setCourseForm({ ...courseForm, thumbnail_url: e.target.value })}
                      placeholder="https://..."
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-body-sm font-semibold text-navy">Mô tả ngắn</label>
                  <textarea
                    rows={2}
                    value={courseForm.short_description}
                    onChange={(e) => setCourseForm({ ...courseForm, short_description: e.target.value })}
                    placeholder="Mô tả súc tích hiển thị trên danh thiếp khóa học..."
                    className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-body-sm font-semibold text-navy">Mô tả đầy đủ khóa học</label>
                  <textarea
                    rows={4}
                    value={courseForm.description}
                    onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                    placeholder="Chi tiết nội dung đào tạo, đầu ra khóa học..."
                    className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              {/* Footer cố định ở đáy */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-surface-subtle shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCourseModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-border text-secondary-text hover:text-navy cursor-pointer bg-surface font-medium hover:bg-surface-subtle"
                >
                  Đóng (Hủy)
                </button>
                <button
                  type="submit"
                  disabled={formSaving}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-semibold hover:bg-primary-hover disabled:opacity-60 cursor-pointer shadow-xs"
                >
                  {formSaving ? 'Đang lưu...' : editingCourse ? 'Lưu thay đổi' : 'Tạo khóa học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- MODAL QUẢN LÝ BÀI HỌC (LESSONS) ---------------- */}
      {isLessonModalOpen && selectedCourseForLessons && (
        <div
          className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsLessonModalOpen(false);
          }}
        >
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-4xl w-full flex flex-col max-h-[92vh] overflow-hidden">
            {/* Header cố định ở trên cùng - Luôn hiển thị tiêu đề và nút Đóng (X) */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface shrink-0">
              <div>
                <h2 className="font-headline text-headline-sm text-navy font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">play_lesson</span>
                  <span>Danh sách bài học: {selectedCourseForLessons.title}</span>
                </h2>
                <p className="text-body-sm text-secondary-text mt-0.5">
                  Thêm mới, sửa link video YouTube và quản lý chế độ học thử 1 phút cho từng bài giảng.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLessonModalOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-surface-subtle text-secondary-text hover:text-navy flex items-center justify-center transition-colors cursor-pointer border border-border"
                title="Đóng cửa sổ (Esc)"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Thân Modal - Cuộn duy nhất 1 thanh trượt (Single Scrollbar) */}
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6">
              {lessonError && (
                <div className="p-3 rounded-lg bg-error-container text-error-text text-body-sm border border-error/20">
                  {lessonError}
                </div>
              )}

              {/* Form thêm / sửa bài học */}
              <form onSubmit={handleSaveLesson} className="p-4 sm:p-5 rounded-xl bg-surface-subtle border border-border flex flex-col gap-4">
                <h3 className="font-title text-title-md text-navy font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    {editingLessonId ? 'edit_document' : 'add_circle'}
                  </span>
                  <span>{editingLessonId ? 'Chỉnh sửa bài học' : 'Thêm bài học mới vào khóa'}</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-secondary-text">Thứ tự</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={lessonForm.sort_order}
                      onChange={(e) => setLessonForm({ ...lessonForm, sort_order: e.target.value })}
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-6 flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-secondary-text">Tiêu đề bài học</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: 01. Giới thiệu tổng quan..."
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[12px] font-semibold text-secondary-text">
                        Thời lượng video (giây)
                      </label>
                      <span className="text-[11px] font-semibold text-primary">
                        ≈ {formatDurationReadable(lessonForm.duration_seconds || 600)}
                      </span>
                    </div>
                    <input
                      type="number"
                      min="1"
                      placeholder="VD: 600 (10 phút)"
                      value={lessonForm.duration_seconds}
                      onChange={(e) => setLessonForm({ ...lessonForm, duration_seconds: e.target.value })}
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background focus:border-primary focus:outline-none"
                    />
                    <span className="text-[11px] text-secondary-text">
                      Gợi ý: 253s (4p13s), 300s (5p), 600s (10p), 900s (15p).
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-semibold text-secondary-text">
                      Link Video YouTube (Hỗ trợ watch, share, shorts hoặc embed)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="VD: https://www.youtube.com/watch?v=... hoặc https://youtu.be/..."
                      value={lessonForm.content_url}
                      onChange={(e) => setLessonForm({ ...lessonForm, content_url: e.target.value })}
                      onBlur={(e) => {
                        if (e.target.value) {
                          setLessonForm((prev) => ({
                            ...prev,
                            content_url: toYouTubeWatchUrl(e.target.value),
                          }));
                        }
                      }}
                      className="rounded-md border border-border px-3 py-2 text-body-md bg-background font-mono focus:border-primary focus:outline-none"
                    />
                    <span className="text-[11px] text-secondary-text">
                      Hệ thống tự động chuẩn hóa link YouTube sạch (loại bỏ tham số playlist/tracking) và bảo vệ link gốc.
                    </span>
                  </div>

                  {/* Cấu hình học thử bảo mật (Preview Mode) */}
                  <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={lessonForm.is_preview}
                          onChange={(e) => setLessonForm({ ...lessonForm, is_preview: e.target.checked })}
                          className="w-4 h-4 rounded text-primary focus:ring-primary border-border cursor-pointer"
                        />
                        <span className="text-body-sm font-bold text-navy">
                          Cho phép học thử khi chưa mua khóa học
                        </span>
                      </label>
                      {lessonForm.is_preview && (
                        <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-bold">
                          Đang bật học thử
                        </span>
                      )}
                    </div>

                    {lessonForm.is_preview && (
                      <div className="pt-2 border-t border-primary/10 flex flex-col gap-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label className="text-[12px] font-semibold text-secondary-text">
                            Thời lượng học thử giới hạn:
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="10"
                              max="600"
                              value={lessonForm.preview_duration_seconds || 60}
                              onChange={(e) =>
                                setLessonForm({
                                  ...lessonForm,
                                  preview_duration_seconds: Math.max(10, Number(e.target.value) || 60),
                                })
                              }
                              className="w-24 rounded-md border border-border px-2.5 py-1 text-body-sm bg-background font-mono font-bold text-navy text-center focus:border-primary focus:outline-none"
                            />
                            <span className="text-body-sm font-semibold text-navy">giây</span>
                            <span className="text-[12px] text-secondary-text">
                              (= {formatDurationReadable(lessonForm.preview_duration_seconds || 60)})
                            </span>
                          </div>
                        </div>

                        {/* Các nút chọn nhanh */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] text-secondary-text">Chọn nhanh:</span>
                          <button
                            type="button"
                            onClick={() => setLessonForm({ ...lessonForm, preview_duration_seconds: 30 })}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                              (lessonForm.preview_duration_seconds || 60) === 30
                                ? 'bg-primary text-white border-primary'
                                : 'bg-surface text-secondary-text border-border hover:bg-surface-subtle'
                            }`}
                          >
                            30 giây
                          </button>
                          <button
                            type="button"
                            onClick={() => setLessonForm({ ...lessonForm, preview_duration_seconds: 60 })}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                              (lessonForm.preview_duration_seconds || 60) === 60
                                ? 'bg-primary text-white border-primary'
                                : 'bg-surface text-secondary-text border-border hover:bg-surface-subtle'
                            }`}
                          >
                            60 giây (1 phút)
                          </button>
                          <button
                            type="button"
                            onClick={() => setLessonForm({ ...lessonForm, preview_duration_seconds: 120 })}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                              (lessonForm.preview_duration_seconds || 60) === 120
                                ? 'bg-primary text-white border-primary'
                                : 'bg-surface text-secondary-text border-border hover:bg-surface-subtle'
                            }`}
                          >
                            120 giây (2 phút)
                          </button>
                        </div>

                        <p className="text-[11px] text-secondary-text leading-relaxed bg-surface/80 p-2.5 rounded-lg border border-border/60">
                          🛡️ <strong>Cơ chế bảo vệ:</strong> Người dùng chưa mua khóa học chỉ được phát video đúng {lessonForm.preview_duration_seconds || 60} giây. Trình phát sẽ <strong>khóa cứng thanh tua ở mức {formatDuration(lessonForm.preview_duration_seconds || 60)}</strong>, không thể tua sang phần còn lại của video. Khi học viên thanh toán mua khóa học, hệ thống mới mở khóa toàn bộ thời lượng ({formatDurationReadable(lessonForm.duration_seconds || 600)}).
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  {editingLessonId && (
                    <button
                      type="button"
                      onClick={() => resetLessonForm(selectedCourseForLessons)}
                      className="px-3 py-1.5 rounded-md border border-border text-secondary-text hover:text-navy text-body-sm cursor-pointer"
                    >
                      Hủy sửa
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={lessonSaving}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-semibold text-body-sm hover:bg-primary-hover disabled:opacity-60 cursor-pointer shadow-xs"
                  >
                    {lessonSaving ? 'Đang lưu...' : editingLessonId ? 'Cập nhật bài học' : 'Thêm bài học'}
                  </button>
                </div>
              </form>

              {/* Danh sách các bài học hiện có */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-md text-navy font-semibold">
                    Danh sách bài giảng ({lessons.length} bài)
                  </h3>
                  <span className="text-body-sm text-secondary-text">
                    Tất cả các bài học đã có trong khóa
                  </span>
                </div>

                {lessonsLoading ? (
                  <div className="py-8 text-center text-secondary-text text-body-sm">
                    Đang tải danh sách bài học...
                  </div>
                ) : lessons.length === 0 ? (
                  <div className="py-8 text-center text-secondary-text text-body-md border border-dashed border-border rounded-xl">
                    Chưa có bài học nào trong khóa này. Hãy thêm bài học đầu tiên ở form trên.
                  </div>
                ) : (
                  /* Không đặt overflow-y-auto lồng nhau để loại bỏ hoàn toàn 2 thanh cuộn */
                  <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-surface shadow-xs">
                    {lessons.map((l) => (
                      <div
                        key={l.id}
                        className="p-3.5 flex items-center justify-between gap-3 hover:bg-surface-subtle transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-primary-container text-primary font-bold text-xs flex items-center justify-center shrink-0">
                            {l.sort_order}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-navy text-body-md truncate">{l.title}</p>
                            <div className="flex items-center gap-2 text-[12px] text-secondary-text mt-0.5">
                              <span className="font-medium text-navy/70">
                                Thời lượng gốc: {formatDurationReadable(l.duration_seconds || 600)}
                              </span>
                              <span>•</span>
                              <span className="font-mono truncate max-w-[280px]">{l.content_url}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {l.is_preview ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-bold flex items-center gap-1">
                              <span className="material-symbols-outlined text-[13px]">timer</span>
                              <span>Học thử {formatDuration(l.preview_duration_seconds || 60)}</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-surface-subtle text-secondary-text text-[11px]">
                              Cần mua khóa
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleEditLesson(l)}
                            title="Sửa bài học"
                            className="p-1 rounded text-primary hover:bg-primary-container/30 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteLesson(l.id)}
                            title="Xóa bài học"
                            className="p-1 rounded text-error-text hover:bg-error-container/20 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer cố định ở dưới cùng - Luôn hiển thị nút Đóng lại */}
            <div className="px-6 py-3.5 border-t border-border bg-surface-subtle flex items-center justify-between shrink-0">
              <span className="text-body-sm text-secondary-text">
                Tổng số bài giảng: <strong>{lessons.length} bài</strong>
              </span>
              <button
                type="button"
                onClick={() => setIsLessonModalOpen(false)}
                className="px-5 py-2 rounded-lg bg-surface border border-border text-navy font-semibold hover:bg-surface-subtle transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
                <span>Đóng lại</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
