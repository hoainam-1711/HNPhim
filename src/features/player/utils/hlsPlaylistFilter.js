import Hls from "hls.js";
import { AD_FILTER_CONFIG } from "./playerConstants.js";

const SEGMENT_SCOPED_TAGS = [
  "#EXTINF:",
  "#EXT-X-BYTERANGE:",
  "#EXT-X-PROGRAM-DATE-TIME:",
  "#EXT-X-BITRATE:",
];

// Thư mục vá/re-encode cảnh phim bình thường (ví dụ convertv7/Kq26ERuE.ts) — không phải quảng cáo
const MOVIE_PATCH_DIR_PATTERN = /(^|\/)convertv\d+(\/|$)/i;
const EXTERNAL_OR_ABSOLUTE_URI_PATTERN = /^(https?:\/\/|\/)/i;
const SEQUENTIAL_AD_FILENAME_PATTERN = /(^|\/)(segment_\d+|(ad|ads|adjump)[_-][^/]+)\.(ts|m4s|mp4)$/i;
const KEY_METHOD_NONE_PATTERN = /^#EXT-X-KEY:.*METHOD=NONE\b/i;

const isSegmentScopedTag = (line) =>
  SEGMENT_SCOPED_TAGS.some((prefix) => line.startsWith(prefix));

const parseExtinfDuration = (tags) => {
  for (const tag of tags) {
    if (tag.startsWith("#EXTINF:")) {
      const value = parseFloat(tag.slice(8).split(",")[0]);
      if (Number.isFinite(value) && value > 0) return value;
    }
  }
  return 0;
};

/**
 * Chuẩn hóa đường dẫn thư mục chứa phân đoạn (.ts/.m4s) để phân biệt luồng phim chính
 * với các đoạn quảng cáo chèn ngang từ thư mục/path khác (ví dụ /v9/<hash>/segment_0001.ts).
 */
