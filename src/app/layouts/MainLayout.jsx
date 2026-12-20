import "./MainLayout.css";
import { useEffect, useState } from "react";
import { Outlet, useMatch } from "react-router-dom";
import { useScrollRestoration } from "@/core/hooks";
import { NavbarComponent } from "./Header";
import { Footer } from "./Footer";
import { FilterModal } from "@/features/movies";

const SCROLL_THRESHOLD = 16;

/**
 * ScrollManager
 * Cuộn lên đầu trang khi chuyển route mới và khôi phục đúng vị trí cuộn khi nhấn Quay lại (Back/Forward)
 */
function ScrollManager() {
  useScrollRestoration();
  return null;
}

/**
 * MainLayout
 * Khung layout chuẩn của ứng dụng: ScrollManager, Navbar (fixed-top, trong suốt khi ở đầu trang),
 * tự động bù chiều cao Navbar cho trang thường và cho phép backdrop tràn lên sau Navbar ở trang chi tiết
 */
export function MainLayout() {
  const [filterModalMode, setFilterModalMode] = useState(null);
  const [filterAnchorEl, setFilterAnchorEl] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // Các route có backdrop full-bleed ở đầu trang (cho phép chảy lên phía sau Navbar)
  const isHome = Boolean(useMatch("/"));
  const isMovieDetail = Boolean(useMatch("/chi-tiet/:slug"));
  const isOverlayHeader = isHome || isMovieDetail;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > SCROLL_THRESHOLD);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleCloseFilter = () => {
    setFilterModalMode(null);
    setFilterAnchorEl(null);
  };

  const handleToggleFilter = (mode = "explore", anchorEl = null) => {
    if (filterModalMode === mode) {
      handleCloseFilter();
      return;
    }

    setFilterModalMode(mode);
    setFilterAnchorEl(anchorEl);
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <ScrollManager />

      {/* Truyền FilterModal qua composition vào NavbarComponent */}
      <NavbarComponent
        activeFilter={filterModalMode}
        onOpenFilter={handleToggleFilter}
        onCloseFilter={handleCloseFilter}
        isScrolled={isScrolled}
        isOverlay={isOverlayHeader}
      >
        <FilterModal
          show={Boolean(filterModalMode)}
          mode={filterModalMode || "explore"}
          anchorEl={filterAnchorEl}
          handleClose={handleCloseFilter}
        />
      </NavbarComponent>

      <main
        className={`flex-grow-1 main-content ${
          isOverlayHeader ? "main-content--overlay" : ""
        }`.trim()}
      >
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;
