import { useCallback } from "react";
import { useFetch } from "@/core/hooks";
import { movieService } from "../services";

// Cache metadata Thể loại & Quốc gia trong suốt phiên làm việc và gộp các request đang chạy song song
const filterListCache = {
  genres: null,
  countries: null,
};

const pendingFilterRequests = {
  genres: null,
  countries: null,
};

function fetchCachedFilterList(key, requestFn) {
  if (filterListCache[key]) {
    return Promise.resolve(filterListCache[key]);
  }

  if (!pendingFilterRequests[key]) {
    pendingFilterRequests[key] = requestFn()
      .then((res) => {
        const items = res?.items || [];
        if (items.length > 0) {
          filterListCache[key] = items;
        }
        return items;
      })
      .finally(() => {
        pendingFilterRequests[key] = null;
      });
  }

  return pendingFilterRequests[key];
}

const getCachedGenres = () =>
  fetchCachedFilterList("genres", () => movieService.getGenres());

const getCachedCountries = () =>
  fetchCachedFilterList("countries", () => movieService.getCountries());

/**
 * useGenresData: Tải riêng danh sách Thể loại khi người dùng mở mục Thể loại
 * @param {boolean} [enabled=true] - Kích hoạt tải dữ liệu
 */
export function useGenresData(enabled = true) {
  const fetcher = useCallback(() => getCachedGenres(), []);

  return useFetch(fetcher, enabled);
}

/**
 * useCountriesData: Tải riêng danh sách Quốc gia khi người dùng mở mục Quốc gia
 * @param {boolean} [enabled=true] - Kích hoạt tải dữ liệu
 */
export function useCountriesData(enabled = true) {
  const fetcher = useCallback(() => getCachedCountries(), []);

  return useFetch(fetcher, enabled);
}

/**
 * useFilterData: Tải song song danh sách Thể loại và Quốc gia phục vụ bộ lọc nâng cao
 * @param {boolean} [enabled=true] - Kích hoạt tải dữ liệu
 */
export default function useFilterData(enabled = true) {
  const fetcher = useCallback(async () => {
    const [genres, countries] = await Promise.all([
      getCachedGenres(),
      getCachedCountries(),
    ]);

    return {
      genres,
      countries,
    };
  }, []);

  return useFetch(fetcher, enabled);
}
