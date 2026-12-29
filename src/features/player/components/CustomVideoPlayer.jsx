import useHlsPlayer from "../hooks/useHlsPlayer";
import VideoControls from "./VideoControls";

export const CustomVideoPlayer = ({
  m3u8Url,
  poster,
  onNextEpisode,
  isLastEpisode,
  togglePiP,
  onFatalError,
  isTheaterMode = false,
  onToggleTheater,
}) => {
  // Lấy toàn bộ logic điều khiển và phát video HLS từ custom hook
  const videoProps = useHlsPlayer(m3u8Url, { onFatalError });

  // Phân rã các thuộc tính để code ngắn gọn, dễ đọc hơn
  const {
    containerRef,
    videoRef,
    isPlaying,
    hasStarted,
    isAutoSkip,
    setShowControls,
    handleMouseMove,
    handleLoadedMetadata,
    handleTimeUpdate,
    handlePlayEvent,
    handlePlayingEvent,
    handlePauseEvent,
    handleVideoClick,
    toggleAutoSkip,
  } = videoProps;

  // Xử lý ẩn thanh điều khiển khi chuột rời khỏi khung hình lúc video đang chạy
  const handleMouseLeave = () => {
    if (isPlaying) {
      setShowControls(false);
    }
  };

  return (
    /* Khung chứa toàn bộ player (giữ tỷ lệ 16:9 ở chế độ thường, full container ở chế độ Rạp phim) */
    <div
      ref={containerRef}
      className={
        isTheaterMode
          ? "position-relative w-100 h-100 bg-black overflow-hidden"
          : "position-relative w-100 bg-black overflow-hidden rounded shadow-lg ratio ratio-16x9"
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Thẻ video chính */}
      <video
        ref={videoRef}
        playsInline
        className={`w-100 h-100 ${hasStarted ? "object-fit-contain" : "object-fit-cover"}`}
        poster={hasStarted ? undefined : poster}
        onClick={handleVideoClick}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlay={handlePlayEvent}
        onPlaying={handlePlayingEvent}
        onPause={handlePauseEvent}
      />

      {/* Giao diện thanh điều khiển (nút bấm, thanh tua, âm lượng,...) */}
      <VideoControls
        {...videoProps}
        isAutoSkip={isAutoSkip}
        toggleAutoSkip={toggleAutoSkip}
        onNextEpisode={onNextEpisode}
        isLastEpisode={isLastEpisode}
        onTogglePiP={togglePiP}
        isTheaterMode={isTheaterMode}
        onToggleTheater={onToggleTheater}
      />
    </div>
  );
};

export default CustomVideoPlayer;
