import { memo } from "react";
import { getImageSrc, handleImgError } from "@/core/utils/image";

/**
 * HeroThumbnailList: Danh sách thumbnail chọn phim ở cạnh dưới của Hero Banner
 */
export const HeroThumbnailList = memo(function HeroThumbnailList({
  movies = [],
  selectedIndex = 0,
  onSelectThumb,
}) {
  if (!movies.length) return null;

  return (
    <div
      className="hero-thumb-list"
      role="tablist"
      aria-label="Chọn phim nổi bật"
    >
      {movies.map((movie, index) => {
        const isActive = selectedIndex === index;

        return (
          <button
            key={movie._id || movie.slug || index}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={`Chọn phim ${movie.name}`}
            className={`hero-thumb-item ${isActive ? "active" : ""}`}
            onClick={(event) => {
              event.stopPropagation();
              onSelectThumb(index);
            }}
            title={movie.name}
          >
            <img
              src={getImageSrc(movie.thumb_url || movie.poster_url)}
              alt={movie.name || "Thumbnail phim"}
              className="hero-thumb-img"
              loading="lazy"
              decoding="async"
              onError={handleImgError}
              draggable="false"
            />
          </button>
        );
      })}
    </div>
  );
});

export default HeroThumbnailList;
