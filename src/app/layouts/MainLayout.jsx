import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useScrollRestoration } from "@/core/hooks";
import { NavbarComponent } from "./Header";
import { Footer } from "./Footer";
import { FilterModal } from "@/features/movies";

/**
 * ScrollManager
 * Cuộn lên đầu trang khi chuyển route mới và khôi phục đúng vị trí cuộn khi nhấn Quay lại (Back/Forward)
 */
function ScrollManager() {
  useScrollRestoration();
  return null;
}

/**
 * MainLayout
 * Khung layout chuẩn của ứng dụng: ScrollManager, Navbar (với FilterModal qua composition), Outlet, Footer
 */
export function MainLayout() {
  const [showFilterModal, setShowFilterModal] = useState(false);

  return (
    <div
      style={{ backgroundColor: "#0f0f0f" }}
      className="text-white d-flex flex-column min-vh-100"
    >
      <ScrollManager />

      {/* Truyền FilterModal qua composition vào NavbarComponent */}
      <NavbarComponent onOpenFilter={() => setShowFilterModal(true)}>
        <FilterModal
          show={showFilterModal}
          handleClose={() => setShowFilterModal(false)}
        />
      </NavbarComponent>

      <main className="flex-grow-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;
