import { useCallback } from "react";
import { useFetch } from "@/core/hooks";
import { movieService } from "../services";

/**
 * useGenresData: Tải riêng danh sách Thể loại khi người dùng mở mục Thể loại
 * @param {boolean} [enabled=true] - Kích hoạt tải dữ liệu
 */
export function useGenresData(enabled = true) {
  const fetcher = useCallback(async (config) => {
    const genresData = await movieService.getGenres(config);
    return genresData?.items || [];
  }, []);

  return useFetch(fetcher, enabled);
}

/**
 * useCountriesData: Tải riêng danh sách Quốc gia khi người dùng mở mục Quốc gia
 * @param {boolean} [enabled=true] - Kích hoạt tải dữ liệu
 */
export function useCountriesData(enabled = true) {
  const fetcher = useCallback(async (config) => {
    const countriesData = await movieService.getCountries(config);
    return countriesData?.items || [];
  }, []);

  return useFetch(fetcher, enabled);
}

/**
 * useFilterData: Tải song song danh sách Thể loại và Quốc gia phục vụ bộ lọc nâng cao
 * @param {boolean} [enabled=true] - Kích hoạt tải dữ liệu
 */
export default function useFilterData(enabled = true) {
  const fetcher = useCallback(async (config) => {
    const [genresData, countriesData] = await Promise.all([
      movieService.getGenres(config),
      movieService.getCountries(config),
    ]);

    return {
      genres: genresData?.items || [],
      countries: countriesData?.items || [],
    };
  }, []);

  return useFetch(fetcher, enabled);
}
