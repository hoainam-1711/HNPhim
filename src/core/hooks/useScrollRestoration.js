import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORAGE_KEY = "hnphim_scroll_positions";
const MAX_ENTRIES = 100;
const SETTLE_MS = 250;
const MAX_WAIT_MS = 4000;
const SCROLL_TOLERANCE = 2;

const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
  "Spacebar",
]);

const loadStoredPositions = () => {
  const map = new Map();
  if (typeof window === "undefined") return map;

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return map;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const [key, value] of parsed) {
        if (typeof key === "string" && typeof value === "number" && value >= 0) {
          map.set(key, value);
        }
      }
    }
  } catch {
    // Bỏ qua lỗi đọc sessionStorage (ví dụ chế độ ẩn danh bị chặn)
  }

  return map;
};

const scrollPositions = loadStoredPositions();

const persistPositions = () => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Array.from(scrollPositions.entries())),
    );
  } catch {
    // Bỏ qua lỗi ghi sessionStorage khi đầy dung lượng
  }
};

const savePosition = (key, y) => {
  if (!key || !Number.isFinite(y)) return;
  const safeY = Math.max(0, Math.round(y));

  // Cập nhật theo thứ tự LRU để luôn giữ các lịch sử gần nhất
  if (scrollPositions.has(key)) {
    scrollPositions.delete(key);
  }
  scrollPositions.set(key, safeY);

  while (scrollPositions.size > MAX_ENTRIES) {
    const oldestKey = scrollPositions.keys().next().value;
    scrollPositions.delete(oldestKey);
  }
};

const getEntryKey = (location) =>
  location.key && location.key !== "default"
    ? location.key
    : `default:${location.pathname}${location.search}`;

/**
 * useScrollRestoration
 * Lưu vị trí cuộn theo từng history entry (location.key):
 * - PUSH / REPLACE: cuộn tức thì lên đầu trang (top: 0)
 * - POP (Back / Forward): khôi phục đúng vị trí cuộn trước đó, hỗ trợ cả trang tải dữ liệu bất đồng bộ và phân trang
 */
export function useScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const entryKey = getEntryKey(location);

  const currentKeyRef = useRef(entryKey);
  const isRestoringRef = useRef(false);

  // Tắt cơ chế tự động khôi phục cuộn mặc định của trình duyệt để tránh xung đột khi trang đang Loading
  useEffect(() => {
    if (!("scrollRestoration" in window.history)) return;
    const prevRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    return () => {
      window.history.scrollRestoration = prevRestoration;
    };
  }, []);

  // Liên tục ghi nhận vị trí cuộn của trang hiện tại (trừ lúc đang khôi phục)
  useEffect(() => {
    let persistTimer = null;

    const handleScroll = () => {
      if (isRestoringRef.current) return;
      savePosition(currentKeyRef.current, window.scrollY);

      if (persistTimer) clearTimeout(persistTimer);
      persistTimer = setTimeout(() => {
        persistPositions();
        persistTimer = null;
      }, 100);
    };

    const handlePageHide = () => {
      if (!isRestoringRef.current) {
        savePosition(currentKeyRef.current, window.scrollY);
      }
      persistPositions();
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("pagehide", handlePageHide);
      if (persistTimer) {
        clearTimeout(persistTimer);
      }
      persistPositions();
    };
  }, []);

  // Xử lý cuộn khi chuyển route hoặc nhấn Back/Forward
  useLayoutEffect(() => {
    currentKeyRef.current = entryKey;

    if (navigationType !== "POP") {
      isRestoringRef.current = false;
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      savePosition(entryKey, 0);
      persistPositions();
      return;
    }

    const targetY = scrollPositions.get(entryKey);
    if (typeof targetY !== "number" || targetY <= 0) {
      isRestoringRef.current = false;
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      return;
    }

    let isCancelled = false;
    let rafId = null;
    let settleTimer = null;
    let maxWaitTimer = null;
    let resizeObserver = null;

    isRestoringRef.current = true;

    const cleanup = () => {
      if (isCancelled) return;
      isCancelled = true;
      isRestoringRef.current = false;

      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (settleTimer !== null) {
        clearTimeout(settleTimer);
        settleTimer = null;
      }
      if (maxWaitTimer !== null) {
        clearTimeout(maxWaitTimer);
        maxWaitTimer = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }

      window.removeEventListener("wheel", handleUserInterrupt);
      window.removeEventListener("touchstart", handleUserInterrupt);
      window.removeEventListener("pointerdown", handleUserInterrupt);
      window.removeEventListener("keydown", handleKeyInterrupt);
    };

    const handleUserInterrupt = () => {
      cleanup();
    };

    const handleKeyInterrupt = (event) => {
      if (SCROLL_KEYS.has(event.key)) {
        cleanup();
      }
    };

    const attemptRestore = () => {
      if (isCancelled) return;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );

      if (maxScroll >= targetY - SCROLL_TOLERANCE) {
        window.scrollTo({ top: targetY, left: 0, behavior: "auto" });

        if (settleTimer === null) {
          settleTimer = setTimeout(() => {
            settleTimer = null;
            if (isCancelled) return;

            const settledMax = Math.max(
              0,
              document.documentElement.scrollHeight - window.innerHeight,
            );

            if (settledMax >= targetY - SCROLL_TOLERANCE) {
              window.scrollTo({ top: targetY, left: 0, behavior: "auto" });
              cleanup();
            }
          }, SETTLE_MS);
        }
      } else if (settleTimer !== null) {
        // Trang vừa chuyển sang trạng thái Loading (ngắn lại) -> hủy settle để tiếp tục chờ dữ liệu xong
        clearTimeout(settleTimer);
        settleTimer = null;
      }
    };

    window.addEventListener("wheel", handleUserInterrupt, { passive: true });
    window.addEventListener("touchstart", handleUserInterrupt, {
      passive: true,
    });
    window.addEventListener("pointerdown", handleUserInterrupt, {
      passive: true,
    });
    window.addEventListener("keydown", handleKeyInterrupt);

    attemptRestore();
    rafId = requestAnimationFrame(attemptRestore);

    if (typeof ResizeObserver !== "undefined" && document.body) {
      resizeObserver = new ResizeObserver(() => {
        if (isCancelled) return;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(attemptRestore);
      });
      resizeObserver.observe(document.body);
    }

    maxWaitTimer = setTimeout(() => {
      if (!isCancelled) {
        window.scrollTo({ top: targetY, left: 0, behavior: "auto" });
        cleanup();
      }
    }, MAX_WAIT_MS);

    return cleanup;
  }, [entryKey, navigationType]);
}

export default useScrollRestoration;
