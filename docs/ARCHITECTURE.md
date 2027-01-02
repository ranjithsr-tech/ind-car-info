# Architecture

## Principles

1. **Data integrity first.** Never invent prices or specs. `null` means "not verified" and is shown as *Not Available*, never as `0`. Claimed vs real-world mileage, ex-showroom vs on-road price, and model vs variant data are kept separate. Unverified cars are never presented as on sale.
2. **Layered data access.** UI code never imports JSON. Everything goes JSON → mapper → repository → service/hook → component, so the JSON source can be swapped for a REST API later.
3. **No fake interactions.** Every button works; a feature without data shows an explanatory empty state.
4. **Small dependency footprint.** Runtime deps: react, react-dom, react-router-dom, framer-motion, lucide-react. Nothing else.

## Layers

```
src/data/*.json                     raw dataset (only imported by dataset.ts)
   │
src/repositories/dataset.ts         loads JSON once, calls mappers, applies image overrides
src/repositories/mappers.ts         raw → domain: type guards, enum normalisation, validation
   │
src/repositories/*Repository.ts     query API (interfaces + static implementations)
   │
src/services/*Service.ts            comparison + recommendation logic (pure, injectable repos)
src/hooks/*                         React state: filters, search, compare, favourites, meta
   │
src/pages/*, src/components/*       UI
```

### Types
- `src/types/raw.ts` — mirrors the JSON exactly (snake of the dataset). Used only by mappers/dataset.
- `src/types/index.ts` — domain model used everywhere else (`Car`, `Brand`, `Variant`, `UpcomingCar`, `CarFilters`, …). Enums are normalised (e.g. `'midsize-suv'` → `bodyType: 'SUV'`, `segmentLabel: 'Midsize SUV'`).

### Repositories (`src/repositories/`)
| File | Responsibility |
|---|---|
| `dataset.ts` | `buildDataset(raw)` builds the in-memory dataset; exports the singleton `dataset`. Records rejected cars in `rejectedCarIds`; strips unknown ids from comparisons/recommendations; merges `image-overrides.json` |
| `mappers.ts` | `num/posNum/str/httpsUrl/localImageUrl` guards; `mapCar`, `mapBrand`, `mapUpcomingCar`, … |
| `CarRepository.ts` | `ICarRepository` + `StaticCarRepository`: get by id/slug/brand/body/fuel/budget, `searchCars` (all words must match), `filterCars`, `sortCars` (unverified prices last), `getSimilarCars` |
| `BrandRepository.ts` | brands + model counts |
| `UpcomingCarRepository.ts` | upcoming launches (separate from catalogue) |
| `CatalogueRepository.ts` | comparison templates, recommendation collections, sources, dataset info, hero images |

To use a backend later: implement the same interfaces with fetch calls (and make them async) or replace `dataset.ts`.

### Services (`src/services/`)
- **ComparisonService** — `compareCars(ids, variantIds, powertrainIds)` (an engine comes from an explicit pick, else the variant; with none chosen, engine figures are ranges and never ranked) → rows grouped by category with `bestIndex` (only when ≥2 cars have data and values differ), `hasDifference`, `allMissing`; `generateComparisonSummary` (facts only); `getSpecificationDifferences`; `estimateFuelCost` (needs verified mileage + user inputs).
- **RecommendationService** — budget (verified prices only), family categories (`family-of-4`, `family-of-5`, `seven-seater`, `budget-family`, `family-suv`), city / highway / electric. Combines editorial shortlists from `recommendations.json` with transparent filters. **No synthetic scores**; ordering = crash rating → airbags → boot space → name.

Both classes take repositories in the constructor (defaults to the singletons), which is how tests inject fixtures.

