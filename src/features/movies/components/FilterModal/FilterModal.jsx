import "./FilterModal.css";
import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { Button, Tab, Tabs } from "react-bootstrap";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import Loading from "@/core/components/ui/Loading";
import { useGenresData, useCountriesData } from "../../hooks/useFilterData";

const TYPES = [
  { id: "phim-moi", name: "Phim Mới", slug: "phim-moi" },
  { id: "phim-le", name: "Phim Lẻ", slug: "phim-le" },
  { id: "phim-bo", name: "Phim Bộ", slug: "phim-bo" },
  { id: "phim-chieu-rap", name: "Phim Chiếu Rạp", slug: "phim-chieu-rap" },
  { id: "hoat-hinh", name: "Hoạt Hình", slug: "hoat-hinh" },
  { id: "tv-shows", name: "TV Shows", slug: "tv-shows" },
];

const MODAL_TITLES = {
  explore: "Khám phá phim",
  type: "Danh sách phim",
  genre: "Thể loại",
  country: "Quốc gia",
};

const PANEL_WIDTHS = {
  type: 460,
  genre: 620,
  country: 620,
  explore: 580,
};

const VIEWPORT_MARGIN = 16;
const TRIGGER_GAP = 10;
const FALLBACK_TOP = 72;

const FilterTabContent = ({
  loading = false,
  error = null,
  errorMessage,
  retryLabel,
  onRetry,
  items = [],
  pathPrefix,
  onItemClick,
  compact = false,
  maxBodyHeight,
}) => {
  return (
    <div
      className="tab-content-container"
      style={maxBodyHeight ? { maxHeight: `${maxBodyHeight}px` } : undefined}
    >
      {loading ? (
        <Loading inline label="Đang tải danh mục..." />
      ) : error ? (
        <div className="filter-modal-status">
          <p className="filter-modal-status-text">
            {error.message || errorMessage}
          </p>
          {onRetry && (
            <Button
              type="button"
              variant="link"
              className="filter-retry-btn"
              onClick={onRetry}
            >
              {retryLabel}
            </Button>
          )}
        </div>
      ) : (
        <div
          className={`filter-grid ${compact ? "filter-grid--compact" : ""}`.trim()}
        >
          {items.map((item) => (
            <Button
              key={item.id || item._id || item.slug}
              as={Link}
              variant="link"
              to={`${pathPrefix}/${item?.slug}`}
              onClick={onItemClick}
              className="filter-item"
            >
              {item?.name}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};

export const FilterModal = ({
  show,
  mode = "explore",
  anchorEl = null,
  handleClose,
}) => {
  const [activeTab, setActiveTab] = useState("type");
  const [genresRequested, setGenresRequested] = useState(false);
  const [countriesRequested, setCountriesRequested] = useState(false);
  const [position, setPosition] = useState(null);

  const panelRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const { pathname } = useLocation();
  const prevPathnameRef = useRef(pathname);

  const currentSection = mode === "explore" ? activeTab : mode;

  // Chỉ gọi API đúng danh mục mà người dùng thực sự mở
  useEffect(() => {
    if (!show) return;

    if (currentSection === "genre" && !genresRequested) {
      setGenresRequested(true);
    }

    if (currentSection === "country" && !countriesRequested) {
      setCountriesRequested(true);
    }
  }, [show, currentSection, genresRequested, countriesRequested]);

  // Tự đóng khi chuyển route
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (show) handleClose?.();
    }
  }, [pathname, show, handleClose]);

  const computePosition = useCallback(() => {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const preferredWidth = PANEL_WIDTHS[mode] || PANEL_WIDTHS.explore;
    const availableWidth = Math.max(260, viewportWidth - VIEWPORT_MARGIN * 2);
    const width = Math.min(preferredWidth, availableWidth);

    let top = FALLBACK_TOP;
    let left = VIEWPORT_MARGIN;

    if (anchorEl && anchorEl.isConnected) {
      const rect = anchorEl.getBoundingClientRect();
      const isTriggerVisible = rect.width > 0 && rect.height > 0;

      if (isTriggerVisible) {
        top = Math.round(rect.bottom + TRIGGER_GAP);
        const maxLeft = Math.max(
          VIEWPORT_MARGIN,
          viewportWidth - width - VIEWPORT_MARGIN,
        );
        left = Math.min(Math.max(VIEWPORT_MARGIN, Math.round(rect.left)), maxLeft);
      } else {
        // Khi đổi breakpoint khiến nút trigger bị ẩn (vd: desktop -> mobile), đóng panel gọn gàng
        return null;
      }
    }

    // Reserve space for header/tabs (~52px) + bottom breathing room (24px)
    const maxBodyHeight = Math.max(
      180,
      Math.min(420, viewportHeight - top - 80),
    );

    return { top, left, width, maxBodyHeight };
  }, [anchorEl, mode]);

  useLayoutEffect(() => {
    if (!show) {
      setPosition(null);
      return;
    }

    const update = () => {
      const next = computePosition();
      if (!next) {
        handleClose?.();
        return;
      }
      setPosition(next);
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [show, computePosition, handleClose]);

  // Đóng bằng phím Escape (trả focus về nút bấm) hoặc bấm ra ngoài
  useEffect(() => {
    if (!show) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose?.();
        if (anchorEl && anchorEl.isConnected) {
          anchorEl.focus();
        }
      }
    };

    const handlePointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest("[data-filter-trigger]")) return;
      handleClose?.();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [show, handleClose, anchorEl]);

  const {
    data: genresData,
    loading: genresLoading,
    error: genresError,
    refetch: refetchGenres,
  } = useGenresData(genresRequested);

  const {
    data: countriesData,
    loading: countriesLoading,
    error: countriesError,
    refetch: refetchCountries,
  } = useCountriesData(countriesRequested);

  const genres = genresData || [];
  const countries = countriesData || [];

  const isSingleSection = mode !== "explore";
  const modalTitle = MODAL_TITLES[mode] || MODAL_TITLES.explore;

  const renderSectionContent = (section) => {
    if (section === "type") {
      return (
        <FilterTabContent
          items={TYPES}
          pathPrefix="/loai"
          onItemClick={handleClose}
          compact
          maxBodyHeight={position?.maxBodyHeight}
        />
      );
    }

    if (section === "genre") {
      return (
        <FilterTabContent
          loading={genresLoading}
          error={genresError}
          errorMessage="Không thể tải danh sách thể loại."
          retryLabel="Tải lại thể loại"
          onRetry={refetchGenres}
          items={genres}
          pathPrefix="/the-loai"
          onItemClick={handleClose}
          maxBodyHeight={position?.maxBodyHeight}
        />
      );
    }

    return (
      <FilterTabContent
        loading={countriesLoading}
        error={countriesError}
        errorMessage="Không thể tải danh sách quốc gia."
        retryLabel="Tải lại quốc gia"
        onRetry={refetchCountries}
        items={countries}
        pathPrefix="/quoc-gia"
        onItemClick={handleClose}
        maxBodyHeight={position?.maxBodyHeight}
      />
    );
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {show && position && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label={modalTitle}
          className={`filter-popover ${
            mode === "type" ? "filter-popover--compact" : ""
          }`.trim()}
          style={{
            top: `${position.top}px`,
            left: `${position.left}px`,
            width: `${position.width}px`,
            transformOrigin: "top left",
          }}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: -6, scale: 0.985 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 1, y: 0, scale: 1 }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: -4, scale: 0.985 }
          }
          transition={{
            duration: prefersReducedMotion ? 0.01 : 0.16,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {isSingleSection ? (
            <>
              <div className="filter-popover-header">
                <h2 className="filter-popover-title">{modalTitle}</h2>
                <Button
                  type="button"
                  variant="link"
                  className="filter-popover-close"
                  onClick={handleClose}
                  aria-label="Đóng danh mục"
                >
                  <X size={16} aria-hidden="true" />
                </Button>
              </div>
              {renderSectionContent(mode)}
            </>
          ) : (
            <div className="filter-popover-explore">
              <Button
                type="button"
                variant="link"
                className="filter-popover-close filter-popover-close--tabs"
                onClick={handleClose}
                aria-label="Đóng khám phá"
              >
                <X size={16} aria-hidden="true" />
              </Button>

              <Tabs
                activeKey={activeTab}
                onSelect={(k) => k && setActiveTab(k)}
                className="filter-tabs"
              >
                <Tab eventKey="type" title="Danh sách">
                  {renderSectionContent("type")}
                </Tab>

                <Tab eventKey="genre" title="Thể loại">
                  {renderSectionContent("genre")}
                </Tab>

                <Tab eventKey="country" title="Quốc gia">
                  {renderSectionContent("country")}
                </Tab>
              </Tabs>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default FilterModal;
