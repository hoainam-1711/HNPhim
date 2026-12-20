import "./NavbarComponent.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Navbar, Button } from "react-bootstrap";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, Search, X } from "lucide-react";
import { FavoriteCounter } from "@/features/favorites";
import Icon from "@/core/components/icons";
import SearchBox from "./SearchBox";

/**
 * NavbarComponent
 * Tầng Layout Header: Nhận FilterModal qua composition (children), không phụ thuộc trực tiếp vào feature movies
 */
export const NavbarComponent = ({ onOpenFilter, children }) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <Navbar sticky="top" className="navbar-general">
      <div className="app-container navbar-shell">
        <div className="navbar-bar">
          {/* Cụm trái: Brand Logo + Nút Khám phá */}
          <div className="navbar-left">
            <Navbar.Brand as={Link} to="/" className="logo">
              <Icon icon="Logo" fill="var(--accent)" className="logo-mark" />
              <span className="logo-text">HNPhim</span>
            </Navbar.Brand>

            <Button
              variant="link"
              onClick={onOpenFilter}
              className="nav-btn text-nowrap"
            >
              <Compass size={16} />
              <span>Khám phá</span>
            </Button>
          </div>

          {/* Cụm giữa: Ô tìm kiếm trên Desktop / Tablet ngang */}
          <div className="navbar-center d-none d-md-flex">
            <SearchBox />
          </div>

          {/* Cụm phải: Nút mở tìm kiếm nhanh trên Mobile + Phim yêu thích */}
          <div className="navbar-right">
            <Button
              type="button"
              variant="link"
              className={`nav-icon-btn d-inline-flex d-md-none ${
                mobileSearchOpen ? "is-active" : ""
              }`}
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label={mobileSearchOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm"}
              aria-expanded={mobileSearchOpen}
            >
              {mobileSearchOpen ? <X size={18} /> : <Search size={18} />}
            </Button>

            <FavoriteCounter />
          </div>
        </div>

        {/* Thanh tìm kiếm mở rộng 1 chạm trên Mobile */}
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
