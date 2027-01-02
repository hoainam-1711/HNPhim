import { memo, useCallback, useMemo, useRef, useState } from "react";
import formatTime from "@/core/utils/time";

/**
 * VideoTimeline:
 * Quản lý hiển thị thời gian hiện tại / tổng thời lượng, thanh trượt tiến trình phát
 * và tooltip mốc thời gian khi rê chuột hoặc chạm/kéo.
 * Dùng chung một phép tính tọa độ cho cả hover preview và click/drag seek để mốc thời gian
 * hiển thị khớp tuyệt đối với vị trí tua (tránh sai lệch do bán kính thumb của input range).
 */
export const VideoTimeline = memo(function VideoTimeline({
  currentTime = 0,
  duration = 0,
  onSliderChange,
}) {
  const timelineRef = useRef(null);
  const isScrubbingRef = useRef(false);
  const [preview, setPreview] = useState({
    visible: false,
    time: 0,
    percent: 0,
  });

  const currentTimeFormat = useMemo(
    () => formatTime(currentTime),
    [currentTime],
  );
  const durationFormat = useMemo(() => formatTime(duration), [duration]);
  const previewTimeFormat = useMemo(
    () => formatTime(preview.time),
    [preview.time],
  );

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const getPositionFromClientX = useCallback(
    (clientX) => {
      const el = timelineRef.current;
      if (!el || duration <= 0) return null;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return null;

      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      return {
        time: ratio * duration,
        percent: ratio * 100,
      };
    },
    [duration],
  );

  const hidePreview = useCallback(() => {
    setPreview((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const seekToTime = useCallback(
    (nextTime) => {
      onSliderChange?.({ target: { value: String(nextTime) } });
    },
    [onSliderChange],
  );

  const handlePointerDown = useCallback(
    (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const pos = getPositionFromClientX(e.clientX);
      if (!pos) return;

      isScrubbingRef.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setPreview({ visible: true, time: pos.time, percent: pos.percent });
      seekToTime(pos.time);
    },
    [getPositionFromClientX, seekToTime],
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (e.pointerType !== "mouse" && !isScrubbingRef.current) return;

      const pos = getPositionFromClientX(e.clientX);
      if (!pos) return;

      setPreview({ visible: true, time: pos.time, percent: pos.percent });
      if (isScrubbingRef.current) {
        seekToTime(pos.time);
      }
    },
    [getPositionFromClientX, seekToTime],
  );

  const handlePointerEnd = useCallback(
    (e) => {
      if (isScrubbingRef.current) {
        isScrubbingRef.current = false;
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }

      if (e.pointerType !== "mouse") {
        hidePreview();
      }
    },
    [hidePreview],
  );

  const handlePointerLeave = useCallback(() => {
    if (!isScrubbingRef.current) {
      hidePreview();
    }
  }, [hidePreview]);

  return (
    <>
      {/* Thời gian phát */}
      <span className="video-time">
        <span className="video-time-current">{currentTimeFormat}</span>
        <span className="video-time-separator">/</span>
        <span>{durationFormat}</span>
      </span>

      {/* Thanh tiến trình (Timeline slider) */}
      <div
        ref={timelineRef}
        className="video-timeline"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerLeave}
      >
        {preview.visible && duration > 0 && (
          <div
            className="video-timeline-tooltip"
            style={{ "--hover-percent": `${preview.percent}%` }}
            aria-hidden="true"
          >
            {previewTimeFormat}
          </div>
        )}

        <div className="video-timeline-track" aria-hidden="true">
          <div
            className="video-timeline-played"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div
          className="video-timeline-thumb"
          style={{ left: `${progressPercent}%` }}
          aria-hidden="true"
        />

        {/* Input range ẩn giữ nguyên hỗ trợ bàn phím (Tab / Arrow) và screen reader */}
        <input
          type="range"
          className="video-progress"
          aria-label="Tiến trình phát video"
          min={0}
          max={duration || 100}
          step="any"
          value={currentTime}
          onChange={onSliderChange}
        />
      </div>
    </>
  );
});

export default VideoTimeline;
