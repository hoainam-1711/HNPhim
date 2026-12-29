import "./MovieFilter.css";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { Button, Tab, Tabs } from "react-bootstrap";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Loading from "@/core/components/ui/Loading";
import useFilterData from "../../hooks/useFilterData";
import {
  DEFAULT_SORT_FIELD,
  DEFAULT_SORT_TYPE,
} from "../../hooks/useCatalogFilters";

const SORT_LANG_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "vietsub", label: "Vietsub" },
  { value: "thuyet-minh", label: "Thuyết Minh" },
  { value: "long-tieng", label: "Lồng Tiếng" },
];

const SORT_FIELD_OPTIONS = [
  { value: "modified.time", label: "Thời gian cập nhật" },
  { value: "year", label: "Năm phát hành" },
  { value: "_id", label: "Mới thêm" },
];

const SORT_TYPE_OPTIONS = [
  { value: "desc", label: "Giảm dần" },
  { value: "asc", label: "Tăng dần" },
];

const MIN_YEAR = 1911;
const PANEL_WIDTH = 620;
const VIEWPORT_MARGIN = 16;
const TRIGGER_GAP = 10;
const FALLBACK_TOP = 72;

const createYearOptions = () => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let year = currentYear; year >= MIN_YEAR; year -= 1) {
    years.push(String(year));
  }
  return years;
};

const createDraftFromFilters = (filters = {}) => ({
  category: filters.category || [],
  country: filters.country || [],
  year: filters.year || [],
  sort_field: filters.sort_field || DEFAULT_SORT_FIELD,
  sort_type: filters.sort_type || DEFAULT_SORT_TYPE,
  sort_lang: filters.sort_lang || "",
});

const EMPTY_DRAFT = createDraftFromFilters();

const TabTitleWithCount = ({ label, shortLabel, count }) => (
  <span className="movie-filter-tab-label">
    {shortLabel ? (
      <>
        <span className="d-none d-sm-inline">{label}</span>
        <span className="d-inline d-sm-none">{shortLabel}</span>
      </>
    ) : (
      <span>{label}</span>
    )}
    {count > 0 && <span className="movie-filter-tab-count">({count})</span>}
  </span>
);

/**
 * MovieFilter: Bộ lọc đa tham số dạng popover neo dưới nút "Bộ lọc"
 * Đồng bộ kích thước và ngôn ngữ thiết kế với FilterModal trên Navbar
 */
