import { Col, Row } from "react-bootstrap";

/**
 * MovieGridSkeleton
 * Khung xương tải dữ liệu cho lưới poster phim tỷ lệ 2:3
 *
 * @param {Object} props
 * @param {number} [props.count=12] - Số lượng thẻ skeleton hiển thị
 * @param {string} [props.className=""] - Class CSS bổ sung cho Row
 */
const MovieGridSkeleton = ({ count = 12, className = "" }) => {
  const items = Array.from({ length: count }, (_, index) => index);

  return (
    <div role="status" aria-live="polite" aria-label="Đang tải danh sách phim">
      <Row
        xs={2}
        sm={3}
        md={4}
        lg={6}
        className={`g-3 g-md-4 ${className}`.trim()}
      >
        {items.map((item) => (
          <Col key={item}>
            <div aria-hidden="true">
              <div className="skeleton-block skeleton-poster" />
              <div className="skeleton-block skeleton-line skeleton-line--title" />
              <div className="skeleton-block skeleton-line skeleton-line--meta" />
            </div>
          </Col>
        ))}
      </Row>
      <span className="visually-hidden">Đang tải danh sách phim...</span>
    </div>
  );
};

export default MovieGridSkeleton;
