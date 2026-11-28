import { useState, useEffect, useRef } from 'react';
import {
  extractYouTubeId,
  formatDuration,
  formatDurationReadable,
  toYouTubeWatchUrl,
} from '../../utils/youtubeHelper.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

/**
 * Trình phát video chuyên dụng cho CourseOnline:
 * 1. Với học viên đã mua khóa học (isEnrolled = true):
 *    - Phát trọn vẹn toàn bộ video thời lượng gốc (VD: 4 phút 13 giây)
 *    - Đầy đủ tính năng điều khiển YouTube, fullscreen, HD, link xem trên YouTube.
 * 2. Với học viên chưa mua (isEnrolled = false):
 *    - Khóa cứng thanh thời lượng đúng số giây học thử (mặc định 60 giây / 1 phút).
 *    - Ẩn hoàn toàn thanh điều khiển và thời lượng gốc của YouTube (controls=0).
 *    - Thanh tua chỉ hiển thị từ 0:00 đến 1:00 (hoặc previewDuration), học viên KHÔNG THỂ tua quá giới hạn.
 *    - Khi hết thời gian học thử, tự động dừng và khóa màn hình yêu cầu mua khóa học.
 */
export default function PreviewVideoPlayer({
  url,
  previewDuration = 60,
  fullDuration = 600,
  lessonTitle = '',
  coursePrice = 0,
  isEnrolled = false,
  courseId,
  lessonId,
  onBuyNow,
}) {
  const videoId = extractYouTubeId(url);
  const iframeRef = useRef(null);
  const playerInstanceRef = useRef(null);
  const timerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const hideControlsTimerRef = useRef(null);

  // Khóa cứng trạng thái đã xem hết nếu đã lưu
  const storageKey = courseId && lessonId ? `preview_locked_${courseId}_${lessonId}` : null;

  useEffect(() => {
    if (isEnrolled || !storageKey) {
      setIsExpired(false);
      return;
    }
    try {
      const locked = localStorage.getItem(storageKey);
      if (locked === 'true') {
        setIsExpired(true);
        setCurrentTime(previewDuration);
      } else {
        setIsExpired(false);
        setCurrentTime(0);
      }
    } catch {
      setIsExpired(false);
    }
  }, [storageKey, isEnrolled, previewDuration]);

  // Nạp YouTube IFrame API nếu chưa có
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }
    }
  }, []);

  // Khởi tạo Player qua YouTube API hoặc postMessage
  useEffect(() => {
    if (isEnrolled || !videoId || isExpired) return;

    let checkInterval = null;

    const initPlayer = () => {
      if (window.YT && window.YT.Player && iframeRef.current) {
        try {
          playerInstanceRef.current = new window.YT.Player(iframeRef.current, {
            events: {
              onReady: () => {
                setIsReady(true);
              },
              onStateChange: (event) => {
                // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
                if (event.data === 1) {
                  setIsPlaying(true);
                } else if (event.data === 2) {
                  setIsPlaying(false);
                } else if (event.data === 0) {
                  setIsPlaying(false);
                  handleExpire();
                }
              },
            },
          });
          if (checkInterval) clearInterval(checkInterval);
        } catch {
          // Bỏ qua lỗi khởi tạo lại nếu iframe đã có instance
        }
      }
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      checkInterval = setInterval(() => {
        if (window.YT && window.YT.Player) {
          initPlayer();
        }
      }, 300);
    }

    return () => {
      if (checkInterval) clearInterval(checkInterval);
    };
  }, [videoId, isEnrolled, isExpired]);

  // Quản lý đồng hồ đo thời gian và chặn cứng không cho vượt quá previewDuration
  useEffect(() => {
    if (isEnrolled || isExpired) return;

    if (isPlaying) {
      timerRef.current = setInterval(() => {
        // Lấy thời gian từ player nếu có
        let actualTime = null;
        if (playerInstanceRef.current && typeof playerInstanceRef.current.getCurrentTime === 'function') {
          try {
            actualTime = playerInstanceRef.current.getCurrentTime();
          } catch {}
        }

        setCurrentTime((prev) => {
          const nextTime = actualTime !== null && actualTime > 0 ? actualTime : prev + 0.25;
          if (nextTime >= previewDuration) {
            handleExpire();
            return previewDuration;
          }
          return nextTime;
        });
      }, 250);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, isEnrolled, isExpired, previewDuration]);

  // Bắt tin nhắn postMessage từ iframe YouTube
  useEffect(() => {
    if (isEnrolled || isExpired) return;

    const handleMessage = (e) => {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (data?.event === 'infoDelivery' && data?.info) {
          if (typeof data.info.currentTime === 'number') {
            const time = data.info.currentTime;
            if (time >= previewDuration) {
              handleExpire();
            } else {
              setCurrentTime(time);
            }
          }
          if (typeof data.info.playerState === 'number') {
            if (data.info.playerState === 1) setIsPlaying(true);
            if (data.info.playerState === 2) setIsPlaying(false);
            if (data.info.playerState === 0) handleExpire();
          }
        }
      } catch {}
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isEnrolled, isExpired, previewDuration]);

  const handleExpire = () => {
    setIsPlaying(false);
    setIsExpired(true);
    setCurrentTime(previewDuration);

    if (playerInstanceRef.current && typeof playerInstanceRef.current.pauseVideo === 'function') {
      try {
        playerInstanceRef.current.pauseVideo();
      } catch {}
    } else if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }),
        '*'
      );
    }

    if (storageKey) {
      try {
        localStorage.setItem(storageKey, 'true');
      } catch {}
    }
  };

  const handleReplayPreview = () => {
    setIsExpired(false);
    setCurrentTime(0);
    setIsPlaying(true);

    if (playerInstanceRef.current && typeof playerInstanceRef.current.seekTo === 'function') {
      try {
        playerInstanceRef.current.seekTo(0, true);
        playerInstanceRef.current.playVideo();
      } catch {}
    } else if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [0, true] }),
        '*'
      );
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
        '*'
      );
    }
  };

  const togglePlayPause = () => {
    if (isExpired) return;

    if (isPlaying) {
      setIsPlaying(false);
      if (playerInstanceRef.current && typeof playerInstanceRef.current.pauseVideo === 'function') {
        try {
          playerInstanceRef.current.pauseVideo();
        } catch {}
      } else if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }),
          '*'
        );
      }
    } else {
      setIsPlaying(true);
      if (playerInstanceRef.current && typeof playerInstanceRef.current.playVideo === 'function') {
        try {
          playerInstanceRef.current.playVideo();
        } catch {}
      } else if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          '*'
        );
      }
    }
  };

  const handleSeek = (seconds) => {
    if (isExpired) return;
    // Chặn cứng: không bao giờ cho tua quá previewDuration
    const safeTarget = Math.max(0, Math.min(seconds, previewDuration));
    setCurrentTime(safeTarget);

    if (playerInstanceRef.current && typeof playerInstanceRef.current.seekTo === 'function') {
      try {
        playerInstanceRef.current.seekTo(safeTarget, true);
      } catch {}
    } else if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [safeTarget, true] }),
        '*'
      );
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (playerInstanceRef.current) {
      try {
        if (nextMuted) playerInstanceRef.current.mute();
        else playerInstanceRef.current.unMute();
      } catch {}
    } else if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: nextMuted ? 'mute' : 'unMute', args: [] }),
        '*'
      );
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
    if (isPlaying) {
      hideControlsTimerRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  };

  // ================= 1. CHẾ ĐỘ ĐÃ MUA KHÓA HỌC: FULL PLAYER =================
  if (isEnrolled) {
    return (
      <div className="flex flex-col gap-3">
        <div className="aspect-video bg-navy rounded-xl overflow-hidden shadow-lg border border-border relative">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&rel=0&modestbranding=1`}
            title={lessonTitle}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          ></iframe>
        </div>
        <div className="flex items-center justify-between text-body-sm text-secondary-text px-1">
          <span className="flex items-center gap-1.5 text-success font-semibold">
            <span className="material-symbols-outlined text-[18px]">verified</span>
            <span>Đã mở khóa trọn vẹn toàn bộ video ({formatDurationReadable(fullDuration)})</span>
          </span>
          {url && (
            <a
              href={toYouTubeWatchUrl(url)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
              title="Mở xem trên YouTube"
            >
              <span className="material-symbols-outlined text-[16px]">open_in_new</span>
              <span>Mở xem trên YouTube</span>
            </a>
          )}
        </div>
      </div>
    );
  }

  // ================= 2. CHẾ ĐỘ CHƯA MUA: HỌC THỬ (GIỚI HẠN CỨNG 1 PHÚT) =================
  const progressPercent = previewDuration > 0 ? (currentTime / previewDuration) * 100 : 0;
  const timeLeft = Math.max(0, Math.ceil(previewDuration - currentTime));

  return (
    <div className="flex flex-col gap-3">
      {/* Khung video học thử bảo mật */}
      <div
        className="aspect-video bg-black rounded-xl overflow-hidden shadow-xl border border-primary/30 relative select-none group"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => isPlaying && setShowControls(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {isExpired ? (
          /* Màn hình khóa khi hết thời gian học thử */
          <div className="absolute inset-0 z-30 bg-navy/95 backdrop-blur-sm p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-5 text-white animate-fadeIn">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-error/20 border-2 border-error text-error flex items-center justify-center shadow-lg animate-pulse">
              <span className="material-symbols-outlined text-[36px] sm:text-[44px]">lock</span>
            </div>

            <div className="max-w-lg flex flex-col gap-2">
              <h4 className="font-headline text-headline-sm sm:text-headline-md font-bold text-white">
                Đã hết thời gian học thử ({formatDurationReadable(previewDuration)})
              </h4>
              <p className="text-body-sm sm:text-body-md text-slate-300 leading-relaxed">
                Bạn đã trải nghiệm trọn vẹn {formatDurationReadable(previewDuration)} xem thử của bài giảng này. Để tiếp tục học và mở khóa toàn bộ nội dung video ({formatDurationReadable(fullDuration)}), vui lòng mua khóa học.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onBuyNow}
                className="px-6 py-3 rounded-lg bg-primary hover:bg-primary-hover text-white font-label text-label-lg font-bold shadow-lg shadow-primary/30 flex items-center gap-2 cursor-pointer transition-transform hover:scale-105 active:scale-95"
              >
                <span className="material-symbols-outlined text-[20px]">shopping_cart_checkout</span>
                <span>Mua khóa học ngay – {formatCurrency(coursePrice)}</span>
              </button>

              <button
                type="button"
                onClick={handleReplayPreview}
                className="px-4 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white font-label text-body-sm font-semibold border border-white/20 flex items-center gap-1.5 cursor-pointer transition-colors"
                title={`Xem lại ${formatDurationReadable(previewDuration)} học thử từ đầu`}
              >
                <span className="material-symbols-outlined text-[18px]">replay</span>
                <span>Xem lại {previewDuration}s</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Iframe YouTube với controls=0 để ẩn thanh thời lượng gốc 4:13 của YouTube */}
            <iframe
              ref={iframeRef}
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&controls=0&disablekb=1&fs=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(
                typeof window !== 'undefined' ? window.location.origin : ''
              )}`}
              title={lessonTitle}
              className="w-full h-full border-0 pointer-events-none"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            ></iframe>

            {/* Shield bấm Play / Pause che trên video để chặn click link ngoài của YouTube */}
            <div
              className="absolute inset-0 z-10 cursor-pointer flex items-center justify-center"
              onClick={togglePlayPause}
            >
              {!isPlaying && (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary/90 text-white flex items-center justify-center shadow-2xl hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-[40px] sm:text-[48px] ml-1">play_arrow</span>
                </div>
              )}
            </div>

            {/* Thanh thông tin trên cùng (Badge học thử & đếm ngược) */}
            <div
              className={`absolute top-0 inset-x-0 z-20 p-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between transition-opacity duration-300 ${
                showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-warning text-navy font-bold text-[12px] flex items-center gap-1 shadow-sm">
                  <span className="material-symbols-outlined text-[15px]">timer</span>
                  <span>Bản xem thử ({formatDurationReadable(previewDuration)})</span>
                </span>
                <span className="text-white text-body-sm font-semibold line-clamp-1 max-w-[200px] sm:max-w-md drop-shadow">
                  {lessonTitle}
                </span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white font-mono text-body-sm font-bold shadow-sm">
                <span className="text-warning text-[12px]">Còn lại:</span>
                <span className="text-warning-light">{timeLeft}s</span>
              </div>
            </div>

            {/* Thanh điều khiển video riêng của CourseOnline (Khóa cứng đúng previewDuration) */}
            <div
              className={`absolute bottom-0 inset-x-0 z-20 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/75 to-transparent flex flex-col gap-2 transition-opacity duration-300 ${
                showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {/* Thanh tua thời gian chỉ dài đúng previewDuration (VD: 0 -> 60s) */}
              <div className="relative w-full flex items-center group/slider">
                <input
                  type="range"
                  min="0"
                  max={previewDuration}
                  step="0.5"
                  value={Math.min(currentTime, previewDuration)}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="w-full h-1.5 sm:h-2 bg-white/30 rounded-lg appearance-none cursor-pointer focus:outline-none accent-primary hover:h-2.5 transition-all"
                  style={{
                    background: `linear-gradient(to right, #2563eb 0%, #2563eb ${progressPercent}%, rgba(255,255,255,0.3) ${progressPercent}%, rgba(255,255,255,0.3) 100%)`,
                  }}
                  title={`Tua trong khoảng 0:00 đến ${formatDuration(previewDuration)}`}
                />
              </div>

              {/* Các nút bấm điều khiển & hiển thị thời gian học thử */}
              <div className="flex items-center justify-between text-white text-body-sm">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer text-white"
                    title={isPlaying ? 'Tạm dừng (Pause)' : 'Phát tiếp (Play)'}
                  >
                    <span className="material-symbols-outlined text-[24px]">
                      {isPlaying ? 'pause' : 'play_arrow'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer text-white"
                    title={isMuted ? 'Bật âm thanh' : 'Tắt tiếng'}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {isMuted ? 'volume_off' : 'volume_up'}
                    </span>
                  </button>

                  {/* Hiển thị thời gian: KHÓA CỨNG ở previewDuration, KHÔNG HIỂN THỊ 4:13 */}
                  <div className="font-mono text-[13px] font-semibold tracking-wide text-slate-200">
                    <span className="text-white">{formatDuration(currentTime)}</span>
                    <span className="text-slate-400 mx-1">/</span>
                    <span className="text-warning-light">{formatDuration(previewDuration)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-300 hidden sm:inline">
                    (Video đầy đủ {formatDurationReadable(fullDuration)} cần mua khóa học)
                  </span>
                  <button
                    type="button"
                    onClick={onBuyNow}
                    className="px-3 py-1 rounded bg-primary hover:bg-primary-hover text-white text-[12px] font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    Mua full video
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Chú thích an toàn dưới video */}
      <div className="flex items-center justify-between text-body-sm text-secondary-text px-1">
        <span className="flex items-center gap-1.5 text-warning font-semibold">
          <span className="material-symbols-outlined text-[16px]">lock_clock</span>
          <span>Bản học thử được bảo vệ: giới hạn cứng đúng {formatDurationReadable(previewDuration)}.</span>
        </span>
        <button
          type="button"
          onClick={onBuyNow}
          className="text-primary hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <span>Mở khóa toàn bộ {formatDurationReadable(fullDuration)}</span>
          <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
        </button>
      </div>
    </div>
  );
}
