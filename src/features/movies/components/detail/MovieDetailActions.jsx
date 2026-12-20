import { Bookmark, BookmarkCheck, Play } from "lucide-react";

/**
 * Các nút hành động chính của phim: Xem phim & Lưu yêu thích
 */
const MovieDetailActions = ({
  onWatch,
  isFavorited,
  onToggleFavorite,
  canWatch = true,
}) => {
  return (
    <div className="movie-actions">
      <button
        type="button"
        className="movie-watch-btn"
        onClick={onWatch}
        disabled={!canWatch}
      >
        <Play size={18} fill="currentColor" />
        <span>Xem phim</span>
      </button>

      <button
        type="button"
        className={`movie-favorite-btn ${isFavorited ? "is-favorited" : ""}`}
        aria-pressed={isFavorited}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggleFavorite();
        }}
      >
        {isFavorited ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
        <span>{isFavorited ? "Đã lưu" : "Lưu yêu thích"}</span>
      </button>
    </div>
  );
};

export default MovieDetailActions;