const getSegmentDirKey = (uri) => {
  const cleanUri = uri.split(/[?#]/)[0].trim();
  const lastSlash = cleanUri.lastIndexOf("/");
  return lastSlash !== -1 ? cleanUri.slice(0, lastSlash) : ".";
};

const isExternalOrAbsoluteUri = (uri) =>
  EXTERNAL_OR_ABSOLUTE_URI_PATTERN.test(uri.split(/[?#]/)[0].trim());

const isSequentialAdFilename = (uri) =>
  SEQUENTIAL_AD_FILENAME_PATTERN.test(uri.split(/[?#]/)[0].trim());

const createEmptyBlock = () => ({
  entries: [],
  segments: [],
  duration: 0,
  hasKeyNone: false,
  dirKeys: new Set(),
});

/**
 * Tách media playlist thành header, danh sách các Discontinuity Block và footer.
 */
const parsePlaylistBlocks = (playlistText) => {
  const lines = playlistText.split(/\r?\n/);
  const headerLines = [];
  const blocks = [];
  const footerLines = [];

  let inBody = false;
  let pendingSegmentTags = [];
  let currentBlock = createEmptyBlock();

  const flushPendingTagsToBlock = () => {
    if (pendingSegmentTags.length === 0) return;
    for (const tag of pendingSegmentTags) {
      currentBlock.entries.push({ type: "tag", line: tag });
    }
    pendingSegmentTags = [];
  };

  const finalizeCurrentBlock = () => {
    flushPendingTagsToBlock();
    if (currentBlock.entries.length > 0) {
      blocks.push(currentBlock);
      currentBlock = createEmptyBlock();
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line === "#EXT-X-ENDLIST") {
      footerLines.push(line);
      continue;
    }

    if (!inBody) {
      if (isSegmentScopedTag(line) || line === "#EXT-X-DISCONTINUITY") {
        inBody = true;
      } else {
        headerLines.push(line);
        continue;
      }
    }

    if (line === "#EXT-X-DISCONTINUITY") {
      finalizeCurrentBlock();
    } else if (isSegmentScopedTag(line)) {
      pendingSegmentTags.push(line);
    } else if (line.startsWith("#")) {
      flushPendingTagsToBlock();
      currentBlock.entries.push({ type: "tag", line });
      if (KEY_METHOD_NONE_PATTERN.test(line)) {
        currentBlock.hasKeyNone = true;
      }
    } else {
      const duration = parseExtinfDuration(pendingSegmentTags);
      const dirKey = getSegmentDirKey(line);
      const segment = {
        type: "segment",
        tags: pendingSegmentTags,
        uri: line,
        dirKey,
        duration,
      };
      currentBlock.entries.push(segment);
      currentBlock.segments.push(segment);
      currentBlock.duration += duration;
      currentBlock.dirKeys.add(dirKey);
      pendingSegmentTags = [];
    }
  }

  finalizeCurrentBlock();

  return { headerLines, blocks, footerLines };
};

/**
 * Xác định luồng phim chính (dominantDirKey) dựa theo tổng thời lượng,
 * kèm đặc trưng đường dẫn và tên file của luồng phim chính.
 */
const analyzeDominantStream = (blocks) => {
  const dirDurations = new Map();
  let totalSegments = 0;
  let totalDuration = 0;

  for (const block of blocks) {
    for (const seg of block.segments) {
      totalSegments += 1;
      totalDuration += seg.duration;
      dirDurations.set(seg.dirKey, (dirDurations.get(seg.dirKey) || 0) + seg.duration);
    }
  }

  let dominantDirKey = null;
  let dominantDuration = 0;
  for (const [dirKey, dur] of dirDurations.entries()) {
    if (dur > dominantDuration) {
      dominantDuration = dur;
      dominantDirKey = dirKey;
    }
  }

  let dominantCount = 0;
  let dominantRelativeCount = 0;
  let dominantSequentialCount = 0;

  if (dominantDirKey !== null) {
    for (const block of blocks) {
      for (const seg of block.segments) {
        if (seg.dirKey !== dominantDirKey) continue;
        dominantCount += 1;
        if (!isExternalOrAbsoluteUri(seg.uri)) dominantRelativeCount += 1;
        if (isSequentialAdFilename(seg.uri)) dominantSequentialCount += 1;
      }
    }
  }

  return {
    totalSegments,
    totalDuration,
    dominantDirKey,
    dominantDuration,
    dominantIsRelative: dominantCount > 0 && dominantRelativeCount / dominantCount >= 0.8,
    dominantUsesSequentialName:
      dominantCount > 0 && dominantSequentialCount / dominantCount >= 0.5,
  };
};

/**
 * Đánh giá một Discontinuity Block có phải quảng cáo SSAI chèn ngang hay không.
 */
const isAdBlock = (block, index, blocks, dominantInfo, config) => {
  const { segments, duration, hasKeyNone, dirKeys } = block;
  const { dominantDirKey, dominantIsRelative, dominantUsesSequentialName } = dominantInfo;

  // 1. Block quảng cáo phải liền mạch đủ số segment và nằm trong ngưỡng thời lượng quảng cáo
  if (segments.length < config.MIN_AD_BLOCK_SEGMENTS) return false;
  if (
    duration < config.MIN_AD_BLOCK_DURATION_SEC ||
    duration > config.MAX_AD_BLOCK_DURATION_SEC
  ) {
    return false;
  }

  // 2. Toàn bộ segment trong block phải khác thư mục phim chính và không phải thư mục vá phim (convertv7/...)
  if (dirKeys.has(dominantDirKey)) return false;
  for (const dirKey of dirKeys) {
    if (MOVIE_PATCH_DIR_PATTERN.test(dirKey)) return false;
  }

  // 3. Phải nằm kẹp giữa luồng phim chính (có dominantDirKey ở cả trước và sau block)
  const hasMainBefore = blocks
    .slice(0, index)
    .some((b) => b.dirKeys.has(dominantDirKey));
  const hasMainAfter = blocks
    .slice(index + 1)
    .some((b) => b.dirKeys.has(dominantDirKey));
  if (!hasMainBefore || !hasMainAfter) return false;

  // 4. Có ít nhất 1 dấu hiệu SSAI rõ ràng
  const hasExternalOrAbsoluteMismatch =
    dominantIsRelative && segments.every((seg) => isExternalOrAbsoluteUri(seg.uri));
  const hasSequentialNameMismatch =
    !dominantUsesSequentialName &&
    segments.every((seg) => isSequentialAdFilename(seg.uri));

  return hasKeyNone || hasExternalOrAbsoluteMismatch || hasSequentialNameMismatch;
};

/**
 * Lọc bỏ các Discontinuity Block quảng cáo chèn ngang khỏi media playlist (.m3u8).
 * Luôn giữ nguyên master playlist, các cụm vá phim (như convertv7/) và cảnh phim bình thường.
 */
export const filterInjectedSegments = (playlistText, customConfig = null) => {
  try {
    if (
      typeof playlistText !== "string" ||
      !playlistText.includes("#EXTINF:") ||
      playlistText.includes("#EXT-X-STREAM-INF")
    ) {
      return playlistText;
    }

    const config = customConfig
      ? { ...AD_FILTER_CONFIG, ...customConfig }
      : AD_FILTER_CONFIG;

    const { headerLines, blocks, footerLines } = parsePlaylistBlocks(playlistText);
    const dominantInfo = analyzeDominantStream(blocks);

    if (
      dominantInfo.totalSegments < config.MIN_TOTAL_SEGMENTS ||
      dominantInfo.totalDuration <= 0 ||
      !dominantInfo.dominantDirKey ||
      dominantInfo.dominantDuration / dominantInfo.totalDuration <
        config.MIN_DOMINANT_DURATION_RATIO
    ) {
      return playlistText;
    }

    const removedIndexes = new Set();
    let removedDuration = 0;

    blocks.forEach((block, index) => {
      if (isAdBlock(block, index, blocks, dominantInfo, config)) {
        removedIndexes.add(index);
        removedDuration += block.duration;
      }
    });

    // An toàn: không xóa nếu không có block quảng cáo hoặc vượt quá tỷ lệ thời lượng cho phép
    if (
      removedIndexes.size === 0 ||
      removedDuration / dominantInfo.totalDuration > config.MAX_TOTAL_REMOVED_DURATION_RATIO
    ) {
      return playlistText;
    }

    const keptBlocks = blocks.filter((_, index) => !removedIndexes.has(index));
    const outputLines = [...headerLines];

    keptBlocks.forEach((block, blockIdx) => {
      if (blockIdx > 0) {
        outputLines.push("#EXT-X-DISCONTINUITY");
      }
      for (const entry of block.entries) {
        if (entry.type === "segment") {
          outputLines.push(...entry.tags, entry.uri);
        } else {
          outputLines.push(entry.line);
        }
      }
    });

    outputLines.push(...footerLines);
    return outputLines.join("\n");
  } catch {
    return playlistText;
  }
};

/**
 * Custom pLoader cho hls.js kế thừa loader mặc định,
 * tự động lọc bỏ các block quảng cáo chèn ngang trước khi hls.js parse playlist.
 */
export class AdFilterPlaylistLoader extends Hls.DefaultConfig.loader {
  load(context, config, callbacks) {
    const originalOnSuccess = callbacks.onSuccess;
    const wrappedCallbacks = {
      ...callbacks,
      onSuccess: (response, stats, ctx, networkDetails) => {
        if (typeof response?.data === "string") {
          const filteredData = filterInjectedSegments(response.data);
          originalOnSuccess(
            { ...response, data: filteredData },
            stats,
            ctx,
            networkDetails,
          );
          return;
        }
        originalOnSuccess(response, stats, ctx, networkDetails);
      },
    };
    super.load(context, config, wrappedCallbacks);
  }
}

export default AdFilterPlaylistLoader;
