import Hls from "hls.js";

const SEGMENT_SCOPED_TAGS = [
  "#EXTINF:",
  "#EXT-X-BYTERANGE:",
  "#EXT-X-PROGRAM-DATE-TIME:",
  "#EXT-X-BITRATE:",
];

const isSegmentScopedTag = (line) =>
  SEGMENT_SCOPED_TAGS.some((prefix) => line.startsWith(prefix));

/**
 * Chuẩn hóa đường dẫn thư mục chứa phân đoạn (.ts/.m4s) để nhận diện luồng phim chính
 * so với các đoạn quảng cáo chèn ngang từ thư mục/path khác (ví dụ /v9/<hash>/segment_0001.ts).
 */
const getSegmentDirKey = (uri) => {
  const cleanUri = uri.split(/[?#]/)[0].trim();
  const lastSlash = cleanUri.lastIndexOf("/");
  return lastSlash !== -1 ? cleanUri.slice(0, lastSlash) : ".";
};

/**
 * Lọc bỏ các phân đoạn quảng cáo/bumper chèn ngang khác thư mục gốc khỏi media playlist (.m3u8).
 * Luôn giữ nguyên master playlist và chỉ lọc khi có thư mục phim chính rõ ràng (>= 65% phân đoạn).
 */
export const filterInjectedSegments = (playlistText) => {
  try {
    if (
      typeof playlistText !== "string" ||
      !playlistText.includes("#EXTINF:") ||
      playlistText.includes("#EXT-X-STREAM-INF")
    ) {
      return playlistText;
    }

    const lines = playlistText.split(/\r?\n/);
    const headerLines = [];
    const items = [];
    const footerLines = [];

    let inBody = false;
    let pendingSegmentTags = [];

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
        if (pendingSegmentTags.length > 0) {
          for (const tag of pendingSegmentTags) {
            items.push({ type: "tag", line: tag });
          }
          pendingSegmentTags = [];
        }
        items.push({ type: "discontinuity", line });
      } else if (isSegmentScopedTag(line)) {
        pendingSegmentTags.push(line);
      } else if (line.startsWith("#")) {
        items.push({ type: "tag", line });
      } else {
        // Dòng URI của phân đoạn
        items.push({
          type: "segment",
          tags: pendingSegmentTags,
          uri: line,
          dirKey: getSegmentDirKey(line),
        });
        pendingSegmentTags = [];
      }
    }

    const segments = items.filter((item) => item.type === "segment");
    const totalSegments = segments.length;

    // Chỉ lọc khi playlist đủ dài (tránh cắt nhầm clip ngắn)
    if (totalSegments < 10) {
      return playlistText;
    }

    // Đếm tần suất xuất hiện của từng thư mục chứa segment
    const dirCounts = new Map();
    for (const seg of segments) {
      dirCounts.set(seg.dirKey, (dirCounts.get(seg.dirKey) || 0) + 1);
    }

    let dominantDirKey = null;
    let dominantCount = 0;
    for (const [dirKey, count] of dirCounts.entries()) {
      if (count > dominantCount) {
        dominantCount = count;
        dominantDirKey = dirKey;
      }
    }

    // Không có đoạn chèn ngang hoặc không xác định được thư mục chính rõ ràng
    if (
      !dominantDirKey ||
      dominantCount === totalSegments ||
      dominantCount / totalSegments < 0.65
    ) {
      return playlistText;
    }

    const removedCount = totalSegments - dominantCount;
    // An toàn: không bao giờ xóa quá 35% tổng số phân đoạn
    if (removedCount === 0 || removedCount / totalSegments > 0.35) {
      return playlistText;
    }

    // Lọc bỏ segment ngoại lai & chuẩn hóa lại các thẻ #EXT-X-DISCONTINUITY thừa
    const filteredItems = [];
    for (const item of items) {
      if (item.type === "segment" && item.dirKey !== dominantDirKey) {
        continue;
      }
      filteredItems.push(item);
    }

    // Dọn dẹp discontinuity ở đầu, cuối và gộp các discontinuity liên tiếp
    const cleanedItems = [];
    let hasSeenSegment = false;
    for (const item of filteredItems) {
      if (item.type === "discontinuity") {
        if (!hasSeenSegment) continue;
        const prev = cleanedItems[cleanedItems.length - 1];
        if (prev && prev.type === "discontinuity") continue;
        cleanedItems.push(item);
      } else {
        if (item.type === "segment") {
          hasSeenSegment = true;
        }
        cleanedItems.push(item);
      }
    }

    while (
      cleanedItems.length > 0 &&
      cleanedItems[cleanedItems.length - 1].type === "discontinuity"
    ) {
      cleanedItems.pop();
    }

    const outputLines = [...headerLines];
    for (const item of cleanedItems) {
      if (item.type === "segment") {
        outputLines.push(...item.tags, item.uri);
      } else {
        outputLines.push(item.line);
      }
    }
    outputLines.push(...footerLines);

    return outputLines.join("\n");
  } catch {
    return playlistText;
  }
};

/**
 * Custom pLoader cho hls.js kế thừa loader mặc định,
 * tự động lọc bỏ các phân đoạn quảng cáo chèn ngang trước khi hls.js parse playlist.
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
