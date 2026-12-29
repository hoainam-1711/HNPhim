import "./MovieList.css";
import { Col, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import MovieCard from "./MovieCard";
import MovieGridSkeleton from "@/core/components/ui/MovieGridSkeleton";

const MovieList = ({
  movies,
  loading = false,
  error = null,
  msg,
  filterSlot = null,
  emptySlot = null,
}) => {
  return (
    <section className="app-container movie-list-section">
      {/* Tiêu đề danh mục */}
      {msg && (
        <header className="movie-list-header">
          <h1 className="movie-list-heading">{msg}</h1>
        </header>
      )}

      {/* Bộ lọc (nếu có) - giữ nguyên không unmount khi danh sách phim đang tải */}
      {!error && filterSlot}

      {/* Nội dung danh sách phim */}
      {loading ? (
        <MovieGridSkeleton count={12} />
      ) : error ? (
        <div className="movie-list-state" role="alert">
          <p className="movie-list-state-title">Không thể tải danh sách phim</p>
          {error.message && (
            <p className="movie-list-state-desc">{error.message}</p>
          )}
        </div>
      ) : movies && movies.length > 0 ? (
        <Row xs={2} sm={3} md={4} lg={6} className="g-3 g-md-4">
          {movies.map((movie) => (
            <Col key={movie._id || movie.id || movie.slug}>
              <Link
                to={`/chi-tiet/${movie.slug}`}
                className="movie-list-card-link"
              >
                <MovieCard movie={movie} />
              </Link>
            </Col>
          ))}
        </Row>
      ) : emptySlot ? (
        emptySlot
      ) : (
        <div className="movie-list-state">
          <p className="movie-list-state-title">
            Không tìm thấy phim nào phù hợp
          </p>
          <p className="movie-list-state-desc">
            Thử đổi từ khóa tìm kiếm hoặc gỡ bớt tiêu chí lọc.
          </p>
        </div>
      )}
    </section>
  );
};

export default MovieList;
