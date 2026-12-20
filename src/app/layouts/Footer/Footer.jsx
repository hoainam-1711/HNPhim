import "./Footer.css";
import { Popover, OverlayTrigger } from "react-bootstrap";
import Icon from "@/core/components/icons";

export const Footer = () => {
  const disclaimerPopover = (
    <Popover id="disclaimer-popover" className="footer-disclaimer-popover">
      <Popover.Header as="h6" className="footer-disclaimer-header">
        Disclaimer
      </Popover.Header>
      <Popover.Body className="footer-disclaimer-body">
        <ul className="footer-disclaimer-list">
          <li>
            This project was created for educational purposes and internal
            family entertainment use only.
          </li>
          <li>
            All movie data, images, and video stream links are fetched from
            publicly available APIs on the internet. This application does not
            host or assume legal ownership of any third-party media content.
          </li>
        </ul>
      </Popover.Body>
    </Popover>
  );

  return (
    <footer className="site-footer">
      <div className="app-container footer-inner">
        <div className="footer-brand">
          <Icon icon="Logo" fill="var(--text-muted)" className="footer-logo" />
          <span className="footer-copy">
            © {new Date().getFullYear()} HNPhim
          </span>
        </div>

        <div className="footer-links">
          <a
            href="https://github.com/hoainam-1711/HNPhim"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link"
          >
            GitHub
          </a>

          <span className="footer-sep" aria-hidden="true">
            ·
          </span>

          <OverlayTrigger
            trigger={["hover", "focus", "click"]}
            placement="top-end"
            overlay={disclaimerPopover}
          >
            <button type="button" className="footer-link footer-disclaimer-btn">
              Disclaimer
            </button>
          </OverlayTrigger>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
