import { Spinner } from "react-bootstrap";

/**
 * Loading
 * Hỗ trợ hiển thị toàn màn hình (mặc định, giữ tương thích ngược) hoặc gọn trong khối (inline)
 *
 * @param {Object} props
 * @param {boolean} [props.fullScreen=true] - Chiếm toàn bộ chiều cao viewport
 * @param {boolean} [props.inline=false] - Chế độ gọn trong container (ưu tiên hơn fullScreen)
 * @param {string} [props.label="Đang tải..."] - Chữ mô tả trạng thái tải
 * @param {string} [props.className=""] - Class CSS bổ sung
 */
const Loading = ({
  fullScreen = true,
  inline = false,
  label = "Đang tải...",
  className = "",
}) => {
  const isInline = inline || !fullScreen;
  const spinnerSize = isInline
    ? { width: "2rem", height: "2rem", borderWidth: "0.2rem" }
    : { width: "3rem", height: "3rem", borderWidth: "0.25rem" };

  return (
    <div
      className={`app-loading ${
        isInline ? "app-loading--inline" : "app-loading--fullscreen"
      } ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <Spinner
        animation="border"
        className="app-loading-spinner"
        style={spinnerSize}
        aria-hidden="true"
      />
      {label && <span className="app-loading-text">{label}</span>}
    </div>
  );
};

export default Loading;
