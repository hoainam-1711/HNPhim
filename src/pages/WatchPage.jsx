import "./WatchPage.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Loading from "@/core/components/ui/Loading";
import SEO from "@/core/components/ui/SEO";
import { useMovieDetail } from "@/features/movies";
import {
  CustomVideoPlayer,
  EpisodeSelector,
  useEpisodePlaylist,
  useTheaterMode,
} from "@/features/player";

const WatchPage = () => {
  const { slug, ep } = useParams();

  // 1. Tải dữ liệu phim
  const { data, loading, error } = useMovieDetail(slug);
  const movie = data?.movie || {};
  const episodesList = useMemo(() => data?.episodes || [], [data]);

  // 2. Logic điều hướng danh sách tập & server từ player feature
  const {
    selectedServer,
    setSelectedServer,
    currentEpData,
    serverData,
    handleWatchMovie,
    handleNextEpisode,
    isLastEpisode,
  } = useEpisodePlaylist({ episodesList, ep, slug });

  const hasM3u8 = Boolean(currentEpData?.link_m3u8);
  const hasEmbed = Boolean(currentEpData?.link_embed);

  // 3. Chế độ phát: ưu tiên M3U8, tự động fallback sang Embed nếu M3U8 lỗi nặng
  const [playerMode, setPlayerMode] = useState("m3u8");
  const [isAutoFallback, setIsAutoFallback] = useState(false);

  // Reset về chế độ mặc định khi đổi tập hoặc đổi server
  useEffect(() => {
    setPlayerMode(hasM3u8 ? "m3u8" : "embed");
    setIsAutoFallback(false);
  }, [currentEpData?.link_m3u8, currentEpData?.link_embed, hasM3u8]);

  const isM3u8Active = playerMode === "m3u8" && hasM3u8;

  // 4. Chế độ Rạp phim (chỉ áp dụng cho nguồn M3U8 trên màn hình >= 1200px, lưu trong localStorage)
  const { isTheaterActive, isTheaterSupported, toggleTheaterMode } =
    useTheaterMode({
      enabled: !loading && !error && isM3u8Active,
    });
  const isEffectiveTheater =
    !loading && !error && isM3u8Active && isTheaterActive;

  const handleFatalPlayerError = useCallback(() => {
    if (hasEmbed) {
      setPlayerMode("embed");
      setIsAutoFallback(true);
    }
  }, [hasEmbed]);

  const handleSelectPlayerMode = useCallback((mode) => {
    setPlayerMode(mode);
    setIsAutoFallback(false);
  }, []);

  if (loading) return <Loading />;

  if (error) {
    return (
      <div className="app-container watch-error-box" role="alert">
        <p className="watch-error-title">Không thể tải dữ liệu phim</p>
        {error.message && (
          <p className="watch-error-desc">{error.message}</p>
        )}
      </div>
    );
  }

  const epDisplayName = currentEpData?.name || ep;
  const hasBothSources = hasM3u8 && hasEmbed;

  const sourceSwitcher = hasBothSources && (
    <div className="watch-source-control">
      <span className="watch-source-label">Nguồn</span>
      <div
        className="episode-segmented"
        role="group"
        aria-label="Chọn nguồn phát"
      >
        <button
          type="button"
          className={`episode-segmented-btn ${
            playerMode === "m3u8" ? "active" : ""
          }`.trim()}
          aria-pressed={playerMode === "m3u8"}
          onClick={() => handleSelectPlayerMode("m3u8")}
        >
          M3U8 (Chính)
        </button>
        <button
          type="button"
          className={`episode-segmented-btn ${
            playerMode === "embed" ? "active" : ""
          }`.trim()}
          aria-pressed={playerMode === "embed"}
          onClick={() => handleSelectPlayerMode("embed")}
        >
          Embed (Dự phòng)
        </button>
      </div>
    </div>
  );

  return (
    <>
      <SEO
        title={`${movie.name || "Xem phim"} - ${epDisplayName}`}
        description={`Xem ${movie.name || ""} ${epDisplayName} online chất lượng cao. Đầy đủ các tập mới nhất.`}
        image={movie.thumb_url}
        url={`/xem/${movie.slug}/${currentEpData?.slug || ep}`}
        robots="noindex, follow"
      />

      <div
        className={`watch-page ${
          isEffectiveTheater ? "watch-page--theater" : ""
        }`.trim()}
      >
        <div className="watch-grid">
          {/* TIÊU ĐỀ PHIM (+ nguồn phát khi ở chế độ Rạp phim) */}
          <header className="watch-heading-area">
            <h1 className="watch-title">
              <Link to={`/chi-tiet/${slug}`} className="watch-title-link">
                <ArrowLeft size={18} className="watch-back-icon" />
                <span>{movie?.name}</span>
              </Link>
              {epDisplayName && (
                <span className="watch-episode">{epDisplayName}</span>
              )}
            </h1>

            {isEffectiveTheater && sourceSwitcher}
          </header>

          {/* VIDEO PLAYER (Giữ nguyên vị trí trong cây React để không reload khi bật/tắt Rạp phim) */}
          <div className="watch-video-area">
            <div className="watch-player-wrapper">
              {isM3u8Active ? (
                <CustomVideoPlayer
                  m3u8Url={currentEpData.link_m3u8}
                  poster={movie?.thumb_url || movie?.poster_url}
                  onNextEpisode={handleNextEpisode}
                  isLastEpisode={isLastEpisode}
                  onFatalError={handleFatalPlayerError}
                  isTheaterMode={isEffectiveTheater}
                  onToggleTheater={
                    isTheaterSupported ? toggleTheaterMode : undefined
                  }
                />
              ) : hasEmbed ? (
                <div className="watch-embed ratio ratio-16x9">
                  <iframe
                    src={currentEpData.link_embed}
                    title={currentEpData.name}
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="watch-player-error">
                  <p>Không tìm thấy nguồn phát cho tập phim này.</p>
                </div>
              )}
            </div>
          </div>

          {/* DANH SÁCH TẬP (Sidebar ở chế độ thường, trải rộng toàn trang ở chế độ Rạp phim) */}
          <div className="watch-episodes-area">
            {isEffectiveTheater ? (
              <EpisodeSelector
                pageType="watch"
                layout="wide"
                episodesList={episodesList}
                selectedServer={selectedServer}
                onSelectServer={setSelectedServer}
                serverData={serverData}
                handleWatchMovie={handleWatchMovie}
                currentEpSlug={ep}
              />
            ) : (
              <div className="watch-sidebar-anchor">
                <div className="watch-sidebar-panel">
                  {hasBothSources && (
                    <div className="watch-player-mode-bar">
                      {sourceSwitcher}

                      {isAutoFallback && (
                        <span className="watch-player-fallback-note">
                          Nguồn M3U8 gặp lỗi, đã tự động chuyển sang trình phát
                          dự phòng.
                        </span>
                      )}
                    </div>
                  )}

                  <aside
                    className="watch-sidebar"
                    aria-label="Danh sách tập phim"
                  >
                    <EpisodeSelector
                      pageType="watch"
                      layout="sidebar"
                      episodesList={episodesList}
                      selectedServer={selectedServer}
                      onSelectServer={setSelectedServer}
                      serverData={serverData}
                      handleWatchMovie={handleWatchMovie}
                      currentEpSlug={ep}
                    />
                  </aside>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default WatchPage;
