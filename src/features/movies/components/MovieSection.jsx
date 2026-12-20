import "./MovieSection.css";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MovieCard from "./MovieCard";

const MovieSection = ({ title, type, movies = [] }) => {
  const scrollRef = useRef(null);

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = scrollRef.current.clientWidth * 0.75;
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
        <button
          type="button"
          className="carousel-btn carousel-btn-prev"
          onClick={() => handleScroll("left")}
          aria-label="Cuộn sang trái"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="movie-list-container" ref={scrollRef}>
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

        <button
          type="button"
          className="carousel-btn carousel-btn-next"
          onClick={() => handleScroll("right")}
          aria-label="Cuộn sang phải"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
};

export default MovieSection;
