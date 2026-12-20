import "./MovieDetailPage.css";
import { useParams } from "react-router-dom";
import { Col, Row } from "react-bootstrap";
import { useFavorites } from "@/features/favorites";
import Loading from "@/core/components/ui/Loading";
import SEO from "@/core/components/ui/SEO";
import {
  useMovieDetail,
  MovieDetailInfo,
  MovieDetailActions,
  MovieDescription,
} from "@/features/movies";
import { EpisodeSelector, useEpisodePlaylist } from "@/features/player";
import cleanDescription from "@/core/utils/text";
import { getImageSrc, handleImgError } from "@/core/utils/image";

const MovieDetailPage = () => {
  const { slug } = useParams();

  const { data, loading, error } = useMovieDetail(slug);
  const movie = data?.movie || {};
  const episodesList = data?.episodes || [];

  const { toggleFavorite, isFavorite } = useFavorites();
  const favorited = isFavorite(movie.slug);

  // Gom toàn bộ logic server, playlist và chuyển tập vào useEpisodePlaylist
  const {
    selectedServer,
    setSelectedServer,
    serverData,
    firstEpisode,
    handleWatchMovie,
  } = useEpisodePlaylist({ episodesList, slug: movie?.slug || slug });

  if (loading) return <Loading />;

  if (error) {
    return (
      <div className="app-container movie-detail-error" role="alert">
        <p className="movie-detail-error-title">
          Không thể tải thông tin phim
        </p>
        {error.message && (
          <p className="movie-detail-error-desc">{error.message}</p>
        )}
      </div>
    );
  }

  const posterSrc = getImageSrc(movie?.poster_url || movie?.thumb_url);
  const backdropSrc = getImageSrc(movie?.thumb_url || movie?.poster_url);

  return (
    <>
      <SEO
        title={`${movie?.name || "Chi tiết phim"} - ${movie?.year || ""}`}
        description={cleanDescription(movie?.content)}
        image={posterSrc}
        url={`/chi-tiet/${movie?.slug}`}
      />

      <div className="movie-detail-page">
        {/* Ambient Backdrop mờ nhẹ hòa vào nền canvas */}
        <div className="movie-detail-ambient" aria-hidden="true">
          <img
            src={backdropSrc}
            alt=""
            className="movie-detail-ambient-img"
            onError={handleImgError}
          />
          <div className="movie-detail-ambient-scrim" />
        </div>

        <div className="app-container movie-detail-container">
          {/* TOP SECTION: Poster & Thông tin chi tiết */}
          <Row className="g-4 g-lg-5 movie-detail-top">
            {/* Poster Phim (Cột trái) */}
            <Col xs={12} md={4} lg={3}>
              <div className="movie-poster">
                <img
                  src={posterSrc}
                  alt={movie?.name || "Poster phim"}
                  onError={handleImgError}
                />

                {movie?.quality && (
                  <span className="movie-quality">{movie.quality}</span>
                )}
              </div>
            </Col>

            {/* Thông tin Phim (Cột phải) */}
            <Col xs={12} md={8} lg={9} className="movie-info">
              <MovieDetailInfo
                movie={movie}
                actions={
                  <MovieDetailActions
                    onWatch={() => handleWatchMovie(firstEpisode)}
                    isFavorited={favorited}
                    onToggleFavorite={() => toggleFavorite(movie)}
                    canWatch={Boolean(firstEpisode)}
                  />
                }
              />

              {/* Mô tả Nội dung phim */}
              <MovieDescription content={movie?.content} />
            </Col>
          </Row>

          {/* BOTTOM SECTION: Danh Sách Server & Tập Phim Hợp Nhất */}
          <div className="movie-detail-episodes">
            <EpisodeSelector
              pageType="detail"
              episodesList={episodesList}
              selectedServer={selectedServer}
              onSelectServer={setSelectedServer}
              serverData={serverData}
              handleWatchMovie={handleWatchMovie}
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default MovieDetailPage;
