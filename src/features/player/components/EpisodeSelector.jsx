import "./EpisodeSelector.css";
import { useState, useMemo, useEffect, useRef, memo } from "react";
import { Check, ChevronDown } from "lucide-react";
import { EPISODES_PER_CHUNK } from "../utils/playerConstants";

/**
 * Rút gọn nhãn khoảng tập: "Tập 01" & "Tập 100" -> "Tập 01 – 100"
 */
const formatChunkLabel = (startEp, endEp) => {
  const startStr = String(startEp ?? "").trim();
  const endStr = String(endEp ?? "").trim();

  if (!startStr || !endStr || startStr === endStr) {
    return startStr || endStr;
  }

  const tapPrefixRegex = /^tập\s+/i;
  if (tapPrefixRegex.test(startStr) && tapPrefixRegex.test(endStr)) {
    return `${startStr} – ${endStr.replace(tapPrefixRegex, "")}`;
  }

  return `${startStr} – ${endStr}`;
};

/**
 * 1. Nút tập phim nhỏ được bọc React.memo
 * Chỉ re-render nút cũ vừa bỏ chọn và nút mới được active
 */
const EpisodeItem = memo(function EpisodeItem({ ep, isSelected, onSelect }) {
  return (
    <button
      type="button"
      className={`episode-item ${isSelected ? "active" : ""}`.trim()}
      aria-current={isSelected ? "true" : undefined}
      onClick={() => onSelect?.(ep)}
    >
      {ep.name}
    </button>
  );
});

/**
 * 2. Dropdown gọn gàng dùng chung cho Server (Vietsub / Lồng Tiếng) và Khoảng tập
 */
