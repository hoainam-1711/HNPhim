import { Link, useSearchParams } from "react-router-dom";
import { useFavorites } from "@/features/favorites";
import { MovieList } from "@/features/movies";
import { usePagination } from "@/core/hooks";
import CustomPagination from "@/core/components/ui/CustomPagination";
import SEO from "@/core/components/ui/SEO";

const ITEMS_PER_PAGE = 24;

const FavoritesPage = () => {
  // Lấy mảng favorites từ Context
  const { favorites } = useFavorites();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get("page"), 10) || 1;

  // Sử dụng usePagination từ tầng core để cắt trang và tính tổng trang chuẩn xác
  const { totalPages, paginatedItems } = usePagination({
    totalItems: favorites.length,
    itemsPerPage: ITEMS_PER_PAGE,
    currentPage: page,
    data: favorites,
  });

  const handlePageChange = (newPage) => {
    setSearchParams({ page: newPage });
  };

  return (
    <>
      <SEO
        title={`Phim Yêu Thích${page > 1 ? ` - Trang ${page}` : ""}`}
        description="Danh sách những bộ phim bạn đã lưu yêu thích."
        url="/ua-thich"
        robots="noindex, nofollow"
      />

      <MovieList
        movies={paginatedItems}
        msg="Phim yêu thích"
        emptySlot={
          <div className="movie-list-state">
            <p className="movie-list-state-title">
              Chưa có phim nào trong danh sách yêu thích
            </p>
            <p className="movie-list-state-desc">
              Bấm biểu tượng lưu trên poster hoặc trang chi tiết để giữ lại các
              bộ phim muốn xem sau.
            </p>
            <Link to="/loai/phim-moi" className="movie-list-state-cta">
              Khám phá phim mới
            </Link>
          </div>
        }
      />

      {totalPages > 1 && (
        <div className="app-container">
          <CustomPagination
            page={page}
            totalPages={totalPages}
            setPage={handlePageChange}
          />
        </div>
      )}
    </>
  );
};

export default FavoritesPage;
