import { memo, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Info, Play } from "lucide-react";
import { FavoriteButton } from "@/features/favorites";
import { getImageSrc, handleImgError } from "@/core/utils/image";

const MOBILE_HERO_MEDIA_QUERY = "(max-width: 767.98px)";

const getIsMobileHero = () =>
  typeof window !== "undefined" &&
  window.matchMedia(MOBILE_HERO_MEDIA_QUERY).matches;

/**
 * HeroBannerContent: Hiển thị backdrop sắc nét, poster nổi bật, thông tin phim và cụm CTA rõ nhãn
 */
export const HeroBannerContent = memo(function HeroBannerContent({
  movie,
  children,
}) {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(getIsMobileHero);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia(MOBILE_HERO_MEDIA_QUERY);
    const handleChange = (event) => setIsMobile(event.matches);

    setIsMobile(mediaQuery.matches);
    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  if (!movie) return null;

  const movieKey = movie._id || movie.slug || movie.name;
  const posterSrc = getImageSrc(movie?.poster_url || movie?.thumb_url);
  const backdropSrc = isMobile
    ? posterSrc
    : getImageSrc(movie?.thumb_url || movie?.poster_url);

  const goToDetail = (event) => {
    event.stopPropagation();
    if (movie?.slug) {
      navigate(`/chi-tiet/${movie.slug}`);
    }
  };

  const goToWatchEpisodeCurrent = (event) => {
    event.stopPropagation();
    if (movie?.slug) {
      navigate(`/xem/${movie.slug}/tap-01`);
    }
  };

  const validTime =
    typeof movie?.time === "string" && /\d/.test(movie.time)
      ? movie.time.trim()
      : "";
  const metaParts = [movie?.year, validTime, movie?.episode_current].filter(
    Boolean,
  );
  const categories = Array.isArray(movie?.category)
    ? movie.category.slice(0, 4)
    : [];

  const transition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.36, ease: [0.22, 1, 0.36, 1] };

  return (
    <div className="hero-stage">
      {/* Backdrop sắc nét với directional gradient mask */}
      <div className="hero-backdrop-wrapper">
        <AnimatePresence mode="wait">
          <motion.img
            key={`backdrop-${movieKey}`}
            src={backdropSrc}
            alt={movie?.name || "Backdrop phim"}
            className="hero-backdrop-img"
            decoding="async"
            onError={handleImgError}
            draggable="false"
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={transition}
          />
        </AnimatePresence>
        <div className="hero-backdrop-scrim" aria-hidden="true" />
      </div>

      {/* Nội dung chính: Thông tin bên trái, Poster nổi bật bên phải */}
      <div className="app-container hero-main-container">
        <AnimatePresence mode="wait">
          <motion.div
            key={`content-${movieKey}`}
            className="hero-content-grid"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={transition}
          >
            {/* Cột thông tin & CTA */}
            <div className="hero-info">
              <h1 className="hero-title" title={movie?.name}>
                {movie?.name}
              </h1>

              {movie?.origin_name && (
                <p className="hero-origin-name" title={movie.origin_name}>
                  {movie.origin_name}
                </p>
              )}

              {/* Dòng metadata tinh gọn */}
              <div className="hero-meta-line">
                <span className="hero-quality-pill">
                  {movie?.quality || "FHD"}
                </span>

                {metaParts.map((item, idx) => (
                  <span key={`${item}-${idx}`} className="hero-meta-item">
                    <span className="hero-meta-dot" aria-hidden="true">
                      ·
                    </span>
                    <span className="hero-meta-text">{item}</span>
                  </span>
                ))}
              </div>

              {/* Thể loại tối giản */}
              {categories.length > 0 && (
                <div className="hero-categories">
                  {categories.map((category) => (
                    <span
                      key={category.id || category.slug || category.name}
                      className="hero-category-tag"
                    >
                      {category.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Cụm nút hành động rõ nhãn */}
              <div className="hero-actions">
                <button
                  type="button"
                  className="hero-btn-primary"
                  onClick={goToWatchEpisodeCurrent}
                >
                  <Play size={18} fill="currentColor" />
                  <span>Xem ngay</span>
                </button>

                <button
                  type="button"
                  className="hero-btn-secondary"
                  onClick={goToDetail}
                >
                  <Info size={18} />
                  <span>Chi tiết</span>
                </button>

                <FavoriteButton movie={movie} className="hero-btn-fav" />
              </div>
            </div>

            {/* Poster dọc 2:3 nổi bật trên Desktop */}
            <button
              type="button"
              className="hero-poster-card"
              onClick={goToDetail}
              aria-label={`Xem chi tiết ${movie?.name || "phim"}`}
            >
              <img
                src={posterSrc}
                alt={movie?.name || "Poster phim"}
                className="hero-poster-img"
                decoding="async"
                onError={handleImgError}
                draggable="false"
              />
            </button>
          </motion.div>
        </AnimatePresence>

        {/* Thanh chọn phim (Thumbnails) */}
        <div className="hero-footer-bar">{children}</div>
      </div>
    </div>
  );
});

export default HeroBannerContent;
