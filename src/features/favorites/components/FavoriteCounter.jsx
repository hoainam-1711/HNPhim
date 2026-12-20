import { memo, useContext } from "react";
import { Link, useMatch } from "react-router-dom";
import { Button } from "react-bootstrap";
import { BookmarkCheck } from "lucide-react";
import { FavoritesStateContext } from "../context/FavoritesContext";

/**
 * FavoriteCounter
 * Nút điều hướng tới danh sách phim ưa thích kèm số lượng trên Header/Navbar
 * - Desktop: hiện đầy đủ icon, nhãn chữ và số lượng
 * - Mobile / Tablet: chỉ hiện icon và số lượng
 *
 * @param {Object} props
 * @param {string} [props.className=""] - Class CSS bổ sung
 */
export const FavoriteCounter = memo(function FavoriteCounter({
  className = "",
  ...rest
}) {
  const state = useContext(FavoritesStateContext);
  const count = state?.favoritesCount ?? 0;
  const isFavoritesRoute = Boolean(useMatch("/ua-thich"));

  return (
    <Button
      as={Link}
      to="/ua-thich"
      variant="link"
      className={`favorite text-nowrap ${
        isFavoritesRoute ? "is-active" : ""
      } ${className}`.trim()}
      title="Danh sách của tôi"
      aria-label={`Danh sách của tôi (${count} phim)`}
      aria-current={isFavoritesRoute ? "page" : undefined}
      {...rest}
    >
      <BookmarkCheck size={17} aria-hidden="true" className="favorite-icon" />
      <span className="favorite-label d-none d-lg-inline">
        Danh sách của tôi
      </span>
      <span className="favorite-count">{count}</span>
    </Button>
  );
});

export default FavoriteCounter;
