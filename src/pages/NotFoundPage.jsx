import "./NotFoundPage.css";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import SEO from "@/core/components/ui/SEO";
import { usePongGame, CANVAS_SIZE } from "./usePongGame";

export const NotFoundPage = () => {
  const canvasRef = useRef(null);
  const score = usePongGame(canvasRef);

  return (
    <>
      <SEO
        title="Không tìm thấy trang"
        description="Không tìm thấy trang, đường dẫn sai hoặc lỗi."
      />

      <section className="app-container not-found-page">
        <div className="not-found-card">
          <span className="not-found-code">404</span>
          <h1 className="not-found-heading">Không tìm thấy trang</h1>

          <div className="not-found-canvas-frame">
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="not-found-canvas"
            />
          </div>

          <div className="not-found-score" aria-live="off">
            <span>day {score.day}</span>
            <span className="not-found-score-sep" aria-hidden="true">
              ·
            </span>
            <span>night {score.night}</span>
          </div>

          <p className="not-found-msg">
            Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.
          </p>

          <Link to="/" className="not-found-home-btn">
            <ArrowLeft size={16} />
            <span>Về trang chủ</span>
          </Link>
        </div>
      </section>
    </>
  );
};

export default NotFoundPage;
