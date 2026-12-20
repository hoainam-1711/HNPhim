import { Link } from "react-router-dom";
import { Clapperboard, Clock, Star, Volume2 } from "lucide-react";

/**
 * Hiển thị tiêu đề, tên gốc, dải metadata tinh gọn và bảng thông tin phim
 */
const MovieDetailInfo = ({ movie }) => {
  const hasImdb =
    Boolean(movie?.imdb?.vote_count) && movie?.imdb?.vote_count !== 0;
  const hasTmdb =
    Boolean(movie?.tmdb?.vote_count) && movie?.tmdb?.vote_count !== 0;

  const directorText =
    Array.isArray(movie?.director) && movie.director.length > 0
      ? movie.director.join(", ")
      : typeof movie?.director === "string" && movie.director.trim() !== ""
        ? movie.director
        : "Đang cập nhật";

  const actorText =
    Array.isArray(movie?.actor) && movie.actor.length > 0
      ? movie.actor.slice(0, 8).join(", ")
      : typeof movie?.actor === "string" && movie.actor.trim() !== ""
        ? movie.actor
        : "Đang cập nhật";

  return (
    <div className="movie-detail-info">
      <h1 className="movie-title">{movie?.name}</h1>

      {movie?.origin_name && (
        <p className="movie-origin-name">
          {movie.origin_name}
          {movie.year ? ` (${movie.year})` : ""}
        </p>
      )}

      {/* Dải Metadata gọn gàng thay thế badge soup */}
      <div className="movie-meta-strip">
        <span className="movie-meta-item">
          <Clock size={15} />
          <span>{movie?.time || "Đang cập nhật"}</span>
        </span>

        <span className="movie-meta-sep" aria-hidden="true">
          ·
        </span>

        <span className="movie-meta-item">
          <Volume2 size={15} />
          <span>{movie?.lang || "Thuyết minh"}</span>
        </span>

        <span className="movie-meta-sep" aria-hidden="true">
          ·
        </span>

        <span className="movie-meta-item">
          <Clapperboard size={15} />
          <span>{movie?.episode_current || "Full"}</span>
        </span>

        {hasImdb && (
          <>
            <span className="movie-meta-sep" aria-hidden="true">
              ·
            </span>
            <span className="movie-meta-item movie-meta-rating">
              <Star size={14} />
              <span>
                IMDb {movie.imdb.vote_average} ({movie.imdb.vote_count})
              </span>
            </span>
          </>
        )}

        {hasTmdb && (
          <>
            <span className="movie-meta-sep" aria-hidden="true">
              ·
            </span>
            <span className="movie-meta-item movie-meta-rating">
              <Star size={14} />
              <span>
                TMDB {movie.tmdb.vote_average} ({movie.tmdb.vote_count})
              </span>
            </span>
          </>
        )}
      </div>

      {/* Bảng thông tin chi tiết */}
      <dl className="movie-facts">
        {movie?.category?.length > 0 && (
          <div className="movie-fact-row">
            <dt className="movie-detail-label">Thể loại</dt>
            <dd className="movie-fact-value movie-tag-list">
              {movie.category.map((cat) => (
                <Link
                  key={cat.id || cat._id || cat.slug}
                  to={`/the-loai/${cat.slug}`}
                  className="movie-category-link"
                >
                  {cat.name}
                </Link>
              ))}
            </dd>
          </div>
        )}

        {movie?.country?.length > 0 && (
          <div className="movie-fact-row">
            <dt className="movie-detail-label">Quốc gia</dt>
            <dd className="movie-fact-value movie-tag-list">
              {movie.country.map((c) => (
                <Link
                  key={c.id || c._id || c.slug}
                  to={`/quoc-gia/${c.slug}`}
                  className="movie-category-link"
                >
                  {c.name}
                </Link>
              ))}
            </dd>
          </div>
        )}

        <div className="movie-fact-row">
          <dt className="movie-detail-label">Đạo diễn</dt>
          <dd className="movie-fact-value">{directorText}</dd>
        </div>

        <div className="movie-fact-row">
          <dt className="movie-detail-label">Diễn viên</dt>
          <dd className="movie-fact-value">{actorText}</dd>
        </div>
      </dl>
    </div>
  );
};

export default MovieDetailInfo;
