import axiosClient from './axiosClient.js';

export const courseApi = {
  // Lấy danh sách khóa học đang mở bán (published)
  async getAllCourses() {
    const res = await axiosClient.get('/courses');
    return res.data?.data || [];
  },

  // Lấy chi tiết khóa học kèm danh sách toàn bộ bài học theo Slug
  async getCourseBySlug(slug) {
    const res = await axiosClient.get(`/courses/${slug}`);
    return res.data?.data;
  },

  // Lấy thông tin khóa học theo ID
  async getCourseById(id) {
    const res = await axiosClient.get(`/courses/id/${id}`);
    return res.data?.data;
  },

  // Lấy bài học của khóa học (bảo mật link video theo quyền truy cập)
  async getLessonsByCourseId(courseId) {
    const res = await axiosClient.get(`/courses/${courseId}/lessons`);
    return res.data?.data || [];
  },
};
