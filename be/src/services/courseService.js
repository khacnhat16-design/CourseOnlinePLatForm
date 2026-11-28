import { supabaseAdmin } from '../config/supabase.js';
import {
  toYouTubeEmbedUrl,
  toYouTubePreviewEmbedUrl,
  packLessonBody,
  unpackLessonBody,
} from '../utils/youtubeHelper.js';

function slugify(text) {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export const courseService = {
  /**
   * Lấy tất cả khóa học published kèm số lượng bài học (Dành cho học viên/khách)
   */
  async getAllCourses() {
    const { data: courses, error } = await supabaseAdmin
      .from('courses')
      .select('*, lessons(count)')
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Lỗi lấy danh sách khóa học:', error);
      throw new Error('Không thể tải danh sách khóa học.');
    }

    return courses || [];
  },

  /**
   * Lấy chi tiết khóa học theo Slug
   * Bảo mật link video: học viên chưa mua chỉ xem được bài preview
   */
  async getCourseBySlug(slug, userId = null) {
    if (!slug) {
      throw new Error('Vui lòng cung cấp slug khóa học.');
    }

    const { data: course, error: courseErr } = await supabaseAdmin
      .from('courses')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (courseErr || !course) {
      throw new Error('Không tìm thấy thông tin khóa học.');
    }

    const { data: rawLessons, error: lessonErr } = await supabaseAdmin
      .from('lessons')
      .select('*')
      .eq('course_id', course.id)
      .order('sort_order', { ascending: true });

    if (lessonErr) {
      console.error('Lỗi lấy danh sách bài học:', lessonErr);
    }

    let isEnrolled = false;
    if (userId) {
      const { data: enrollment } = await supabaseAdmin
        .from('enrollments')
        .select('id')
        .eq('user_id', userId)
        .eq('course_id', course.id)
        .maybeSingle();

      if (enrollment) {
        isEnrolled = true;
      }
    }

    const formattedLessons = (rawLessons || []).map((l) => {
      const { preview_duration_seconds: previewDuration, clean_body } = unpackLessonBody(l.content_body);
      const effectivePreviewDuration = previewDuration || 60;
      let contentUrl = '';
      let durationSeconds = l.duration_seconds || 600;

      if (isEnrolled) {
        // Đã mua: hiển thị đầy đủ link video và thời lượng gốc
        contentUrl = toYouTubeEmbedUrl(l.content_url);
        durationSeconds = l.duration_seconds || 600;
      } else if (l.is_preview) {
        // Chưa mua nhưng cho phép học thử: link embed preview với controls=0
        contentUrl = toYouTubePreviewEmbedUrl(l.content_url, effectivePreviewDuration);
        durationSeconds = effectivePreviewDuration;
      }

      return {
        id: l.id,
        course_id: l.course_id,
        title: l.title,
        content_type: l.content_type || 'video',
        content_url: contentUrl,
        content_body: clean_body,
        duration_seconds: l.duration_seconds || 600, // Thời lượng gốc đầy đủ
        preview_duration_seconds: effectivePreviewDuration, // Thời lượng học thử
        display_duration_seconds: durationSeconds,
        sort_order: l.sort_order,
        is_preview: Boolean(l.is_preview),
      };
    });

    return {
      ...course,
      lessons: formattedLessons,
      isEnrolled,
    };
  },

  /**
   * Lấy thông tin khóa học theo ID
   */
  async getCourseById(id) {
    if (!id) {
      throw new Error('Vui lòng cung cấp ID khóa học.');
    }

    const { data: course, error } = await supabaseAdmin
      .from('courses')
      .select('*, lessons(*)')
      .eq('id', id)
      .maybeSingle();

    if (error || !course) {
      throw new Error('Không tìm thấy khóa học.');
    }

    return course;
  },

  /**
   * Lấy danh sách bài học của một khóa học theo quyền truy cập
   */
  async getLessonsByCourseId(courseId, userId = null) {
    if (!courseId) {
      throw new Error('Vui lòng cung cấp ID khóa học.');
    }

    let isEnrolled = false;
    if (userId) {
      const { data: enrollment } = await supabaseAdmin
        .from('enrollments')
        .select('id')
        .eq('user_id', userId)
        .eq('course_id', courseId)
        .maybeSingle();

      if (enrollment) isEnrolled = true;
    }

    const { data: lessons, error } = await supabaseAdmin
      .from('lessons')
      .select('*')
      .eq('course_id', courseId)
      .order('sort_order', { ascending: true });

    if (error) {
      throw new Error('Không thể tải danh sách bài học.');
    }

    return (lessons || []).map((l) => {
      const { preview_duration_seconds: previewDuration, clean_body } = unpackLessonBody(l.content_body);
      const effectivePreviewDuration = previewDuration || 60;
      let contentUrl = '';
      let durationSeconds = l.duration_seconds || 600;

      if (isEnrolled) {
        contentUrl = toYouTubeEmbedUrl(l.content_url);
        durationSeconds = l.duration_seconds || 600;
      } else if (l.is_preview) {
        contentUrl = toYouTubePreviewEmbedUrl(l.content_url, effectivePreviewDuration);
        durationSeconds = effectivePreviewDuration;
      }

      return {
        id: l.id,
        course_id: l.course_id,
        title: l.title,
        content_type: l.content_type || 'video',
        content_url: contentUrl,
        content_body: clean_body,
        duration_seconds: l.duration_seconds || 600,
        preview_duration_seconds: effectivePreviewDuration,
        display_duration_seconds: durationSeconds,
        sort_order: l.sort_order,
        is_preview: Boolean(l.is_preview),
      };
    });
  },

  // ================= ADMIN COURSE CRUD =================

  /**
   * Lấy toàn bộ khóa học cho trang Quản trị (Admin) kèm phân trang, lọc, tìm kiếm
   */
  async getCoursesAdmin({ page = 1, limit = 10, search = '', status = 'all' }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 10);
    const offset = (pageNum - 1) * limitNum;

    let query = supabaseAdmin
      .from('courses')
      .select('*, lessons(id, title, duration_seconds, is_preview, sort_order), enrollments(count)', { count: 'exact' });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(`title.ilike.%${s}%,instructor.ilike.%${s}%,slug.ilike.%${s}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limitNum - 1);

    const { data: courses, count, error } = await query;
    if (error) {
      console.error('Lỗi lấy danh sách khóa học Admin:', error);
      throw new Error('Không thể tải danh sách khóa học.');
    }

    const total = count || 0;
    const totalPages = Math.ceil(total / limitNum) || 1;

    return {
      courses: courses || [],
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
    };
  },

  /**
   * Tạo khóa học mới (Admin)
   */
  async createCourse(payload) {
    const {
      title,
      description,
      instructor,
      price,
      original_price,
      category,
      level,
      thumbnail_url,
      status = 'published',
    } = payload;

    if (!title || !title.trim()) {
      throw new Error('Tiêu đề khóa học là bắt buộc.');
    }

    let slug = payload.slug ? slugify(payload.slug) : slugify(title);
    if (!slug) {
      slug = 'khoa-hoc-' + Date.now();
    }

    // Kiểm tra trùng slug
    const { data: existing } = await supabaseAdmin
      .from('courses')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (existing) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const newCourse = {
      title: title.trim(),
      slug,
      description: description || '',
      instructor: instructor?.trim() || 'CourseOnline Team',
      price: Math.max(0, Number(price) || 0),
      original_price: original_price ? Math.max(0, Number(original_price)) : null,
      category: category?.trim() || 'Lập trình',
      level: level || 'All levels',
      thumbnail_url: thumbnail_url?.trim() || '/images/img_06_1.png',
      status: ['published', 'draft', 'archived'].includes(status) ? status : 'published',
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from('courses')
      .insert(newCourse)
      .select()
      .single();

    if (error) {
      console.error('Lỗi tạo khóa học:', error);
      throw new Error('Không thể tạo khóa học: ' + error.message);
    }

    return data;
  },

  /**
   * Cập nhật thông tin khóa học (Admin)
   */
  async updateCourse(id, payload) {
    if (!id) {
      throw new Error('Vui lòng cung cấp ID khóa học cần cập nhật.');
    }

    const updates = {
      updated_at: new Date().toISOString(),
    };

    if (payload.title !== undefined) updates.title = payload.title.trim();
    if (payload.description !== undefined) updates.description = payload.description;
    if (payload.instructor !== undefined) updates.instructor = payload.instructor.trim();
    if (payload.price !== undefined) updates.price = Math.max(0, Number(payload.price) || 0);
    if (payload.original_price !== undefined) {
      updates.original_price = payload.original_price ? Math.max(0, Number(payload.original_price)) : null;
    }
    if (payload.category !== undefined) updates.category = payload.category.trim();
    if (payload.level !== undefined) updates.level = payload.level;
    if (payload.thumbnail_url !== undefined) updates.thumbnail_url = payload.thumbnail_url.trim();
    if (payload.status !== undefined && ['published', 'draft', 'archived'].includes(payload.status)) {
      updates.status = payload.status;
    }
    if (payload.slug !== undefined && payload.slug.trim()) {
      updates.slug = slugify(payload.slug);
    }

    const { data, error } = await supabaseAdmin
      .from('courses')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Lỗi cập nhật khóa học:', error);
      throw new Error('Không thể cập nhật khóa học: ' + error.message);
    }

    return data;
  },

  /**
   * Xóa hoặc ngừng bán khóa học (Admin)
   */
  async deleteCourse(id) {
    if (!id) {
      throw new Error('Vui lòng cung cấp ID khóa học cần xóa.');
    }

    // Kiểm tra xem khóa học đã có học viên đăng ký hoặc đơn hàng chưa
    const { data: enrollments } = await supabaseAdmin
      .from('enrollments')
      .select('id')
      .eq('course_id', id)
      .limit(1);

    if (enrollments && enrollments.length > 0) {
      // Đã có học viên -> Chuyển sang archived để bảo toàn lịch sử học tập
      const { data, error } = await supabaseAdmin
        .from('courses')
        .update({ status: 'archived', updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw new Error('Không thể lưu trữ khóa học: ' + error.message);
      return {
        action: 'archived',
        message: 'Khóa học đã có học viên đăng ký nên hệ thống đã chuyển sang trạng thái Ngừng bán (Archived).',
        course: data,
      };
    }

    // Xóa toàn bộ bài học thuộc khóa
    await supabaseAdmin.from('lessons').delete().eq('course_id', id);

    // Xóa khóa học
    const { error: delErr } = await supabaseAdmin
      .from('courses')
      .delete()
      .eq('id', id);

    if (delErr) {
      throw new Error('Không thể xóa khóa học: ' + delErr.message);
    }

    return {
      action: 'deleted',
      message: 'Xóa khóa học thành công.',
    };
  },

  // ================= ADMIN LESSON CRUD =================

  /**
   * Thêm bài học mới vào khóa học (Admin)
   */
  async addLesson(courseId, payload) {
    if (!courseId) {
      throw new Error('Vui lòng cung cấp ID khóa học.');
    }

    const {
      title,
      content_type = 'video',
      content_url,
      content_body = '',
      duration_seconds = 600,
      is_preview = false,
      preview_duration_seconds = 60,
      sort_order,
    } = payload;

    if (!title || !title.trim()) {
      throw new Error('Tiêu đề bài giảng là bắt buộc.');
    }

    // Chuẩn hóa link video YouTube thành dạng embed iframe tương thích cao
    const normalizedUrl = content_url ? toYouTubeEmbedUrl(content_url) : '';

    let nextSortOrder = Number(sort_order);
    if (isNaN(nextSortOrder) || nextSortOrder < 1) {
      const { data: lastLesson } = await supabaseAdmin
        .from('lessons')
        .select('sort_order')
        .eq('course_id', courseId)
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle();

      nextSortOrder = (lastLesson?.sort_order || 0) + 1;
    }

    const effectivePreviewDuration = Math.max(10, Number(preview_duration_seconds) || 60);
    const packedBody = packLessonBody(content_body, is_preview ? effectivePreviewDuration : 0);

    const newLesson = {
      course_id: courseId,
      title: title.trim(),
      content_type: content_type || 'video',
      content_url: normalizedUrl,
      content_body: packedBody,
      duration_seconds: Math.max(1, Number(duration_seconds) || 600),
      is_preview: Boolean(is_preview),
      sort_order: nextSortOrder,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from('lessons')
      .insert(newLesson)
      .select()
      .single();

    if (error) {
      console.error('Lỗi thêm bài giảng:', error);
      throw new Error('Không thể thêm bài giảng: ' + error.message);
    }

    const { preview_duration_seconds: unpackedDuration, clean_body } = unpackLessonBody(data.content_body);

    return {
      ...data,
      content_body: clean_body,
      preview_duration_seconds: unpackedDuration,
    };
  },

  /**
   * Cập nhật bài học (Admin)
   */
  async updateLesson(courseId, lessonId, payload) {
    if (!courseId || !lessonId) {
      throw new Error('Vui lòng cung cấp ID khóa học và bài học.');
    }

    const updates = {
      updated_at: new Date().toISOString(),
    };

    if (payload.title !== undefined) updates.title = payload.title.trim();
    if (payload.content_type !== undefined) updates.content_type = payload.content_type;
    if (payload.content_url !== undefined) {
      updates.content_url = toYouTubeEmbedUrl(payload.content_url);
    }
    if (payload.duration_seconds !== undefined) {
      updates.duration_seconds = Math.max(1, Number(payload.duration_seconds) || 600);
    }
    if (payload.is_preview !== undefined) updates.is_preview = Boolean(payload.is_preview);
    if (payload.sort_order !== undefined) updates.sort_order = Number(payload.sort_order) || 1;

    // Xử lý content_body kèm thời lượng học thử nếu có
    if (payload.content_body !== undefined || payload.preview_duration_seconds !== undefined || payload.is_preview !== undefined) {
      let bodyToPack = payload.content_body;
      if (bodyToPack === undefined) {
        const { data: current } = await supabaseAdmin
          .from('lessons')
          .select('content_body, is_preview')
          .eq('id', lessonId)
          .maybeSingle();
        bodyToPack = current?.content_body || '';
      }
      const previewSec = payload.preview_duration_seconds !== undefined
        ? Number(payload.preview_duration_seconds) || 60
        : 60;
      const isPreview = payload.is_preview !== undefined ? Boolean(payload.is_preview) : true;
      updates.content_body = packLessonBody(bodyToPack, isPreview ? previewSec : 0);
    }

    const { data, error } = await supabaseAdmin
      .from('lessons')
      .update(updates)
      .eq('id', lessonId)
      .eq('course_id', courseId)
      .select()
      .single();

    if (error) {
      console.error('Lỗi cập nhật bài giảng:', error);
      throw new Error('Không thể cập nhật bài giảng: ' + error.message);
    }

    const { preview_duration_seconds: unpackedDuration, clean_body } = unpackLessonBody(data.content_body);

    return {
      ...data,
      content_body: clean_body,
      preview_duration_seconds: unpackedDuration,
    };
  },

  /**
   * Xóa bài học (Admin)
   */
  async deleteLesson(courseId, lessonId) {
    if (!courseId || !lessonId) {
      throw new Error('Vui lòng cung cấp ID khóa học và bài học.');
    }

    const { error } = await supabaseAdmin
      .from('lessons')
      .delete()
      .eq('id', lessonId)
      .eq('course_id', courseId);

    if (error) {
      console.error('Lỗi xóa bài giảng:', error);
      throw new Error('Không thể xóa bài giảng: ' + error.message);
    }

    return { success: true, message: 'Xóa bài giảng thành công.' };
  },
};