export const MovieFilter = ({
  mode = "type",
  filters = {},
  activeFilterCount = 0,
  onApply,
  onReset,
  onRemoveFilter,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { pathname } = useLocation();
  const prevPathnameRef = useRef(pathname);
  const toggleBtnRef = useRef(null);
  const panelRef = useRef(null);

  const showCategoryFilter = mode !== "genre";
  const showCountryFilter = mode !== "country";

  const availableTabs = useMemo(() => {
    const tabs = [];
    if (showCategoryFilter) tabs.push("category");
    if (showCountryFilter) tabs.push("country");
    tabs.push("year", "other");
    return tabs;
  }, [showCategoryFilter, showCountryFilter]);

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(() => availableTabs[0]);
  const [position, setPosition] = useState(null);
  const [draft, setDraft] = useState(() => createDraftFromFilters(filters));

  // Đảm bảo activeTab luôn hợp lệ khi đổi mode (vd: sang trang Thể loại hoặc Quốc gia)
  useEffect(() => {
    if (!availableTabs.includes(activeTab)) {
      setActiveTab(availableTabs[0]);
    }
  }, [availableTabs, activeTab]);

  // Đồng bộ draft khi URL filters thay đổi từ bên ngoài (xóa chip, chuyển danh mục, nút Back)
  const filtersSignature = JSON.stringify(filters);
  useEffect(() => {
    setDraft(createDraftFromFilters(filters));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersSignature]);

  // Tự đóng popover khi chuyển route
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (isOpen) setIsOpen(false);
    }
  }, [pathname, isOpen]);

  const closePopover = useCallback(() => {
    setIsOpen(false);
    setDraft(createDraftFromFilters(filters));
  }, [filters]);

  const computePosition = useCallback(() => {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const availableWidth = Math.max(260, viewportWidth - VIEWPORT_MARGIN * 2);
    const width = Math.min(PANEL_WIDTH, availableWidth);

    let top = FALLBACK_TOP;
    let left = VIEWPORT_MARGIN;

    const anchorEl = toggleBtnRef.current;
    if (anchorEl && anchorEl.isConnected) {
      const rect = anchorEl.getBoundingClientRect();
      const isTriggerVisible = rect.width > 0 && rect.height > 0;
      const isTriggerInView = rect.bottom >= 48 && rect.top <= viewportHeight;

      if (!isTriggerVisible || !isTriggerInView) {
        return null;
      }

      top = Math.round(rect.bottom + TRIGGER_GAP);
      const maxLeft = Math.max(
        VIEWPORT_MARGIN,
        viewportWidth - width - VIEWPORT_MARGIN,
      );
      left = Math.min(Math.max(VIEWPORT_MARGIN, Math.round(rect.left)), maxLeft);
    }

    // Dành không gian cho tab bar (~48px) + footer hành động (~60px) + lề dưới (~36px)
    const maxBodyHeight = Math.max(
      180,
      Math.min(360, viewportHeight - top - 144),
    );

    return { top, left, width, maxBodyHeight };
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) {
      setPosition(null);
      return;
    }

    const update = () => {
      const next = computePosition();
      if (!next) {
        closePopover();
        return;
      }
      setPosition(next);
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, [isOpen, computePosition, closePopover]);

  // Đóng bằng phím Escape (trả focus về nút bấm) hoặc bấm ra ngoài
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePopover();
        if (toggleBtnRef.current && toggleBtnRef.current.isConnected) {
          toggleBtnRef.current.focus();
        }
      }
    };

    const handlePointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (panelRef.current?.contains(target)) return;
      if (toggleBtnRef.current?.contains(target)) return;
      closePopover();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen, closePopover]);

  // Chỉ kích hoạt tải danh sách Thể loại & Quốc gia 1 lần khi mở bộ lọc hoặc khi có chip đang bật
  const [metaRequested, setMetaRequested] = useState(
    () => activeFilterCount > 0,
  );

  useEffect(() => {
    if ((isOpen || activeFilterCount > 0) && !metaRequested) {
      setMetaRequested(true);
    }
  }, [isOpen, activeFilterCount, metaRequested]);

  const {
    data: filterData,
    loading: metaLoading,
    error: metaError,
    refetch: refetchMeta,
  } = useFilterData(metaRequested);

  const genres = useMemo(() => filterData?.genres || [], [filterData]);
  const countries = useMemo(() => filterData?.countries || [], [filterData]);
  const years = useMemo(() => createYearOptions(), []);

  const genreNameMap = useMemo(
    () => new Map(genres.map((item) => [item.slug, item.name])),
    [genres],
  );
  const countryNameMap = useMemo(
    () => new Map(countries.map((item) => [item.slug, item.name])),
    [countries],
  );

  const toggleMultiValue = (key, value) => {
    setDraft((prev) => {
      const currentList = prev[key] || [];
      const exists = currentList.includes(value);
      const nextList = exists
        ? currentList.filter((item) => item !== value)
        : [...currentList, value];
      return { ...prev, [key]: nextList };
    });
  };

  const clearMultiGroup = (key) => {
    setDraft((prev) => ({ ...prev, [key]: [] }));
  };

  const setSingleValue = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleOpen = () => {
    if (isOpen) {
      closePopover();
    } else {
      setDraft(createDraftFromFilters(filters));
      setIsOpen(true);
    }
  };

  const handleApply = () => {
    const sanitized = {
      ...draft,
      category: showCategoryFilter ? draft.category : [],
      country: showCountryFilter ? draft.country : [],
      sort_field:
        draft.sort_field === DEFAULT_SORT_FIELD ? "" : draft.sort_field,
      sort_type: draft.sort_type === DEFAULT_SORT_TYPE ? "" : draft.sort_type,
    };
    onApply?.(sanitized);
    setIsOpen(false);
  };

  const handleReset = () => {
    setDraft(EMPTY_DRAFT);
    onReset?.();
  };

  const otherSelectedCount =
    (draft.sort_lang ? 1 : 0) +
    (draft.sort_field !== DEFAULT_SORT_FIELD ? 1 : 0) +
    (draft.sort_type !== DEFAULT_SORT_TYPE ? 1 : 0);

  const draftSelectedCount =
    (showCategoryFilter ? draft.category.length : 0) +
    (showCountryFilter ? draft.country.length : 0) +
    draft.year.length +
    otherSelectedCount;

  // Xây dựng danh sách chip hiển thị các bộ lọc đang hoạt động
  const activeChips = useMemo(() => {
    const chips = [];

    if (showCategoryFilter) {
      (filters.category || []).forEach((slug) => {
        chips.push({
          key: "category",
          value: slug,
          label: `Thể loại: ${genreNameMap.get(slug) || slug}`,
        });
      });
    }

    if (showCountryFilter) {
      (filters.country || []).forEach((slug) => {
        chips.push({
          key: "country",
          value: slug,
          label: `Quốc gia: ${countryNameMap.get(slug) || slug}`,
        });
      });
    }

    (filters.year || []).forEach((yr) => {
      chips.push({
        key: "year",
        value: yr,
        label: `Năm: ${yr}`,
      });
    });

    if (filters.sort_lang) {
      const found = SORT_LANG_OPTIONS.find(
        (opt) => opt.value === filters.sort_lang,
      );
      chips.push({
        key: "sort_lang",
        value: filters.sort_lang,
        label: `Ngôn ngữ: ${found?.label || filters.sort_lang}`,
      });
    }

    if (filters.sort_field && filters.sort_field !== DEFAULT_SORT_FIELD) {
      const found = SORT_FIELD_OPTIONS.find(
        (opt) => opt.value === filters.sort_field,
      );
      chips.push({
        key: "sort_field",
        value: filters.sort_field,
        label: `Sắp xếp: ${found?.label || filters.sort_field}`,
      });
    }

    if (filters.sort_type && filters.sort_type !== DEFAULT_SORT_TYPE) {
      const found = SORT_TYPE_OPTIONS.find(
        (opt) => opt.value === filters.sort_type,
      );
      chips.push({
        key: "sort_type",
        value: filters.sort_type,
        label: `Thứ tự: ${found?.label || filters.sort_type}`,
      });
    }

    return chips;
  }, [
    filters,
    showCategoryFilter,
    showCountryFilter,
    genreNameMap,
    countryNameMap,
  ]);

  const renderMultiSelectTab = ({
    groupKey,
    items,
    loading = false,
    error = null,
    errorMessage,
    isYearGrid = false,
  }) => {
    const selectedList = draft[groupKey] || [];

    return (
      <div
        className="movie-filter-tab-body"
        style={
          position?.maxBodyHeight
            ? { maxHeight: `${position.maxBodyHeight}px` }
            : undefined
        }
      >
        {selectedList.length > 0 && (
          <div className="movie-filter-tab-meta">
            <span>Đã chọn {selectedList.length}</span>
            <button
              type="button"
              className="movie-filter-group-clear"
              onClick={() => clearMultiGroup(groupKey)}
            >
              Bỏ chọn
            </button>
          </div>
        )}

        {loading ? (
          <Loading inline label="Đang tải danh mục..." />
        ) : error ? (
          <div className="movie-filter-status">
            <p className="movie-filter-status-text">
              {error.message || errorMessage}
            </p>
            <Button
              type="button"
              variant="link"
              className="movie-filter-retry-btn"
              onClick={refetchMeta}
            >
              Tải lại
            </Button>
          </div>
        ) : (
          <div
            className={`movie-filter-grid ${
              isYearGrid ? "movie-filter-grid--years" : ""
            }`.trim()}
          >
            {items.map((item) => {
              const value = isYearGrid ? item : item.slug;
              const label = isYearGrid ? item : item.name;
              const selected = selectedList.includes(value);

              return (
                <button
                  key={isYearGrid ? item : item.id || item._id || item.slug}
                  type="button"
                  aria-pressed={selected}
                  className={`movie-filter-option ${
                    isYearGrid ? "movie-filter-option--year" : ""
                  } ${selected ? "is-selected" : ""}`.trim()}
                  onClick={() => toggleMultiValue(groupKey, value)}
                >
                  <span className="movie-filter-option-text">{label}</span>
                  {selected && (
                    <Check
                      size={14}
                      className="movie-filter-option-check"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderOtherTab = () => (
    <div
      className="movie-filter-tab-body movie-filter-other-body"
      style={
        position?.maxBodyHeight
          ? { maxHeight: `${position.maxBodyHeight}px` }
          : undefined
      }
    >
      <div className="movie-filter-other-group">
        <div className="movie-filter-other-label" id="filter-lang-label">
          Ngôn ngữ
        </div>
        <div
          className="movie-filter-other-options"
          role="group"
          aria-labelledby="filter-lang-label"
        >
          {SORT_LANG_OPTIONS.map((opt) => {
            const selected = draft.sort_lang === opt.value;
            return (
              <button
                key={opt.value || "all-lang"}
                type="button"
                aria-pressed={selected}
                className={`movie-filter-choice ${selected ? "is-selected" : ""}`}
                onClick={() => setSingleValue("sort_lang", opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="movie-filter-other-group">
        <div className="movie-filter-other-label" id="filter-sort-field-label">
          Sắp xếp theo
        </div>
        <div
          className="movie-filter-other-options"
          role="group"
          aria-labelledby="filter-sort-field-label"
        >
          {SORT_FIELD_OPTIONS.map((opt) => {
            const selected = draft.sort_field === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                className={`movie-filter-choice ${selected ? "is-selected" : ""}`}
                onClick={() => setSingleValue("sort_field", opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="movie-filter-other-group">
        <div className="movie-filter-other-label" id="filter-sort-type-label">
          Thứ tự
        </div>
        <div
          className="movie-filter-other-options"
          role="group"
          aria-labelledby="filter-sort-type-label"
        >
          {SORT_TYPE_OPTIONS.map((opt) => {
            const selected = draft.sort_type === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                className={`movie-filter-choice ${selected ? "is-selected" : ""}`}
                onClick={() => setSingleValue("sort_type", opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const popoverPortal =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {isOpen && position && (
              <motion.div
                ref={panelRef}
                role="dialog"
                aria-modal="false"
                aria-label="Bộ lọc phim"
                className="movie-filter-popover"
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
                <div className="movie-filter-popover-tabs-wrap">
                  <Button
                    type="button"
                    variant="link"
                    className="movie-filter-popover-close"
                    onClick={closePopover}
                    aria-label="Đóng bộ lọc"
                  >
                    <X size={16} aria-hidden="true" />
                  </Button>

                  <Tabs
                    activeKey={activeTab}
                    onSelect={(k) => k && setActiveTab(k)}
                    className="movie-filter-tabs"
                  >
                    {showCategoryFilter && (
                      <Tab
                        eventKey="category"
                        title={
                          <TabTitleWithCount
                            label="Thể loại"
                            count={draft.category.length}
                          />
                        }
                      >
                        {renderMultiSelectTab({
                          groupKey: "category",
                          items: genres,
                          loading: metaLoading,
                          error: metaError,
                          errorMessage: "Không thể tải danh sách thể loại.",
                        })}
                      </Tab>
                    )}

                    {showCountryFilter && (
                      <Tab
                        eventKey="country"
                        title={
                          <TabTitleWithCount
                            label="Quốc gia"
                            count={draft.country.length}
                          />
                        }
                      >
                        {renderMultiSelectTab({
                          groupKey: "country",
                          items: countries,
                          loading: metaLoading,
                          error: metaError,
                          errorMessage: "Không thể tải danh sách quốc gia.",
                        })}
                      </Tab>
                    )}

                    <Tab
                      eventKey="year"
                      title={
                        <TabTitleWithCount
                          label="Năm phát hành"
                          shortLabel="Năm"
                          count={draft.year.length}
                        />
                      }
                    >
                      {renderMultiSelectTab({
                        groupKey: "year",
                        items: years,
                        isYearGrid: true,
                      })}
                    </Tab>

                    <Tab
                      eventKey="other"
                      title={
                        <TabTitleWithCount
                          label="Khác"
                          count={otherSelectedCount}
                        />
                      }
                    >
                      {renderOtherTab()}
                    </Tab>
                  </Tabs>
                </div>

                <div className="movie-filter-actions">
                  <button
                    type="button"
                    className="movie-filter-btn-reset"
                    onClick={handleReset}
                    disabled={
                      draftSelectedCount === 0 && activeFilterCount === 0
                    }
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Đặt lại</span>
                  </button>

                  <button
                    type="button"
                    className="movie-filter-btn-apply"
                    onClick={handleApply}
                  >
                    <Check size={15} aria-hidden="true" />
                    <span>
                      Áp dụng
                      {draftSelectedCount > 0
                        ? ` (${draftSelectedCount})`
                        : ""}
                    </span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <div className="movie-filter-wrapper">
      <div className="movie-filter-toolbar">
        <button
          ref={toggleBtnRef}
          type="button"
          className={`movie-filter-toggle-btn ${isOpen ? "is-open" : ""} ${
            activeFilterCount > 0 ? "has-active" : ""
          }`.trim()}
          onClick={handleToggleOpen}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span>Bộ lọc</span>
          {activeFilterCount > 0 && (
            <span className="movie-filter-count">{activeFilterCount}</span>
          )}
          {isOpen ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </button>

        {activeChips.length > 0 && (
          <div className="movie-filter-active-chips">
            {activeChips.map((chip) => (
              <span
                key={`${chip.key}-${chip.value}`}
                className="movie-filter-active-chip"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  className="movie-filter-active-chip-remove"
                  onClick={() => onRemoveFilter?.(chip.key, chip.value)}
                  aria-label={`Bỏ lọc ${chip.label}`}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </span>
            ))}

            <button
              type="button"
              className="movie-filter-clear-all-btn"
              onClick={handleReset}
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>Xóa tất cả</span>
            </button>
          </div>
        )}
      </div>

      {popoverPortal}
    </div>
  );
};

export default MovieFilter;
