/**
 * Trích xuất Video ID 11 ký tự từ bất kỳ định dạng link YouTube nào
 * Hỗ trợ:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://www.youtube.com/watch?feature=shared&v=VIDEO_ID&list=...
 * - https://youtu.be/VIDEO_ID?si=...
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - Mã iframe nhúng HTML
 * - Hoặc chuỗi Video ID 11 ký tự thuần túy
 */
export function extractYouTubeId(url) {
  if (!url) return '';
  const trimmed = url.trim();

  // 1. Nếu là 11 ký tự Video ID thuần túy
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // 2. Tìm theo các định dạng URL chuẩn của YouTube
  const regex = /(?:youtube(?:-nocookie)?\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(regex);
  if (match && match[1]) {
    return match[1];
  }

  // 3. Fallback tìm bất kỳ đoạn mã 11 ký tự sau v= hoặc embed/ hoặc shorts/ hoặc youtu.be/
  const fallback = trimmed.match(/(?:v=|embed\/|shorts\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (fallback && fallback[1]) {
    return fallback[1];
  }

  return '';
}

/**
 * Chuyển đổi mọi định dạng link YouTube thành link chuẩn embed cho <iframe>
 * Tránh hoàn toàn lỗi Lỗi cấu hình trình phát video (Lỗi 153) và lỗi kết nối
 */
export function toYouTubeEmbedUrl(url) {
  const videoId = extractYouTubeId(url);
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}`;
  }
  return url ? url.trim() : '';
}

/**
 * Chuyển đổi thành link embed giới hạn cứng thời lượng học thử (mặc định 60s)
 * Sử dụng controls=0 để ẩn hoàn toàn thanh điều khiển và thời lượng gốc của YouTube (4:13),
 * giao diện và thanh tua sẽ do Custom Player của CourseOnline kiểm soát (tối đa đúng số giây học thử).
 */
export function toYouTubePreviewEmbedUrl(url, maxSeconds = 60) {
  const videoId = extractYouTubeId(url);
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}?start=0&end=${maxSeconds}&controls=0&disablekb=1&fs=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&enablejsapi=1`;
  }
  return url ? url.trim() : '';
}

/**
 * Định dạng số giây thành chuỗi thời gian mm:ss (VD: 60 -> "1:00", 253 -> "4:13")
 */
export function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/**
 * Định dạng số giây thành văn bản thân thiện (VD: 60 -> "1 phút", 253 -> "4 phút 13 giây")
 */
export function formatDurationReadable(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s} giây`;
  if (s === 0) return `${m} phút`;
  return `${m} phút ${s} giây`;
}

/**
 * Đóng gói thời lượng học thử vào content_body an toàn
 */
export function packLessonBody(body, previewDurationSeconds) {
  const cleanBody = (body || '').replace(/<!--preview_duration:\d+-->\s*/g, '').trim();
  if (previewDurationSeconds && Number(previewDurationSeconds) > 0) {
    return `<!--preview_duration:${Number(previewDurationSeconds)}-->${cleanBody}`;
  }
  return cleanBody;
}

/**
 * Trích xuất thời lượng học thử từ content_body an toàn
 */
export function unpackLessonBody(body) {
  if (!body) return { preview_duration_seconds: 60, clean_body: '' };
  const match = body.match(/<!--preview_duration:(\d+)-->/);
  const preview_duration_seconds = match ? parseInt(match[1], 10) : 60;
  const clean_body = body.replace(/<!--preview_duration:\d+-->\s*/g, '').trim();
  return { preview_duration_seconds, clean_body };
}

/**
 * Chuẩn hóa link YouTube về dạng Watch URL sạch (https://www.youtube.com/watch?v=VIDEO_ID)
 * Giúp Admin dễ kiểm tra/mở trực tiếp trên tab trình duyệt mà không gặp Lỗi 153 của link /embed/
 */
export function toYouTubeWatchUrl(url) {
  const videoId = extractYouTubeId(url);
  if (videoId) {
    return `https://www.youtube.com/watch?v=${videoId}`;
  }
  return url ? url.trim() : '';
}
