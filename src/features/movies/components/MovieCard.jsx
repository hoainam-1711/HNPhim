import "./MovieCard.css";
import { memo } from "react";
import { FavoriteButton } from "@/features/favorites";
import { getImageSrc, handleImgError } from "@/core/utils/image";

/**
 * MovieCard: Component hiển thị thẻ phim theo hướng Poster-first, tối ưu re-render với FavoriteButton độc lập
 * @param {Object} props
 * @param {Object} props.movie - Đối tượng phim
 */
const MovieCard = memo(function MovieCard({ movie }) {
  const {
    poster_url,
    thumb_url,
    name,
    origin_name,
    year,
    quality,
    episode_current,
  } = movie || {};

  const posterSrc = getImageSrc(poster_url || thumb_url);
  const statusTag = episode_current || quality;
  const hasMeta = Boolean(year || origin_name);

  return (
    <article className="movie-card">
      <div className="poster-wrapper">
        <img
          src={posterSrc}
          alt={name || "Poster phim"}
          loading="lazy"
          decoding="async"
          onError={handleImgError}
          className="movie-card-img"
        />

        {statusTag && (
          <span className="movie-card-tag" title={statusTag}>
            {statusTag}
          </span>
        )}

        <FavoriteButton movie={movie} className="movie-card-fav" />
      </div>

      <div className="movie-card-body">
        <h3 className="movie-card-title" title={name}>
          {name}
        </h3>

        {hasMeta && (
          <div className="movie-card-meta">
            {year && <span className="movie-card-year">{year}</span>}
            {year && origin_name && (
              <span className="movie-card-sep" aria-hidden="true">
                ·
              </span>
            )}
            {origin_name && (
              <span className="movie-card-origin" title={origin_name}>
                {origin_name}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
});

export default MovieCard;
