import { supabaseAdmin } from '../config/supabase.js';

export const enrollmentService = {
  /**
   * Lấy danh sách khóa học mà học viên đã mua kèm tiến độ học tập (%)
   */
  async getMyCourses(userId) {
    if (!userId) {
      throw new Error('Vui lòng cung cấp ID người dùng.');
    }

    // 1. Lấy danh sách ghi danh (enrollments) của user
    const { data: enrollments, error: enrollErr } = await supabaseAdmin
      .from('enrollments')
      .select('id, enrolled_at, course_id, courses(*)')
      .eq('user_id', userId)
      .order('enrolled_at', { ascending: false });

    if (enrollErr) {
      console.error('Lỗi lấy danh sách khóa học đã mua:', enrollErr);
      throw new Error('Không thể tải danh sách khóa học của bạn.');
    }

    if (!enrollments || enrollments.length === 0) {
      return [];
    }

    // 2. Lấy toàn bộ tiến độ bài học của user (nếu bảng lesson_progress tồn tại)
    let progressMap = new Map();
    try {
      const { data: progressRows } = await supabaseAdmin
        .from('lesson_progress')
        .select('course_id, lesson_id, is_completed, last_watched_second, updated_at')
        .eq('user_id', userId);

      if (progressRows) {
        progressRows.forEach((row) => {
          if (!progressMap.has(row.course_id)) {
            progressMap.set(row.course_id, []);
          }
          progressMap.get(row.course_id).push(row);
        });
      }
    } catch (e) {
      // Bỏ qua nếu bảng chưa tồn tại
    }

    // 3. Lấy số lượng bài học của từng khóa học
    const courseIds = enrollments.map((e) => e.course_id).filter(Boolean);
    const { data: allLessons } = await supabaseAdmin
      .from('lessons')
      .select('id, course_id, title, sort_order')
      .in('course_id', courseIds)
      .order('sort_order', { ascending: true });

    const lessonsByCourse = new Map();
    (allLessons || []).forEach((l) => {
      if (!lessonsByCourse.has(l.course_id)) {
        lessonsByCourse.set(l.course_id, []);
      }
      lessonsByCourse.get(l.course_id).push(l);
    });

    // 4. Tính toán tiến độ cho từng khóa học
    const result = enrollments
      .map((enrollment) => {
        const course = enrollment.courses;
        if (!course) return null;

        const courseLessons = lessonsByCourse.get(course.id) || [];
        const totalLessons = courseLessons.length;

        const courseProgress = progressMap.get(course.id) || [];
        const completedLessonsCount = courseProgress.filter((p) => p.is_completed).length;

        const progressPercent =
          totalLessons > 0 ? Math.min(100, Math.round((completedLessonsCount / totalLessons) * 100)) : 0;

        // Xác định bài học tiếp theo cần học
        const completedIds = new Set(courseProgress.filter((p) => p.is_completed).map((p) => p.lesson_id));
        const nextLesson = courseLessons.find((l) => !completedIds.has(l.id)) || courseLessons[0] || null;

        return {
          enrollmentId: enrollment.id,
          enrolledAt: enrollment.enrolled_at,
          course: {
            ...course,
            totalLessons,
            completedLessonsCount,
            progressPercent,
            nextLesson,
          },
        };
      })
      .filter(Boolean);

    return result;
  },

  /**
   * Lấy chi tiết tiến độ học tập của một khóa học
   */
  async getCourseProgress(userId, courseId) {
    if (!userId || !courseId) {
      throw new Error('Vui lòng cung cấp ID người dùng và ID khóa học.');
    }

    // 1. Kiểm tra quyền sở hữu khóa học
    const { data: enrollment } = await supabaseAdmin
      .from('enrollments')
      .select('id, enrolled_at')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .maybeSingle();

    if (!enrollment) {
      throw new Error('Bạn chưa đăng ký hoặc chưa sở hữu khóa học này.');
    }

    // 2. Lấy danh sách bài học
    const { data: lessons, error: lessonErr } = await supabaseAdmin
      .from('lessons')
      .select('*')
      .eq('course_id', courseId)
      .order('sort_order', { ascending: true });

    if (lessonErr) {
      throw new Error('Không thể tải danh sách bài học của khóa.');
    }

    // 3. Lấy tiến độ các bài học
    let progressRows = [];
    try {
      const { data } = await supabaseAdmin
        .from('lesson_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('course_id', courseId);
      if (data) progressRows = data;
    } catch (e) {
      // Fallback
    }

    const progressByLesson = new Map();
    progressRows.forEach((p) => progressByLesson.set(p.lesson_id, p));

    const enrichedLessons = (lessons || []).map((l) => {
      const prog = progressByLesson.get(l.id);
      return {
        ...l,
        is_completed: prog ? Boolean(prog.is_completed) : false,
        last_watched_second: prog ? prog.last_watched_second : 0,
        completed_at: prog ? prog.completed_at : null,
      };
    });

    const totalLessons = enrichedLessons.length;
    const completedCount = enrichedLessons.filter((l) => l.is_completed).length;
    const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
    const nextLesson = enrichedLessons.find((l) => !l.is_completed) || enrichedLessons[0] || null;

    return {
      courseId,
      enrolledAt: enrollment.enrolled_at,
      totalLessons,
      completedCount,
      progressPercent,
      nextLesson,
      lessons: enrichedLessons,
    };
  },

  /**
   * Cập nhật tiến độ của một bài học (đánh dấu hoàn thành hoặc lưu giây đang xem)
   */
  async updateLessonProgress(userId, courseId, lessonId, { isCompleted, lastWatchedSecond }) {
    if (!userId || !courseId || !lessonId) {
      throw new Error('Thiếu thông tin cập nhật tiến độ bài học.');
    }

    // Kiểm tra enrollment
    const { data: enrollment } = await supabaseAdmin
      .from('enrollments')
      .select('id')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .maybeSingle();

    if (!enrollment) {
      throw new Error('Bạn không có quyền cập nhật tiến độ khóa học này.');
    }

    const now = new Date().toISOString();
    const payload = {
      user_id: userId,
      course_id: courseId,
      lesson_id: lessonId,
      last_watched_second: Math.max(0, Number(lastWatchedSecond) || 0),
      updated_at: now,
    };

    if (isCompleted !== undefined) {
      payload.is_completed = Boolean(isCompleted);
      if (payload.is_completed) {
        payload.completed_at = now;
      }
    }

    try {
      const { data, error } = await supabaseAdmin
        .from('lesson_progress')
        .upsert(payload, { onConflict: 'user_id,lesson_id' })
        .select()
        .single();

      if (error) {
        console.warn('Lỗi lưu lesson_progress (có thể bảng chưa có migration):', error.message);
        return { success: true, simulated: true, ...payload };
      }

      return { success: true, progress: data };
    } catch (err) {
      console.warn('Catch error lesson_progress:', err.message);
      return { success: true, simulated: true, ...payload };
    }
  },
};