### Hooks (`src/hooks/`)
- `persistentIdStore.ts` — one `useSyncExternalStore`-based store per localStorage key; shared across components and tabs; drops ids that no longer exist. **All localStorage access goes through this.**
- `useCompareSelection`, `useFavourites`, `useRecentlyViewed`, `useSearch` (recent searches) — built on the store.
- `useCarFilters` — filter + sort state, returns filtered cars and active filter count.
- `usePageMeta` — title, description, OG tags, canonical URL.

### Utilities (`src/utils/`)
- `format.ts` — `formatPrice` (₹ lakh/crore), `formatPriceRange`, `withUnit`, `formatMileage`, `NOT_AVAILABLE`, `PRICE_NOT_VERIFIED`.
- `carHelpers.ts` — `getMinPrice/getMaxPrice`, URLs (`getCarUrl`, `getCompareUrl`, `absoluteAppUrl` — base-path aware), `gearboxLabel`, `efficiencyLabel`, `claimedEfficiency`, `monogram`, transmission grouping (iMT counts as manual), and the engine helpers `metricRange`, `formatRange`, `resolvePowertrain`, `hasPowertrainFigures`.
- `filterParams.ts` — URL ⇄ filter state for `/cars`.

### UI
- `layouts/PageLayout.tsx` — skip link, Navbar, animated `<main>`, Footer, scroll-to-top; `/` renders full-bleed, other routes get a centred container.
- `components/car/` — `CarCard`, `CarImage` (photo or `CarIllustration` fallback), `CarGallery`, `SpecTable` (hides null rows), `PowertrainTable` (engine and gearbox options), `VariantSelector`, `ProsConsList`, `SimilarCarsRow`, `BrandTile`/`BrandMark` (logo or monogram), `FuelBadge`.
- `components/comparison/` — `ComparisonTable` (sticky label column, horizontal scroll on mobile), `ComparisonBar` (sticky tray), `CarSelectorModal`, `ComparisonSummary`.
- `components/recommendation/RecommendationGroupView.tsx` — titled list + criteria + ordering + cards with reasons.
- `components/common/` — `Modal`, `Tabs`, `RangeSlider`, `EmptyState`, `DataNotice`, `LazyImage`, `Breadcrumb`, `Skeleton`, `Tooltip`, `Button`.
- Routes are lazy-loaded in `App.tsx` (one chunk per page).

