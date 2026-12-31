import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Dropdown } from "react-bootstrap";
import {
  ChevronLeft,
  ChevronRight,
  FastForward,
  Gauge,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import { PLAYBACK_RATES } from "../utils/playerConstants";

const MOBILE_SHEET_QUERY = "(max-width: 459.98px)";

const useIsMobileSheet = () => {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(MOBILE_SHEET_QUERY).matches
      : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mediaQuery = window.matchMedia(MOBILE_SHEET_QUERY);
    const handleChange = (event) => setIsMobile(event.matches);

    setIsMobile(mediaQuery.matches);
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  return isMobile;
};

/**
 * PlayerSettingsMenu
 * Desktop (>= 460px): Dropdown cài đặt trong player.
 * Mobile (< 460px): Bottom sheet trượt từ đáy màn hình (giống YouTube mobile).
 */
export const PlayerSettingsMenu = ({
  playbackRate = 1,
  handleSpeedChange,
  qualities = [],
  currentQuality = -1,
  handleQualityChange,
  isAutoSkip = true,
  toggleAutoSkip,
}) => {
  const [menuState, setMenuState] = useState("main");
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [sheetAnchor, setSheetAnchor] = useState(null);
  const triggerWrapRef = useRef(null);
  const isMobileSheet = useIsMobileSheet();

  const speedLabel = playbackRate === 1 ? "Chuẩn" : `${playbackRate}x`;
  const qualityLabel =
    currentQuality === -1
      ? "Tự động"
      : `${qualities[currentQuality]?.height}p`;

  const updateSheetAnchor = useCallback(() => {
    if (typeof document === "undefined" || document.fullscreenElement) {
      setSheetAnchor(null);
      return;
    }

    const playerFrame = triggerWrapRef.current?.closest(".video-controls");
    if (!playerFrame) {
      setSheetAnchor(null);
      return;
    }

    const rect = playerFrame.getBoundingClientRect();
    setSheetAnchor({
      top: Math.max(8, rect.bottom + 8),
      left: rect.left,
      width: rect.width,
    });
  }, []);

  const closeSheet = useCallback(() => {
    setIsSheetOpen(false);
    setMenuState("main");
  }, []);

  const openSheet = useCallback(() => {
    setMenuState("main");
    updateSheetAnchor();
    setIsSheetOpen(true);
  }, [updateSheetAnchor]);

  // Đóng modal khi chuyển sang màn hình lớn
  useEffect(() => {
    if (!isMobileSheet && isSheetOpen) {
      setIsSheetOpen(false);
      setMenuState("main");
    }
  }, [isMobileSheet, isSheetOpen]);

  // Hỗ trợ phím Escape và giữ vị trí modal ngay dưới khung video khi cuộn/đổi kích thước
  useEffect(() => {
    if (!isSheetOpen) return undefined;

    updateSheetAnchor();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeSheet();
    };

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", updateSheetAnchor, { passive: true });
    window.addEventListener("resize", updateSheetAnchor);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", updateSheetAnchor);
      window.removeEventListener("resize", updateSheetAnchor);
    };
  }, [isSheetOpen, closeSheet, updateSheetAnchor]);

  if (isMobileSheet) {
    const portalTarget =
      typeof document !== "undefined"
        ? document.fullscreenElement || document.body
        : null;

    const anchoredStyle = sheetAnchor
      ? {
          position: "fixed",
          top: `${sheetAnchor.top}px`,
          left: `${sheetAnchor.left}px`,
          width: `${sheetAnchor.width}px`,
          maxWidth: `${sheetAnchor.width}px`,
        }
      : undefined;

    return (
      <div ref={triggerWrapRef} className="player-settings-wrapper">
        <Button
          variant="link"
          className="settings-dropdown-toggle"
          onClick={openSheet}
          title="Cài đặt"
          aria-label="Cài đặt"
          aria-expanded={isSheetOpen}
          aria-haspopup="dialog"
        >
          <Settings />
        </Button>

        {isSheetOpen &&
          portalTarget &&
          createPortal(
            <div
              className={`player-settings-sheet-backdrop ${
                sheetAnchor ? "is-anchored" : ""
              }`}
              onClick={closeSheet}
            >
              <div
                className={`player-settings-sheet ${
                  sheetAnchor ? "is-anchored" : ""
                }`}
                style={anchoredStyle}
                role="dialog"
                aria-modal="true"
                aria-label="Cài đặt trình phát"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="player-settings-sheet-handle" aria-hidden="true" />

                {menuState === "main" && (
                  <div className="player-settings-sheet-list">
                    <button
                      type="button"
                      className="player-settings-sheet-row"
                      onClick={() => setMenuState("quality")}
                    >
                      <span className="player-settings-sheet-row-left">
                        <SlidersHorizontal size={16} />
                        <span>Chất lượng</span>
                      </span>
                      <span className="player-settings-sheet-row-right">
                        <span>{qualityLabel}</span>
                        <ChevronRight size={15} />
                      </span>
                    </button>

                    <button
                      type="button"
                      className="player-settings-sheet-row"
                      onClick={() => setMenuState("speed")}
                    >
                      <span className="player-settings-sheet-row-left">
                        <Gauge size={16} />
                        <span>Tốc độ phát</span>
                      </span>
                      <span className="player-settings-sheet-row-right">
                        <span>{speedLabel}</span>
                        <ChevronRight size={15} />
                      </span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isAutoSkip}
                      className="player-settings-sheet-row"
                      onClick={toggleAutoSkip}
                    >
                      <span className="player-settings-sheet-row-left">
                        <FastForward size={16} />
                        <span>Auto Skip</span>
                      </span>
                      <span
                        className={`player-settings-switch player-settings-switch--sm ${
                          isAutoSkip ? "is-on" : ""
                        }`}
                        aria-hidden="true"
                      >
                        <span className="player-settings-switch-thumb" />
                      </span>
                    </button>
                  </div>
                )}

                {menuState === "speed" && (
                  <div className="player-settings-sheet-submenu">
                    <button
                      type="button"
                      className="player-settings-sheet-header"
                      onClick={() => setMenuState("main")}
                    >
                      <ChevronLeft size={16} />
                      <span>Tốc độ phát</span>
                    </button>

                    <div className="player-settings-sheet-quality-options">
                      {PLAYBACK_RATES.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          className={`player-settings-sheet-quality-option ${
                            playbackRate === rate ? "active" : ""
                          }`}
                          onClick={() => {
                            handleSpeedChange(rate);
                            closeSheet();
                          }}
                        >
                          {rate === 1 ? "Chuẩn" : `${rate}x`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {menuState === "quality" && (
                  <div className="player-settings-sheet-submenu">
                    <button
                      type="button"
                      className="player-settings-sheet-header"
                      onClick={() => setMenuState("main")}
                    >
                      <ChevronLeft size={16} />
                      <span>Chất lượng</span>
                    </button>

                    <div className="player-settings-sheet-quality-options">
                      <button
                        type="button"
                        className={`player-settings-sheet-quality-option ${
                          currentQuality === -1 ? "active" : ""
                        }`}
                        onClick={() => {
                          handleQualityChange(-1);
                          closeSheet();
                        }}
                      >
                        Tự động
                      </button>

                      {qualities.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`player-settings-sheet-quality-option ${
                            currentQuality === item.id ? "active" : ""
                          }`}
                          onClick={() => {
                            handleQualityChange(item.id);
                            closeSheet();
                          }}
                        >
                          {item.height}p
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>,
            portalTarget,
          )}
      </div>
    );
  }

  return (
    <Dropdown
      className="player-settings-wrapper"
      autoClose="outside"
      onToggle={(isOpen) => !isOpen && setMenuState("main")}
    >
      <Dropdown.Toggle
        variant="link"
        className="settings-dropdown-toggle"
        title="Cài đặt"
        aria-label="Cài đặt"
      >
        <Settings />
      </Dropdown.Toggle>

      <Dropdown.Menu className="settings-dropdown-menu">
        {/* Menu chính */}
        {menuState === "main" && (
          <>
            <Dropdown.Item
              className="settings-dropdown-item"
              onClick={() => setMenuState("quality")}
            >
              <span className="settings-item-label">
                <SlidersHorizontal size={16} />
                <span>Chất lượng</span>
              </span>
              <span className="settings-value">
                {qualityLabel}
                <ChevronRight />
              </span>
            </Dropdown.Item>

            <Dropdown.Item
              className="settings-dropdown-item"
              onClick={() => setMenuState("speed")}
            >
              <span className="settings-item-label">
                <Gauge size={16} />
                <span>Tốc độ phát</span>
              </span>
              <span className="settings-value">
                {speedLabel}
                <ChevronRight />
              </span>
            </Dropdown.Item>

            {/* Toggle Auto Skip */}
            <Dropdown.Item
              as="button"
              role="switch"
              aria-checked={isAutoSkip}
              className="settings-dropdown-item"
              onClick={toggleAutoSkip}
              title="Tự động lọc phân đoạn quảng cáo trong luồng HLS"
            >
              <span className="settings-item-label">
                <FastForward size={16} />
                <span>Auto Skip</span>
              </span>
              <span
                className={`player-settings-switch player-settings-switch--sm ${
                  isAutoSkip ? "is-on" : ""
                }`}
                aria-hidden="true"
              >
                <span className="player-settings-switch-thumb" />
              </span>
            </Dropdown.Item>
          </>
        )}

        {/* Submenu chọn tốc độ */}
        {menuState === "speed" && (
          <>
            <div
              className="settings-submenu-header"
              onClick={() => setMenuState("main")}
            >
              <ChevronLeft />
              <strong>Tốc độ phát</strong>
            </div>

            <div className="quality-options">
              {PLAYBACK_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  className={`quality-option ${
                    playbackRate === rate ? "active" : ""
                  }`}
                  onClick={() => handleSpeedChange(rate)}
                >
                  {rate === 1 ? "Chuẩn" : `${rate}x`}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Submenu chọn chất lượng */}
        {menuState === "quality" && (
          <>
            <div
              className="settings-submenu-header"
              onClick={() => setMenuState("main")}
            >
              <ChevronLeft />
              <strong>Chất lượng</strong>
            </div>

            <div className="quality-options">
              {/* Tùy chọn Tự động */}
              <button
                type="button"
                className={`quality-option ${
                  currentQuality === -1 ? "active" : ""
                }`}
                onClick={() => handleQualityChange(-1)}
              >
                Tự động
              </button>

              {/* Danh sách các độ phân giải tìm thấy từ HLS */}
              {qualities.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`quality-option ${
                    currentQuality === item.id ? "active" : ""
                  }`}
                  onClick={() => handleQualityChange(item.id)}
                >
                  {item.height}p
                </button>
              ))}
            </div>
          </>
        )}
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default PlayerSettingsMenu;
