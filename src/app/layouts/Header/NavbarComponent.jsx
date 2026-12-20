import "./NavbarComponent.css";
import { useEffect, useState } from "react";
import { Link, useMatch } from "react-router-dom";
import { Navbar, Button } from "react-bootstrap";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, Menu, Search, X } from "lucide-react";
import { FavoriteCounter } from "@/features/favorites";
import Icon from "@/core/components/icons";
import SearchBox from "./SearchBox";

const DESKTOP_FILTER_ITEMS = [
  { key: "type", label: "Danh sách" },
  { key: "genre", label: "Thể loại" },
  { key: "country", label: "Quốc gia" },
];

/**
 * NavbarComponent
 * Tầng Layout Header: Nhận FilterModal qua composition (children), không phụ thuộc trực tiếp vào feature movies
 */
export const NavbarComponent = ({
  activeFilter = null,
  onOpenFilter,
  onCloseFilter,
  isScrolled = false,
  isOverlay = false,
  children,
}) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [compactMenuOpen, setCompactMenuOpen] = useState(false);
  const showSurface = isScrolled || mobileSearchOpen || compactMenuOpen;

  useEffect(() => {
    if (!compactMenuOpen && !mobileSearchOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setCompactMenuOpen(false);
        setMobileSearchOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [compactMenuOpen, mobileSearchOpen]);

  const isTypeRoute = Boolean(useMatch("/loai/:type"));
  const isGenreRoute = Boolean(useMatch("/the-loai/:slug"));
  const isCountryRoute = Boolean(useMatch("/quoc-gia/:slug"));

  const routeActiveMap = {
    type: isTypeRoute,
    genre: isGenreRoute,
    country: isCountryRoute,
  };

  const handleFilterTriggerClick = (mode, event) => {
    setMobileSearchOpen(false);
    setCompactMenuOpen(false);
    onOpenFilter?.(mode, event.currentTarget);
  };

  const handleOpenCompactExplore = () => {
    setCompactMenuOpen(false);
    setMobileSearchOpen(false);
    onOpenFilter?.("explore", null);
  };

  const handleToggleMobileSearch = () => {
    onCloseFilter?.();
    setMobileSearchOpen((prev) => !prev);
  };

  const handleToggleCompactMenu = () => {
    onCloseFilter?.();
    setCompactMenuOpen((prev) => !prev);
  };

  return (
    <Navbar
      fixed="top"
      className={`navbar-general ${isOverlay ? "is-overlay" : ""} ${
        showSurface ? "is-scrolled" : ""
      }`.trim()}
    >
      <div className="app-container navbar-shell">
        <div className="navbar-bar">
          {/* Cụm trái: Brand Logo + Danh mục (Desktop) / Khám phá (Mobile >= 400px) */}
          <div className="navbar-left">
            <Navbar.Brand as={Link} to="/" className="logo">
              <Icon icon="Logo" fill="var(--accent)" className="logo-mark" />
              <span className="logo-text">HNPhim</span>
            </Navbar.Brand>

            <nav
              className="navbar-desktop-nav d-none d-lg-flex"
              aria-label="Danh mục phim"
            >
              {DESKTOP_FILTER_ITEMS.map((item) => {
                const isOpen = activeFilter === item.key;
                const isActive = isOpen || routeActiveMap[item.key];

                return (
                  <Button
                    key={item.key}
                    type="button"
                    variant="link"
                    data-filter-trigger={item.key}
                    onClick={(event) =>
                      handleFilterTriggerClick(item.key, event)
                    }
                    className={`nav-link-trigger text-nowrap ${
                      isActive ? "is-active" : ""
                    }`.trim()}
                    aria-haspopup="dialog"
                    aria-expanded={isOpen}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </nav>

            <Button
              type="button"
              variant="link"
              data-filter-trigger="explore"
              onClick={(event) => handleFilterTriggerClick("explore", event)}
              className={`nav-btn nav-explore-inline text-nowrap d-inline-flex d-lg-none ${
                activeFilter === "explore" ? "is-active" : ""
              }`.trim()}
              aria-haspopup="dialog"
              aria-expanded={activeFilter === "explore"}
            >
              <Compass size={16} aria-hidden="true" />
              <span>Khám phá</span>
            </Button>
          </div>

          {/* Cụm phải: Thanh tìm kiếm + Danh sách yêu thích (>= 400px) / Menu (< 400px) */}
          <div className="navbar-right">
            <div className="navbar-search-desktop d-none d-md-block">
              <SearchBox onFocus={onCloseFilter} />
            </div>

            <Button
              type="button"
              variant="link"
              className={`nav-icon-btn nav-inline-control d-inline-flex d-md-none ${
                mobileSearchOpen ? "is-active" : ""
              }`.trim()}
              onClick={handleToggleMobileSearch}
              aria-label={mobileSearchOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm"}
              aria-expanded={mobileSearchOpen}
            >
              {mobileSearchOpen ? (
                <X size={18} aria-hidden="true" />
              ) : (
                <Search size={18} aria-hidden="true" />
              )}
            </Button>

            <FavoriteCounter className="nav-inline-control" />

            {/* Nút menu 3 gạch chỉ hiện ở màn hình nhỏ < 400px */}
            <Button
              type="button"
              variant="link"
              className={`nav-compact-toggle ${
                compactMenuOpen ? "is-active" : ""
              }`.trim()}
              onClick={handleToggleCompactMenu}
              aria-label={
                compactMenuOpen ? "Đóng thanh điều hướng" : "Mở thanh điều hướng"
              }
              aria-expanded={compactMenuOpen}
            >
              {compactMenuOpen ? (
                <X size={22} aria-hidden="true" />
              ) : (
                <Menu size={22} aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {/* Thanh điều hướng thu gọn cho màn hình < 400px: Khám phá + Tìm kiếm + Yêu thích */}
        <AnimatePresence initial={false}>
          {compactMenuOpen && (
            <motion.div
              className="navbar-compact-menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="navbar-compact-row">
                <Button
                  type="button"
                  variant="link"
                  data-filter-trigger="explore"
                  onClick={handleOpenCompactExplore}
                  className={`nav-btn nav-btn--compact text-nowrap ${
                    activeFilter === "explore" ? "is-active" : ""
                  }`.trim()}
                  aria-haspopup="dialog"
                  aria-expanded={activeFilter === "explore"}
                >
                  Khám phá
                </Button>

                <SearchBox
                  className="navbar-compact-search"
                  onSubmitted={() => setCompactMenuOpen(false)}
                />

                <FavoriteCounter
                  className="favorite--compact"
                  onClick={() => setCompactMenuOpen(false)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Thanh tìm kiếm mở rộng 1 chạm trên Mobile (>= 400px & < 768px) */}
        <AnimatePresence initial={false}>
          {mobileSearchOpen && (
            <motion.div
              className="navbar-mobile-search d-md-none"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <SearchBox
                autoFocus
                onSubmitted={() => setMobileSearchOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* FilterModal được truyền qua composition */}
        {children}
      </div>
    </Navbar>
  );
};

export default NavbarComponent;