## Images
- Planned (see [PLATFORM_PLAN.md](PLATFORM_PLAN.md#5-images)): one AI-generated main photo per model, labelled "AI-generated image", stored as WebP in `public/images/cars/`, later Cloudflare R2.

- Car images come from `cars.json` (`images.*`, HTTPS only) and `src/data/image-overrides.json` → files in `public/images/cars/` (currently empty; the two stock photos were removed).
- Missing/broken images render `CarIllustration` — a neutral SVG per body type, never another model's photo.
- `LazyImage` loads when near the viewport (IntersectionObserver) and handles errors.
- Paths are resolved against `import.meta.env.BASE_URL`, so they work at `/` (carloverz.in) and under a sub-path.

## Coming-soon gate

- `main.tsx`: if `COMING_SOON` (build env `VITE_COMING_SOON=true`) and the visitor has no preview access, it renders `pages/ComingSoon` only; otherwise it dynamically imports `App` and the router (so gated visitors don't download the app or data).
- **The page shows only the name and "Launching soon".** Nothing describes the product, to give competitors no context. To keep that true, the entry bundle must not contain product text: the gate imports only `src/constants/brand.ts` (name, flag, preview key), never `constants/index.ts` (routes, taglines, labels). `constants/index.ts` re-exports from `brand.ts`. After changing the gate, build with `VITE_COMING_SOON=true` and search `dist/assets/index-*.js` for words like "Discover", "budget", "/cars".
- `vite.config.ts` swaps the static `<title>` for "CarLoverz — Launching soon" and drops the meta description in coming-soon builds only (they are visible in search results and view-source). Dev and launch builds keep the full ones.
- Limit: this hides nothing from someone who looks for it. The GitHub repo is public and the app files are normal static files, so a determined competitor can read them. For real secrecy use a private repo and different hosting (see ROADMAP).
- `utils/previewAccess.ts`: `?show=true` stores `carvista_preview=1` (keys keep the pre-rename prefix) in localStorage; `?show=false` removes it. Not security: code and data are public.
- The coming-soon page adds `<meta name="robots" content="noindex, nofollow">`.
- Fail-safe: `COMING_SOON = import.meta.env.PROD && VITE_COMING_SOON !== 'false'`. Every production build shows the gate unless the variable is exactly `false`; dev and tests never do. The HTML title plugin in `vite.config.ts` follows the same rule.
- Launch (only when the owner confirms): set `VITE_COMING_SOON` to `'false'` in the hosting build settings and redeploy.

## Base path / deployment
- Planned move to Cloudflare Pages (base `/`, `_redirects` SPA fallback, `_headers`, `VITE_COMING_SOON=true` on production and preview builds): see [PLATFORM_PLAN.md](PLATFORM_PLAN.md#1-hosting-cloudflare-pages).

- `vite.config.ts` reads `VITE_BASE` (default `/`). CI takes it from `actions/configure-pages` (`base_path`): `/` with the custom domain `carloverz.in`, `/ind-car-info/` if the custom domain is ever removed.
- `main.tsx` passes the base to `BrowserRouter basename`.
- In-app links use router paths (`/cars/...`); for absolute share URLs use `absoluteAppUrl()`.
- GitHub Pages SPA fallback: CI copies `index.html` → `404.html` (deep links work but return HTTP 404).

## Testing

`src/test/` — 79 tests (Vitest, jsdom):
| File | Covers |
|---|---|
| `mappers.test.ts` | guards, enum mapping, null handling, image overrides, rejected records |
| `CarRepository.test.ts` | real-dataset invariants (counts, slugs, no verified prices), search, filtering, sorting, similar cars |
| `ComparisonService.test.ts` | best-value logic, Not Available, variants, factual summary, fuel cost |
| `RecommendationService.test.ts` | budget, family, EV/city/highway, no scores |
| `utils.test.ts` | formatting, URL params, persistent store |
| `Routing.test.tsx` | page rendering per route, shared compare URL, compare tray, brand filter toggle |

`fixtures.ts` builds raw records in dataset shape and runs them through the real mapper. **Several tests assert facts about the real dataset** (104 cars, 33 brands, 23 EVs, 0 prices, which 5 cars have variants, which 2 have photos). When the data is enriched, update those assertions deliberately.

## Conventions

- Strict TypeScript; `@/` alias → `src/`.
- Tailwind tokens in `tailwind.config.js` (`accent` #E63946, `primary-900` #0F172A, `surface-*`, `text-*`, `shadow-card`, `rounded-card`, `max-w-container`).
- New UI text: plain, factual; label editorial content as editorial.
- No component may import from `src/data/`.
- Keep functions used by several components in `utils/` (ESLint react-refresh rule warns when component files export helpers).

## How to…

- **Add a car / update data:** edit `src/data/cars.json` (see `docs/DATA_SCHEMA.md`), run `npm test` and fix the dataset-fact assertions that change.
- **Add a photo:** prefer a licensed HTTPS URL in `cars.json` `images.exteriorImageUrl`. Temporary: put a resized file in `public/images/cars/` and an entry in `image-overrides.json`.
- **Add an upcoming launch:** add an entry to `src/data/upcoming-cars.json` (format in `DATA_SCHEMA.md`).
- **Add a page:** create `src/pages/<Name>/index.tsx`, add a lazy route in `App.tsx`, a constant in `ROUTES`, call `usePageMeta`, add a routing test.
- **Add a filter:** extend `CarFilters` (types), `DEFAULT_FILTERS` + toggles (`useCarFilters`), `filterCars` (`CarRepository`), URL keys (`filterParams.ts`), sidebar + chips (`pages/Cars`), tests.
