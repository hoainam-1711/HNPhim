import { useCallback } from "react";
import { useLocalStorage } from "@/core/hooks";
import { AUTO_SKIP_KEY } from "../utils/playerConstants";

/**
 * useAutoSkip
 * Quản lý trạng thái bật/tắt tính năng lọc phân đoạn quảng cáo chèn ngang trong playlist HLS (hlsPlaylistFilter)
 */
export const useAutoSkip = () => {
  const [isAutoSkip, setIsAutoSkip] = useLocalStorage(AUTO_SKIP_KEY, true);

  const toggleAutoSkip = useCallback(() => {
    setIsAutoSkip((prev) => !prev);
  }, [setIsAutoSkip]);

  return {
    isAutoSkip: Boolean(isAutoSkip),
    toggleAutoSkip,
  };
};

export default useAutoSkip;