const OptionDropdown = memo(function OptionDropdown({
  options,
  selectedIndex,
  onSelect,
  triggerAriaLabel,
  listAriaLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, {
      passive: true,
    });
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const activeOption = options[selectedIndex] || options[0];
  if (!activeOption) return null;

  return (
    <div className="episode-chunk-dropdown" ref={dropdownRef}>
      <button
        type="button"
        className={`episode-chunk-trigger ${isOpen ? "is-open" : ""}`.trim()}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={triggerAriaLabel}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="episode-chunk-trigger-label">
          {activeOption.label}
        </span>
        <ChevronDown
          size={14}
          className="episode-chunk-chevron"
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          className="episode-chunk-menu"
          role="listbox"
          aria-label={listAriaLabel}
        >
          {options.map((option, idx) => {
            const isActive = selectedIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                role="option"
                aria-selected={isActive}
                className={`episode-chunk-option ${isActive ? "active" : ""}`.trim()}
                onClick={() => {
                  onSelect?.(idx);
                  setIsOpen(false);
                }}
              >
                <span>{option.label}</span>
                {isActive && (
                  <Check
                    size={14}
                    className="episode-chunk-check"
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
});

/**
 * 3. EpisodeSelector
 * Component hợp nhất quản lý:
 * - Hàng tiêu đề đồng bộ (Tiêu đề + số tập | Dropdown Server + Dropdown khoảng tập)
 * - Lưới tập phim tinh gọn với trạng thái active rõ ràng
 * Dùng chung cho cả MovieDetailPage (layout="wide") và WatchPage (layout="sidebar" / "wide").
 */
export const EpisodeSelector = ({
  episodesList = [],
  selectedServer = 0,
  onSelectServer,
  serverData,
  handleWatchMovie,
  onSelectEpisode,
  currentEpSlug,
  pageType = "detail",
  layout,
}) => {
  const onEpisodeClick = handleWatchMovie || onSelectEpisode;
  const resolvedLayout = layout || (pageType === "watch" ? "sidebar" : "wide");
  const [selectedChunkIndex, setSelectedChunkIndex] = useState(0);

  const serverOptions = useMemo(
    () =>
      episodesList.map((server, idx) => ({
        label: server.server_name || `Server ${idx + 1}`,
      })),
    [episodesList],
  );

  // Xác định danh sách tập: ưu tiên prop serverData, fallback theo episodesList[selectedServer]
  const effectiveServerData = useMemo(() => {
    if (serverData && serverData.length > 0) return serverData;
    const currentServer = episodesList[selectedServer] || episodesList[0];
    return currentServer?.server_data || [];
  }, [serverData, episodesList, selectedServer]);

  // Chia danh sách tập thành từng nhóm 100 tập
  const episodeChunks = useMemo(() => {
    if (!effectiveServerData?.length) return [];

    const chunks = [];
    for (let i = 0; i < effectiveServerData.length; i += EPISODES_PER_CHUNK) {
      const chunk = effectiveServerData.slice(i, i + EPISODES_PER_CHUNK);
      const startEp = chunk[0]?.name || i + 1;
      const endEp = chunk[chunk.length - 1]?.name || i + chunk.length;

      chunks.push({
        label: formatChunkLabel(startEp, endEp),
        data: chunk,
      });
    }
    return chunks;
  }, [effectiveServerData]);

  // Reset chunk nếu chuyển server có ít nhóm hơn
  useEffect(() => {
    if (selectedChunkIndex >= episodeChunks.length && episodeChunks.length > 0) {
      setSelectedChunkIndex(0);
    }
  }, [episodeChunks.length, selectedChunkIndex]);

  // Đồng bộ khoảng tập với tập đang xem
  useEffect(() => {
    if (!currentEpSlug || !episodeChunks.length) return;

    const chunkIndex = episodeChunks.findIndex((chunk) =>
      chunk.data.some(
        (ep) => ep.slug === currentEpSlug || ep.name === currentEpSlug,
      ),
    );

    if (chunkIndex !== -1) {
      setSelectedChunkIndex(chunkIndex);
    }
  }, [currentEpSlug, episodeChunks]);

  if (pageType === "detail" && (!episodesList || episodesList.length === 0)) {
    return null;
  }

  const totalEpisodes = effectiveServerData.length;
  const currentChunkEpisodes = episodeChunks[selectedChunkIndex]?.data || [];
  const hasMultipleChunks = episodeChunks.length > 1;
  const hasMultipleServers = episodesList.length > 1;

  const headerContent = (
    <div className="episode-header">
      <div className="episode-header-title-group">
        <h2 className="episode-panel-title">Danh sách tập</h2>
        {totalEpisodes > 0 && (
          <span className="episode-count">{totalEpisodes} tập</span>
        )}
      </div>

      {(hasMultipleChunks || hasMultipleServers) && (
        <div className="episode-header-controls">
          {hasMultipleChunks && (
            <OptionDropdown
              options={episodeChunks}
              selectedIndex={selectedChunkIndex}
              onSelect={setSelectedChunkIndex}
              triggerAriaLabel="Chọn khoảng tập phim"
              listAriaLabel="Danh sách khoảng tập"
            />
          )}
          
          {hasMultipleServers && (
            <OptionDropdown
              options={serverOptions}
              selectedIndex={selectedServer}
              onSelect={onSelectServer}
              triggerAriaLabel="Chọn server"
              listAriaLabel="Danh sách server"
            />
          )}
        </div>
      )}
    </div>
  );

  const gridContent = !effectiveServerData?.length ? (
    <p className="episode-empty">Chưa có danh sách tập phim.</p>
  ) : (
    <div className={`episode-selector episode-selector--${resolvedLayout}`}>
      <div className="episode-list">
        {currentChunkEpisodes.map((ep, idx) => {
          const isSelected =
            Boolean(currentEpSlug) &&
            (currentEpSlug === ep.slug || currentEpSlug === ep.name);

          return (
            <EpisodeItem
              key={ep.slug || idx}
              ep={ep}
              isSelected={isSelected}
              onSelect={onEpisodeClick}
            />
          );
        })}
      </div>
    </div>
  );

  // Chế độ sidebar trong WatchPage mặc định (nằm bên trong surface của .watch-sidebar-panel)
  if (resolvedLayout === "sidebar") {
    return (
      <div className="episode-sidebar-inner">
        {headerContent}
        <div className="episode-sidebar-body">{gridContent}</div>
      </div>
    );
  }

  // Chế độ wide cho MovieDetailPage và WatchPage (Chế độ Rạp phim)
  return (
    <section className="episode-panel" aria-label="Danh sách tập phim">
      {headerContent}
      <div className="episode-panel-body">{gridContent}</div>
    </section>
  );
};

export default memo(EpisodeSelector);
