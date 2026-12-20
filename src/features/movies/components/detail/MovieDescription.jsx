import { useState } from "react";
import DOMPurify from "dompurify";

/**
 * Hiển thị tóm tắt nội dung phim dạng rút gọn/mở rộng
 */
const MovieDescription = ({ content }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="movie-description">
      <h2 className="movie-description-title">Nội dung phim</h2>

      <div
        className={`movie-description-text ${!isExpanded ? "collapsed" : ""}`}
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(content || "Chưa có mô tả cho phim này."),
        }}
      />

      {content && (
        <button
          type="button"
          className="btn-toggle-desc"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
        >
          {isExpanded ? "Thu gọn" : "Xem thêm"}
        </button>
      )}
    </div>
  );
};

export default MovieDescription;
