import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, Button, InputGroup } from "react-bootstrap";
import { Search, X } from "lucide-react";

/**
 * SearchBox
 * Ô tìm kiếm độc lập: Tách biệt state `keyword` để tránh re-render toàn bộ Header/Navbar
 */
export const SearchBox = ({
  autoFocus = false,
  onSubmitted,
  onFocus,
  className = "",
}) => {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmedKeyword = keyword.trim();
    if (trimmedKeyword) {
      navigate(`/tim-kiem/${encodeURIComponent(trimmedKeyword)}`);
      onSubmitted?.();
    }
  };

  const handleClear = () => {
    setKeyword("");
    inputRef.current?.focus();
  };

  return (
    <Form onSubmit={handleSearch} className={`search-form ${className}`.trim()}>
      <InputGroup className="search">
        <Form.Control
          ref={inputRef}
          type="text"
          placeholder="Tìm kiếm"
          name="keyword"
          aria-label="Tìm kiếm phim"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onFocus={onFocus}
          className="search-input"
        />
        {keyword && (
          <Button
            type="button"
            variant="link"
            className="search-clear-btn"
            onClick={handleClear}
            aria-label="Xóa từ khóa tìm kiếm"
          >
            <X size={15} />
          </Button>
        )}
        <Button
          type="submit"
          variant="link"
          className="search-btn"
          aria-label="Tìm kiếm"
        >
          <Search size={17} />
        </Button>
      </InputGroup>
    </Form>
  );
};

export default SearchBox;
