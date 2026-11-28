import axiosClient from './axiosClient.js';

export const enrollmentApi = {
  /**
   * Lấy danh sách khóa học người dùng đã mua kèm tiến độ học tập (%)
   */
  async getMyCourses() {
    const res = await axiosClient.get('/enrollments/my-courses');
    return res.data?.data || [];
  },

  /**
   * Lấy chi tiết tiến độ học tập của một khóa học
   */
  async getCourseProgress(courseId) {
    const res = await axiosClient.get(`/enrollments/courses/${courseId}/progress`);
    return res.data?.data;
  },

  /**
   * Cập nhật tiến độ của một bài học (đánh dấu hoàn thành, giây đã xem)
   */
  async updateLessonProgress(courseId, lessonId, data) {
    const res = await axiosClient.post(
      `/enrollments/courses/${courseId}/lessons/${lessonId}/progress`,
      data
    );
    return res.data?.data;
  },
};
