import { useCallback, useEffect, useState } from "react";
import { useLocalStorage } from "@/core/hooks";
import {
  KEYBOARD_SHORTCUTS,
  THEATER_MODE_KEY,
} from "../utils/playerConstants";

const THEATER_MEDIA_QUERY = "(min-width: 1200px)";

const getIsDesktopViewport = () => {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(THEATER_MEDIA_QUERY).matches;
};

/**
 * useTheaterMode
 * Quản lý trạng thái Chế độ Rạp phim (lưu trong localStorage), kiểm tra ngưỡng viewport >= 1200px
 * và phím tắt T. Chỉ kích hoạt khi màn hình >= 1200px và `enabled` là true (nguồn M3U8).
 */
export const useTheaterMode = ({ enabled = true } = {}) => {
  const [isTheaterMode, setTheaterMode] = useLocalStorage(
    THEATER_MODE_KEY,
    false,
  );
  const [isTheaterSupported, setIsTheaterSupported] =
    useState(getIsDesktopViewport);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;

    const mediaQuery = window.matchMedia(THEATER_MEDIA_QUERY);
    const handleChange = (event) => {
      setIsTheaterSupported(event.matches);
    };

    setIsTheaterSupported(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const toggleTheaterMode = useCallback(() => {
    setTheaterMode((prev) => !prev);
  }, [setTheaterMode]);

  useEffect(() => {
    if (!enabled || !isTheaterSupported) return;

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const activeElement = document.activeElement;
      const isInput =
        activeElement &&
        (activeElement.tagName === "INPUT" ||
          activeElement.tagName === "TEXTAREA" ||
          activeElement.tagName === "SELECT" ||
          activeElement.isContentEditable);

      if (isInput) return;

      if (event.code === KEYBOARD_SHORTCUTS.KEY_T) {
        event.preventDefault();
        toggleTheaterMode();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, isTheaterSupported, toggleTheaterMode]);

  const savedTheaterMode = Boolean(isTheaterMode);

  return {
    isTheaterMode: savedTheaterMode,
    isTheaterSupported,
    isTheaterActive: savedTheaterMode && isTheaterSupported,
    setTheaterMode,
    toggleTheaterMode,
  };
};

export default useTheaterMode;
