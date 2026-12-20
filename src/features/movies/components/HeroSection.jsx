import "./HeroSection.css";
import { memo } from "react";
import useHeroSlider from "../hooks/useHeroSlider";
import HeroBannerContent from "./HeroBanner/HeroBannerContent";
import HeroThumbnailList from "./HeroBanner/HeroThumbnailList";

/**
 * HeroSection: Component Banner điện ảnh trên đầu trang chủ
 */
const HeroSection = ({ movies = [] }) => {
  const total = movies.length;

  const {
    selectedIndex,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
    handleSelectThumb,
  } = useHeroSlider({ total });

  if (total === 0) return null;

  const currentMovie = movies[selectedIndex] || movies[0];

  return (
    <section
      className="hero-section"
      aria-label="Phim nổi bật mới cập nhật"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
    >
      <HeroBannerContent movie={currentMovie}>
        <HeroThumbnailList
          movies={movies}
          selectedIndex={selectedIndex}
          onSelectThumb={handleSelectThumb}
        />
      </HeroBannerContent>
    </section>
  );
};

export default memo(HeroSection);
