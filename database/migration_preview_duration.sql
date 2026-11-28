-- ==============================================================================
-- Migration: Add preview_duration_seconds to lessons table
-- CourseOnline Platform
-- ==============================================================================

-- 1. Thêm cột preview_duration_seconds vào bảng lessons nếu chưa có
ALTER TABLE public.lessons
ADD COLUMN IF NOT EXISTS preview_duration_seconds INTEGER NOT NULL DEFAULT 60 CHECK (preview_duration_seconds > 0);

-- 2. Đặt giá trị mặc định 60 giây (1 phút) cho các bài học đã bật is_preview
UPDATE public.lessons
SET preview_duration_seconds = 60
WHERE is_preview = TRUE AND (preview_duration_seconds IS NULL OR preview_duration_seconds = 0);

COMMENT ON COLUMN public.lessons.preview_duration_seconds IS 'Thời lượng xem thử tối đa tính bằng giây dành cho học viên chưa mua khóa học (mặc định 60s).';
