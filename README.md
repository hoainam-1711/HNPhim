# HNPhim - Movie Streaming Website

A modern, high-performance movie streaming SPA built with **React 18**, **Vite 8**, **React Router v7**, **Framer Motion**, and **HLS.js**, structured with a modular feature-based architecture and the **Obsidian Cinema** dark design system.

## Live Demo

**Link Website:** [https://hnphim.vercel.app](https://hnphim.vercel.app)

## Tech Stack

- **Core:** React 18, Vite 8, React Router v7
- **UI, Styling & Motion:** Bootstrap 5.3 (`data-bs-theme="dark"`), React Bootstrap, Obsidian Cinema Design System (`src/styles/theme.css`), Framer Motion, Lucide React
- **Video Streaming:** HLS.js (custom video player with HLS ad-segment filtering, error recovery, embed fallback, keyboard shortcuts, and chunked episode playlists)
- **Data Fetching & Security:** Axios (with `AbortController` cancellation), REST API (`phimapi.com`), DOMPurify (XSS sanitization)
- **SEO & Metadata:** React Helmet Async

## Key Features

- **Cinematic Home & Discovery:** Full-bleed Hero Banner slider (auto-play, touch swipe, Framer Motion transitions) paired with horizontal scrollable `MovieSection` carousels and per-section lazy-loaded navigation popovers (`Danh sách`, `Thể loại`, `Quốc gia`, `Khám phá`).
- **Unified Catalog & URL-Synced Multi-Filter:** Single catalog view supporting type, genre, country, and search modes, with a tabbed `MovieFilter` popover (multi-select genres, countries, release years `1911–present`, language, and sorting), active filter chips, and `MovieGridSkeleton` loading states.
- **Custom HLS Video Player:**
  - Built-in **Auto Skip** HLS ad-segment filtering (`AdFilterPlaylistLoader`) toggleable from player settings.
  - Automatic network/media error recovery plus manual and automatic fallback between **M3U8 (Primary)** and **Embed (Backup)** sources.
  - Isolated timeline re-rendering, quality/speed controls, Picture-in-Picture, 100-episode chunked server/episode selector, and keyboard shortcuts (`Space`, `←`/`→`, `↑`/`↓`, `S`, `M`, `F`).
- **Favorites Management:** Persistent `localStorage` storage with 6-field payload normalization, automatic data migration, `O(1)` `Set` lookup, split state/dispatch contexts, and client-side pagination.
- **SPA Performance & UX:** Route-level lazy loading, manual vendor/bootstrap/player chunk splitting, async scroll restoration (`ResizeObserver` + LRU `sessionStorage`), dynamic SEO meta tags, and a responsive layout across desktop and mobile (including a Day vs. Night Pong Canvas mini-game on the 404 page).

## Project Structure

```text
src/
├── app/                           # Root application configuration, routing & layout shell
│   ├── layouts/
│   │   ├── Footer/
│   │   ├── Header/
│   │   ├── MainLayout.jsx
│   │   ├── MainLayout.css
│   │   └── index.js
│   ├── routes/
│   │   └── AppRoutes.jsx
│   └── App.jsx
│
├── assets/                        # Static assets (fallback poster image)
│
├── core/                          # Shared infrastructure, decoupled from business logic
│   ├── api/                       # Axios client & API endpoints
│   ├── components/
│   │   ├── icons/                 # Icon wrapper & custom SVG registry
│   │   └── ui/                    # Loading, MovieGridSkeleton, CustomPagination, SEO
│   ├── hooks/                     # useFetch, useLocalStorage, usePagination, useScrollRestoration, useDebounce
│   └── utils/                     # error, image, text (DOMPurify), time
│
├── features/                      # Self-contained business modules
│   ├── favorites/                 # Split-context favorites management & localStorage sync
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── utils/
│   │   └── index.js
│   │
│   ├── movies/                    # Movie catalog, Hero slider, FilterModal, MovieFilter & detail views
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── index.js
│   │
│   └── player/                    # HLS player, ad-segment filter, controls & episode selector
│       ├── components/
│       ├── hooks/
│       ├── utils/
│       └── index.js
│
├── pages/                         # Thin route-level page components
│
├── styles/
│   └── theme.css                  # Obsidian Cinema design tokens & Bootstrap 5.3 dark overrides
│
└── main.jsx                       # Single entry point
```

## Installation & Scripts

1. Clone the repository:

```bash
git clone https://github.com/hoainam-1711/HNPhim.git
cd hnphim
```

2. Install dependencies:

```bash
npm install
```

3. Start the development server (`http://localhost:5173`):

```bash
npm run dev
```

### Available Scripts

- `npm run dev` — Start Vite dev server with HMR on port `5173`
- `npm run build` — Build production bundle to `dist/` with manual chunk splitting
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint 9 across the project

## Disclaimer

- This project was created for educational purposes and internal family entertainment use only.
- All movie data, images, and video stream links are fetched from publicly available APIs on the internet. This application does not host or assume legal ownership of any third-party media content.
