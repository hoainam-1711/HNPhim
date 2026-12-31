import { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import useKeyboardShortcuts from "./useKeyboardShortcuts";
import useAutoSkip from "./useAutoSkip";
import { CONTROLS_HIDE_TIMEOUT } from "../utils/playerConstants";
import { AdFilterPlaylistLoader } from "../utils/hlsPlaylistFilter";

/**
 * useHlsPlayer
 * Quản lý vòng đời luồng phát HLS (hls.js), phần tử video HTML5, các chế độ Fullscreen, PiP,
 * âm lượng, tốc độ phát và cơ chế cleanup an toàn chống memory leak khi unmount hoặc đổi nguồn.
 */
export const useHlsPlayer = (m3u8Url, { onFatalError } = {}) => {
  // 1. REFS
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const prevVolumeRef = useRef(1);
  const playPromiseRef = useRef(null);
  const shouldPlayRef = useRef(false);
  const onFatalErrorRef = useRef(onFatalError);
  const playbackRateRef = useRef(1);
  const currentQualityRef = useRef(-1);
  const lastSessionRef = useRef(null);

  useEffect(() => {
    onFatalErrorRef.current = onFatalError;
  }, [onFatalError]);

  // 2. STATES
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [qualities, setQualities] = useState([]);
  const [currentQuality, setCurrentQuality] = useState(-1);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPiP, setIsPiP] = useState(false);

  // 3. SAFE PLAY / PAUSE HELPERS (Tránh AbortError: play() interrupted by pause())
  const safePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    shouldPlayRef.current = true;

    // Nếu đã có một yêu cầu play() đang chờ xử lý, không gọi chồng lên
    if (playPromiseRef.current) return;

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromiseRef.current = playPromise;
      playPromise
        .then(() => {
          if (playPromiseRef.current === playPromise) {
            playPromiseRef.current = null;
          }
          // Nếu người dùng đã yêu cầu tạm dừng trong lúc play() đang chờ resolve
          if (!shouldPlayRef.current && videoRef.current && !videoRef.current.paused) {
            videoRef.current.pause();
          }
        })
        .catch((error) => {
          if (playPromiseRef.current === playPromise) {
            playPromiseRef.current = null;
          }
          // Bỏ qua AbortError khi play() bị ngắt bởi pause()/đổi nguồn
          if (error.name === "AbortError") {
            return;
          }
          // Trình duyệt chặn autoplay (đặc biệt trên mobile) -> đồng bộ lại UI
          if (error.name === "NotAllowedError") {
            shouldPlayRef.current = false;
            setIsPlaying(false);
            return;
          }
          console.warn("Lỗi phát video:", error);
        });
    }
  }, []);

  const safePause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    shouldPlayRef.current = false;

    // Nếu play() đang pending, để nhánh .then() của safePlay tự gọi pause() an toàn
    if (playPromiseRef.current) {
      return;
    }

    if (!video.paused) {
      video.pause();
    }
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || !shouldPlayRef.current) {
      safePlay();
    } else {
      safePause();
    }
  }, [safePlay, safePause]);

  // 4. SUB-HOOKS
  // Quản lý bật/tắt lọc quảng cáo chèn ngang trong playlist HLS (hlsPlaylistFilter)
  const { isAutoSkip, toggleAutoSkip } = useAutoSkip();

  // Đồng bộ tốc độ phát & chất lượng vào ref để khôi phục khi reload HLS do đổi Auto Skip
  useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    currentQualityRef.current = currentQuality;
  }, [currentQuality]);

  // Lắng nghe phím tắt điều khiển bàn phím
  useKeyboardShortcuts({
    videoRef,
    containerRef,
    setVolume,
    setIsMuted,
    togglePlay,
  });

  // 5. EFFECTS
  // Khởi tạo & Dọn dẹp HLS instance
  useEffect(() => {
    const video = videoRef.current;
    if (!m3u8Url || !video) return;

    let hls = null;
    let shouldResumeAfterRecovery = false;
    let pendingRecoverySeek = null;
    let mediaErrorCount = 0;
    let lastMediaErrorTime = 0;
    let networkRetryCount = 0;
    const MAX_NETWORK_RETRIES = 3;
    const MAX_MEDIA_RETRIES = 5;
    const MEDIA_RECOVERY_RESET_MS = 8000;

    const prevSession = lastSessionRef.current;
    lastSessionRef.current = null;
    const isSameSourceReload = Boolean(
      prevSession && prevSession.url === m3u8Url,
    );
    const resumeTime =
      isSameSourceReload && prevSession.currentTime > 0
        ? prevSession.currentTime
        : -1;
    const shouldResumePlay = isSameSourceReload ? prevSession.wasPlaying : true;
    const restoredPlaybackRate = isSameSourceReload
      ? prevSession.playbackRate
      : 1;
    const restoredQuality = isSameSourceReload ? prevSession.quality : -1;

    if (!isSameSourceReload) {
      setHasStarted(false);
    }
    setIsPlaying(false);
    playPromiseRef.current = null;
    shouldPlayRef.current = false;

    const handleNativeLoadedMetadata = () => {
      if (isSameSourceReload && resumeTime > 0) {
        video.currentTime = resumeTime;
      }
      video.playbackRate = restoredPlaybackRate;
      if (shouldResumePlay) {
        safePlay();
      }
    };

    const handleNativeError = () => {
      onFatalErrorRef.current?.({
        type: "NATIVE_HLS_ERROR",
        fatal: true,
      });
    };

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        ...(isAutoSkip ? { pLoader: AdFilterPlaylistLoader } : {}),
        ...(resumeTime > 0 ? { startPosition: resumeTime } : {}),
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        backBufferLength: 30,
        maxBufferHole: 0.5,
        nudgeOffset: 0.2,
        nudgeMaxRetry: 10,
        fragLoadingMaxRetry: 6,
        fragLoadingRetryDelay: 1000,
        manifestLoadingMaxRetry: 4,
        levelLoadingMaxRetry: 4,
      });

      hlsRef.current = hls;
      hls.loadSource(m3u8Url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MEDIA_ATTACHED, () => {
        if (pendingRecoverySeek !== null) {
          const seekTarget = pendingRecoverySeek;
          pendingRecoverySeek = null;
          hls.startLoad(seekTarget);
        }
      });

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        setQualities(
          data.levels.map((level, index) => ({
            id: index,
            height: level.height,
            bitrate: level.bitrate,
          })),
        );

        if (isSameSourceReload) {
          if (
            restoredQuality >= 0 &&
            restoredQuality < data.levels.length
          ) {
            hls.currentLevel = restoredQuality;
            setCurrentQuality(restoredQuality);
          }
          video.playbackRate = restoredPlaybackRate;
        }

        if (shouldResumePlay) {
          safePlay();
        }
      });

      hls.on(Hls.Events.FRAG_LOADED, () => {
        networkRetryCount = 0;
      });

      hls.on(Hls.Events.FRAG_BUFFERED, () => {
        if (
          mediaErrorCount > 0 &&
          performance.now() - lastMediaErrorTime > MEDIA_RECOVERY_RESET_MS
        ) {
          mediaErrorCount = 0;
        }
        if (shouldResumeAfterRecovery) {
          shouldResumeAfterRecovery = false;
          safePlay();
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!data.fatal) return;

        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            if (networkRetryCount < MAX_NETWORK_RETRIES) {
              networkRetryCount += 1;
              hls.startLoad();
            } else {
              hls.destroy();
              onFatalErrorRef.current?.(data);
            }
            break;

          case Hls.ErrorTypes.MEDIA_ERROR: {
            const now = performance.now();
            const wasPlaying = shouldPlayRef.current || !video.paused;

            if (now - lastMediaErrorTime > MEDIA_RECOVERY_RESET_MS) {
              mediaErrorCount = 0;
            }
            lastMediaErrorTime = now;
            mediaErrorCount += 1;
            shouldResumeAfterRecovery = wasPlaying;

            if (mediaErrorCount === 1) {
              hls.recoverMediaError();
            } else if (mediaErrorCount === 2) {
              hls.swapAudioCodec();
              hls.recoverMediaError();
            } else if (mediaErrorCount <= MAX_MEDIA_RETRIES) {
              // Bỏ qua phân đoạn (.ts) bị lỗi codec/discontinuity để tránh vòng lặp crash
              const frag = data.frag;
              const baseTime =
                frag &&
                Number.isFinite(frag.start) &&
                Number.isFinite(frag.duration)
                  ? frag.start + frag.duration + 0.15
                  : (video.currentTime || 0) + (mediaErrorCount - 1) * 2;

              const hasValidDuration =
                Number.isFinite(video.duration) && video.duration > 0;
              pendingRecoverySeek = hasValidDuration
                ? Math.min(baseTime, Math.max(0, video.duration - 0.5))
                : baseTime;

              hls.recoverMediaError();
            } else {
              hls.destroy();
              onFatalErrorRef.current?.(data);
            }
            break;
          }

          default:
            hls.destroy();
            onFatalErrorRef.current?.(data);
            break;
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Hỗ trợ Safari native HLS
      video.src = m3u8Url;
      video.addEventListener("loadedmetadata", handleNativeLoadedMetadata, {
        once: true,
      });
      video.addEventListener("error", handleNativeError);
    }

    // Cleanup khi đổi m3u8Url, đổi isAutoSkip hoặc unmount
    return () => {
      lastSessionRef.current = {
        url: m3u8Url,
        currentTime: Number.isFinite(video.currentTime) ? video.currentTime : 0,
        wasPlaying: shouldPlayRef.current || !video.paused,
        playbackRate: playbackRateRef.current,
        quality: currentQualityRef.current,
      };

      shouldPlayRef.current = false;
      playPromiseRef.current = null;
      video.removeEventListener("loadedmetadata", handleNativeLoadedMetadata);
      video.removeEventListener("error", handleNativeError);

      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (video) {
        video.removeAttribute("src");
        video.load();
      }
      setQualities([]);
      setCurrentQuality(-1);
      setIsPlaying(false);
    };
  }, [m3u8Url, isAutoSkip, safePlay]);

  // Reset playbackRate khi đổi video/m3u8Url
  useEffect(() => {
    setPlaybackRate(1);
    if (videoRef.current) {
      videoRef.current.playbackRate = 1;
    }
  }, [m3u8Url]);

  // Dọn dẹp timeout controls khi unmount
  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, []);

  // Lắng nghe sự kiện Fullscreen change
  useEffect(() => {
    const handleFullscreen = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreen);
  }, []);

  // Lắng nghe sự kiện PiP change
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleEnterPiP = () => setIsPiP(true);
    const handleLeavePiP = () => setIsPiP(false);

    video.addEventListener("enterpictureinpicture", handleEnterPiP);
    video.addEventListener("leavepictureinpicture", handleLeavePiP);

    return () => {
      video.removeEventListener("enterpictureinpicture", handleEnterPiP);
      video.removeEventListener("leavepictureinpicture", handleLeavePiP);
    };
  }, []);

  // 6. HANDLERS
  const scheduleControlsHide = useCallback(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, CONTROLS_HIDE_TIMEOUT);
  }, [isPlaying]);

  const handleVideoClick = useCallback(() => {
    setShowControls(true);
    scheduleControlsHide();
  }, [scheduleControlsHide]);

  const dismissControls = useCallback(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) setShowControls(false);
  }, [isPlaying]);

  const handleSeek = useCallback((seconds) => {
    if (videoRef.current) videoRef.current.currentTime += seconds;
  }, []);

  const handleSliderChange = useCallback((e) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

  const handleSpeedChange = useCallback((speed) => {
    setPlaybackRate(speed);
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, []);

  const handleQualityChange = useCallback((index) => {
    setCurrentQuality(index);
    if (hlsRef.current) hlsRef.current.currentLevel = index;
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    scheduleControlsHide();
  }, [scheduleControlsHide]);

  const handleLoadedMetadata = useCallback(() => {
    if (videoRef.current && Number.isFinite(videoRef.current.duration)) {
      setDuration(videoRef.current.duration);
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      if (Number.isFinite(videoRef.current.duration)) {
        setDuration(videoRef.current.duration);
      }
    }
  }, []);

  const handleVolumeChange = useCallback((e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      videoRef.current.muted = newVolume === 0;
    }
    setIsMuted(newVolume === 0);
  }, []);

  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;

    if (isMuted) {
      const restoredVolume = prevVolumeRef.current || 1;
      videoRef.current.muted = false;
      videoRef.current.volume = restoredVolume;
      setVolume(restoredVolume);
      setIsMuted(false);
    } else {
      prevVolumeRef.current = volume;
      videoRef.current.muted = true;
      videoRef.current.volume = 0;
      setVolume(0);
      setIsMuted(true);
    }
  }, [isMuted, volume]);

  const togglePiP = useCallback(async () => {
    try {
      if (!document.pictureInPictureEnabled) {
        alert("Trình duyệt của bạn không hỗ trợ Picture-in-Picture!");
        return;
      }

      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        return;
      }

      const video = videoRef.current;
      if (!video || video.disablePictureInPicture) return;

      // Chỉ bật PiP khi metadata của video đã sẵn sàng (tránh InvalidStateError)
      if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
        return;
      }

      await video.requestPictureInPicture();
    } catch (error) {
      if (error.name !== "InvalidStateError") {
        console.error("Lỗi khi chuyển đổi chế độ PiP:", error);
      }
    }
  }, []);

  const handlePlayEvent = useCallback(() => {
    shouldPlayRef.current = true;
    setIsPlaying(true);
  }, []);

  const handlePlayingEvent = useCallback(() => {
    setHasStarted(true);
    setIsPlaying(true);
  }, []);

  const handlePauseEvent = useCallback(() => {
    if (!playPromiseRef.current) {
      shouldPlayRef.current = false;
    }
    setIsPlaying(false);
  }, []);

  return {
    containerRef,
    videoRef,
    isPlaying,
    hasStarted,
    currentTime,
    duration,
    qualities,
    currentQuality,
    playbackRate,
    showControls,
    isFullscreen,
    volume,
    isMuted,
    isPiP,
    isAutoSkip,
    handleVideoClick,
    dismissControls,
    togglePlay,
    handlePlayEvent,
    handlePlayingEvent,
    handlePauseEvent,
    handleSeek,
    handleSliderChange,
    handleSpeedChange,
    handleQualityChange,
    toggleFullscreen,
    handleMouseMove,
    handleLoadedMetadata,
    handleTimeUpdate,
    setShowControls,
    handleVolumeChange,
    toggleMute,
    setIsPlaying,
    togglePiP,
    toggleAutoSkip,
  };
};

export default useHlsPlayer;
