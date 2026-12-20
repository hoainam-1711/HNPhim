import "./MovieSection.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MovieCard from "./MovieCard";

const MovieSection = ({ title, type, movies = [] }) => {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [movies.length, updateScrollButtons]);

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = scrollRef.current.clientWidth * 0.85;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section className="movie-section">
      {/* Tiêu đề & Xem tất cả */}
      <div className="movie-section-header">
        <h2 className="section-title">{title}</h2>
        <Link to={`/loai/${type}`} className="see-more-btn">
          <span>Xem tất cả</span>
          <ChevronRight size={16} className="see-more-icon" />
        </Link>
      </div>

      {/* Khung bao bọc danh sách + 2 nút điều hướng */}
      <div className="movie-carousel-wrapper">
        {canScrollLeft && (
          <button
            type="button"
            className="carousel-btn carousel-btn-prev"
            onClick={() => handleScroll("left")}
            aria-label="Cuộn sang trái"
          >
            <ChevronLeft size={18} />
          </button>
        )}

        <div
          className="movie-list-container"
          ref={scrollRef}
          onScroll={updateScrollButtons}
        >
          {movies.map((movie) => (
            <div key={movie._id || movie.slug} className="movie-item">
              <Link
                to={`/chi-tiet/${movie.slug}`}
                className="movie-item-link"
              >
                <MovieCard movie={movie} />
              </Link>
            </div>
          ))}
        </div>

        {canScrollRight && (
          <button
            type="button"
            className="carousel-btn carousel-btn-next"
            onClick={() => handleScroll("right")}
            aria-label="Cuộn sang phải"
          >
            <ChevronRight size={18} />
          </button>
        )}
      </div>
    </section>
  );
};

export default MovieSection;
