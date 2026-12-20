// Components
export { default as MovieCard } from "./components/MovieCard";
export { default as MovieList } from "./components/MovieList";
export { default as MovieSection } from "./components/MovieSection";
export { default as HeroSection } from "./components/HeroSection";
export { default as FilterModal } from "./components/FilterModal";
export { default as MovieFilter } from "./components/MovieFilter";

// Detail Components
export { default as MovieDetailInfo } from "./components/detail/MovieDetailInfo";
export { default as MovieDetailActions } from "./components/detail/MovieDetailActions";
export { default as MovieDescription } from "./components/detail/MovieDescription";

// Hooks
export { default as useMovieCatalog } from "./hooks/useMovieCatalog";
export { default as useCatalogFilters } from "./hooks/useCatalogFilters";
export { default as useHomeMovies } from "./hooks/useHomeMovies";
export { default as useMovieDetail } from "./hooks/useMovieDetail";
export {
  default as useFilterData,
  useGenresData,
  useCountriesData,
} from "./hooks/useFilterData";
export { default as useHeroSlider } from "./hooks/useHeroSlider";

// Services
export { movieService } from "./services";
