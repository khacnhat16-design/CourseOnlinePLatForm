/**
 * Trích xuất YouTube Video ID (11 ký tự) từ URL bất kỳ
 */
export function extractYouTubeId(url) {
  if (!url) return '';
  const trimmed = url.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  const regex = /(?:youtube(?:-nocookie)?\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(regex);
  if (match && match[1]) {
    return match[1];
  }

  const fallback = trimmed.match(/(?:v=|embed\/|shorts\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (fallback && fallback[1]) {
    return fallback[1];
  }

  return '';
}

/**
 * Chuyển đổi thành link embed chuẩn cho iframe
 */
export function toYouTubeEmbedUrl(url) {
  const id = extractYouTubeId(url);
  if (id) {
    return `https://www.youtube.com/embed/${id}`;
  }
  return url ? url.trim() : '';
}

/**
 * Chuyển đổi thành link embed giới hạn cứng thời lượng học thử (mặc định 60s)
 * Sử dụng controls=0 để ẩn hoàn toàn thanh điều khiển và thời lượng gốc của YouTube (4:13),
 * giao diện và thanh tua sẽ do Custom Player của CourseOnline kiểm soát (tối đa đúng số giây học thử).
 */
export function toYouTubePreviewEmbedUrl(url, maxSeconds = 60) {
  const id = extractYouTubeId(url);
  if (id) {
    return `https://www.youtube.com/embed/${id}?start=0&end=${maxSeconds}&controls=0&disablekb=1&fs=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&enablejsapi=1`;
  }
  return url ? url.trim() : '';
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
 * Chuyển đổi thành link watch chuẩn để mở trên tab mới
 */
export function toYouTubeWatchUrl(url) {
  const id = extractYouTubeId(url);
  if (id) {
    return `https://www.youtube.com/watch?v=${id}`;
  }
  return url ? url.trim() : '';
}
