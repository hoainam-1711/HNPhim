import "./WatchPage.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Col, Row } from "react-bootstrap";
import { ArrowLeft } from "lucide-react";
import Loading from "@/core/components/ui/Loading";
import SEO from "@/core/components/ui/SEO";
import { useMovieDetail } from "@/features/movies";
import {
  CustomVideoPlayer,
  EpisodeSelector,
  useEpisodePlaylist,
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

  return (
    <>
      <SEO
        title={`${movie.name || "Xem phim"} - ${epDisplayName}`}
        description={`Xem ${movie.name || ""} ${epDisplayName} online chất lượng cao. Đầy đủ các tập mới nhất.`}
        image={movie.thumb_url}
        url={`/xem/${movie.slug}/${currentEpData?.slug || ep}`}
        robots="noindex, follow"
      />

      <div className="watch-page">
        <div className="app-container watch-container">
          {/* Tên phim + tập hiện tại */}
          <header className="watch-heading">
            <h1 className="watch-title">
              <Link to={`/chi-tiet/${slug}`} className="watch-title-link">
                <ArrowLeft size={18} className="watch-back-icon" />
                <span>{movie?.name}</span>
              </Link>
              {epDisplayName && (
                <span className="watch-episode">{epDisplayName}</span>
              )}
            </h1>
          </header>

          <Row className="watch-layout g-3 g-lg-4">
            {/* VIDEO PLAYER */}
            <Col xs={12} xl={8} className="watch-video-col">
              <div className="watch-player-wrapper">
                {playerMode === "m3u8" && hasM3u8 ? (
                  <CustomVideoPlayer
                    m3u8Url={currentEpData.link_m3u8}
                    poster={movie?.thumb_url || movie?.poster_url}
                    onNextEpisode={handleNextEpisode}
                    isLastEpisode={isLastEpisode}
                    onFatalError={handleFatalPlayerError}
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

              
            </Col>

            {/* SIDEBAR TẬP PHIM (Nguồn phát + Server Tabs + Episode List) */}
            <Col xs={12} xl={4} className="watch-sidebar-col">
              <div className="watch-sidebar-anchor">
                <div className="watch-sidebar-stack">
                  {/* Thanh chuyển đổi nguồn phát (M3U8 / Embed dự phòng) */}
                  {hasM3u8 && hasEmbed && (
                    <div className="watch-player-mode-bar">
                      <div className="watch-player-mode-actions">
                        <span className="watch-player-mode-label">Nguồn</span>
                        <div
                          className="watch-player-mode-group"
                          role="group"
                          aria-label="Chọn nguồn phát"
                        >
                          <button
                            type="button"
                            className={`watch-server-btn ${
                              playerMode === "m3u8" ? "active" : ""
                            }`}
                            aria-pressed={playerMode === "m3u8"}
                            onClick={() => handleSelectPlayerMode("m3u8")}
                          >
                            M3U8 (Chính)
                          </button>
                          <button
                            type="button"
                            className={`watch-server-btn ${
                              playerMode === "embed" ? "active" : ""
                            }`}
                            aria-pressed={playerMode === "embed"}
                            onClick={() => handleSelectPlayerMode("embed")}
                          >
                            Embed (Dự phòng)
                          </button>
                        </div>
                      </div>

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
            </Col>
          </Row>
        </div>
      </div>
    </>
  );
};

export default WatchPage;
