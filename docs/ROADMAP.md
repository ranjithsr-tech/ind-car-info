# Roadmap, known issues and decisions

Last updated after commit `4923a29`.

## Data entry pipeline (planned order)

Source order: official brochures first, then the user's data sheets, cross-checked against other car websites; where nothing official exists, the website value is used. Facts only, never copied wording; PDFs and website pages stay out of the repo (git-ignored `work/`). No source website is named in the repo.

Progress: 28 models entered (all 16 Maruti Suzuki; Tata Nexon, Tiago, Punch, Altroz, Curvv, Sierra, Harrier, Safari, Tiago EV, Nexon EV, Punch EV, Curvv EV), with per-variant ex-showroom and on-road prices. Tata Tigor looks discontinued (no current variants listed); left unverified. Tata Aeris appears to be a new model not yet in the dataset. New models seen on other car websites but not in the dataset: Tata Aeris, Tata Sierra EV (decide whether to add). Next: Tata Harrier EV, then Mahindra, Hyundai and the other brands.

- [x] Per-engine schema (`powertrains`, variant `powertrainId`): types, mapper, details table, compare engine picker, tests.
- [x] Brochure scan (`tools/pipeline/scan.mjs`): 25 brochures (Maruti, Tata, Mahindra, Hyundai) inventoried; findings in `docs/DATA_PIPELINE.md`.
- [x] **Schema changes confirmed by the scan, part 1:** power as kW + PS (no brand uses bhp), boot space and tank per engine, boot-space measuring method with a compare warning, model-level legacy engine fields no longer read.
- [ ] **Schema changes, part 2:** per-variant feature states (with the catalogue below), variants entered as trim x gearbox x fuel (no schema change needed, a data convention), bi-fuel petrol-mode figures (decide whether needed).
- [ ] **Feature catalogue** (`src/data/feature-catalogue.json`) and compare labels Yes / Not fitted / Not listed (see `DATA_PIPELINE.md`).
- [ ] **Vision approach** on the pilot models (Dzire, Nexon, XUV 3XO) and the localhost review page.
- [ ] After approaches are compared: delete rejected approach code (see cleanup rule in `DATA_PIPELINE.md`).
- [ ] **Staging format**: one file per model, every extracted value with page number and the quoted source text (kept outside the repo or git-ignored), converted to `cars.json` entries only after review.
- [ ] **Validation script** (`npm run validate:data`): types and units, ranges (power/torque/dimension sanity), CNG in km/kg, variant and engine ids resolve, no zeros.
- [ ] **Variant-level equipment and airbags**: features and airbag count currently live at model level; brochures list them per variant. Add `variants[].features` / `variants[].airbags` before entering feature data.
- [ ] Pilot with 10–15 popular models (e.g. Swift, Creta, Nexon, Punch, Seltos, Fortuner), then update the dataset-fact assertions in the tests.
- [ ] **NCAP ratings** for entered models: read the official Bharat NCAP (bncap.in) and Global NCAP (globalncap.org) results pages with headless Chrome; store agency, adult/child stars, protocol and year, tested variant and result URL. Car-website or sheet ratings are not used.
- [x] Per-variant prices: ex-showroom and on-road read from per-variant price breakups on other car websites (private helper in `work/`, not in the repo). Dual-tone duplicates of a trim are skipped. Revisit against official price lists later.

## Launch checklist

- [ ] Real data in place (prices, specs, images) — see *Blocked on data*.
- [x] Final name: **CarLoverz** (matches carloverz.in).
- [ ] Set `VITE_COMING_SOON: 'false'` in `.github/workflows/deploy-pages.yml` and push (after the Cloudflare move: in the Cloudflare Pages project settings). Only when the owner confirms the launch.
- [ ] Before accounts go public: Supabase Pro, privacy policy, consent and account deletion (DPDP Act 2023). See PLATFORM_PLAN.md.

## Security

Done in repo: history scanned (no secrets ever committed), `SECURITY.md`, Dependabot (`.github/dependabot.yml`), PR checks (`.github/workflows/ci.yml`), deploy workflow uses least-privilege per-job permissions, SHA-pinned actions, `persist-credentials: false`.

- [ ] **Dependency upgrades (major versions).** `npm audit` (9 findings). Runtime: `react-router-dom` 6.30.6 → 7.x (open-redirect / ReDoS advisories; low real risk here — no SSR, no loaders, navigation targets aren't user-typed paths). Dev only (never shipped): `vite` 5 → 8, `vitest` 1 → 5, `jsdom` 24 → 28 (dev-server advisories; matters only when running `npm run dev`, never with `--host` on untrusted networks). Do as separate, tested upgrades.
- [ ] Account/settings checklist (user): GitHub 2FA; Settings → Code security: Dependabot alerts + security updates, secret scanning + push protection, private vulnerability reporting, CodeQL default setup; Actions → workflow permissions read-only, require approval for outside-contributor workflows; ruleset on `main` blocking force-push and deletion; disable unused Wiki/Projects; verify `carloverz.in` under account Settings → Pages; Hostinger 2FA, domain transfer lock, WHOIS privacy.
- [ ] When the repo goes **private** on a free plan: GitHub Pages, CodeQL and secret scanning stop (paid features for private repos); Dependabot keeps working. Move hosting first (see *Hosting on own web server*).
- [ ] Optional: Content-Security-Policy `<meta>` in `index.html` (GitHub Pages can't set headers; set real headers on own hosting instead).
- [ ] Optional: use the GitHub no-reply email for future commits (current commits show the personal address).

## Next up (small, ready to do)

- [ ] **AI-generated images:** add an "AI-generated image" label in `CarImage`/gallery before adding any; user generates images (prompts in chat history: studio 3/4 front view, plain grey background, 16:9).

- [ ] **Verify mobile car-details layout.** Gallery → price/actions → specs order was changed in `pages/CarDetails/index.tsx` but not yet checked in a screenshot at 390 px.
- [ ] **Brands with no models** (15: Tesla + 14 luxury brands). Hidden from the brand filter already; still shown on `/brands` with "0 models". Decide: hide on `/brands` until data exists, or keep.
- [ ] **Enforce HTTPS** on repo Settings → Pages once GitHub has issued the certificate for carloverz.in.
- [ ] **Manual responsive check** of all pages at 375 / 768 / 1280 px.
- [ ] **Accessibility audit** (Lighthouse/axe). Semantic markup, labels, skip link and focus styles are in place but unaudited.

## Blocked on data

The UI already reads these fields; adding them to JSON needs no code change (see `DATA_SCHEMA.md`):

- [ ] Verified ex-showroom prices with `verifiedAt` (budget pages and price filter are empty until then).
- [ ] Engine and gearbox options (`powertrains`: power, torque, claimed & real-world mileage, battery/range) per model; dimensions, boot, tank. Schema is ready, see `DATA_SCHEMA.md`.
- [ ] Variant names for the other 99 models; variant-level prices and `powertrainId` links.
- [ ] Safety: airbags, Bharat/Global NCAP with protocol, tested variant and source URL.
- [ ] Feature lists (safety, infotainment, comfort, interior, exterior).
- [ ] Editorial pros/cons, family-suitability reasons (scores only with a methodology).
- [ ] Licensed image URLs and brand logos (manufacturer media or licensed provider; not copied from other car portals).
- [ ] Upcoming launches in `upcoming-cars.json` with sources.
- [ ] Current sale status per model (`marketStatus: "on-sale" | "discontinued"`).
- [ ] Models for the 15 empty brands.

When data lands, update the dataset-fact assertions in `src/test/CarRepository.test.ts`, `mappers.test.ts`, `RecommendationService.test.ts` and `Routing.test.tsx`.

## Later features (not started)

- [ ] City-wise on-road prices (separate `cityPrice` collection; never mixed with ex-showroom).
- [ ] EMI calculator (user-entered rate; no live rates).
- [ ] Latest automobile news — only with a verified source.
- [ ] Backend: REST API + PostgreSQL behind the existing repository interfaces (make them async), admin dashboard for data entry, user accounts (move favourites/compare from localStorage).
- [ ] Split `cars.json` out of the main bundle (dynamic import) — main JS is ~486 kB / 111 kB gzip, mostly the dataset.
- [ ] Pre-render or server fallback so deep links return HTTP 200 (better SEO than the Pages `404.html` trick); `sitemap.xml`, `robots.txt`.
- [ ] Coverage reporting (`@vitest/coverage-v8`) and a coverage gate in CI.

## Platform plan
Hosting on Cloudflare Pages with a private repo, Supabase PostgreSQL + Auth when visitor accounts are built, AI-generated images in the repo then R2: see [PLATFORM_PLAN.md](PLATFORM_PLAN.md) (planned, may change).

## Hosting on own web server

1. `npm run build` (no `VITE_BASE` → base `/`). If hosting in a sub-folder, set `VITE_BASE=/folder/`.
2. Upload `dist/` contents.
3. SPA fallback so every route serves `index.html` with status 200:
   - Apache `.htaccess`: `RewriteEngine On`, `RewriteCond %{REQUEST_FILENAME} !-f`, `RewriteCond %{REQUEST_FILENAME} !-d`, `RewriteRule . /index.html [L]`
   - Nginx: `location / { try_files $uri /index.html; }`
4. Cache `assets/*` long-term (hashed names); don't cache `index.html`.
5. Optionally add a deploy workflow (FTP/SSH/rsync) using GitHub secrets — never commit credentials.

## Known issues / tech debt

- GitHub Pages deep links render correctly but return HTTP 404 (see above).
- Unused components: `components/car/PriceDisplay.tsx`, `components/common/Card.tsx`, `components/common/Badge.tsx`. Delete or adopt.
- `npm run test:coverage` fails — coverage package not installed.
- `npm audit` reports advisories in dev dependencies (vite 5 / vitest 1 era). Review before upgrading majors.
- Routing tests pre-import lazy page chunks in `beforeAll` and set `asyncUtilTimeout: 5000` (cold transforms are slow on Windows).
- jsdom stubs in `src/test/setup.ts`: IntersectionObserver, `scrollTo`, `scrollIntoView`.
- Brand filter shows top 8 brands by model count with a "Show all" toggle; brands with 0 models are omitted.

## Decision log

| Decision | Why |
|---|---|
| Replaced hand-written sample data with the supplied dataset | Hand-written specs/prices were unverified and partly wrong; dataset is the single source of truth |
| `null` → "Not Available"; 0/negative numbers treated as missing | Never show missing data as zero |
| No synthetic safety/family scores | Requirement: no scores without methodology and data |
| Mapper validates and normalises; rejected records are listed | Bad data can't crash the UI and isn't silently lost |
| Shared localStorage store via `useSyncExternalStore` | Separate `useState` copies caused compare badge/tray to desync |
| Filters in URL query params | Shareable, back-button friendly, SEO-friendly listing URLs |
| Repo is **public** (planned: private, on Cloudflare Pages) | GitHub Pages is free only for public repos; see PLATFORM_PLAN.md |
| `VITE_BASE` + router basename | Same build works at a sub-path or at the root |
| Custom domain `carloverz.in` on GitHub Pages (DNS at Hostinger) | Own domain without paying for hosting; base path read from `configure-pages` so switching needs no code change |
| Temporary photos committed to `public/images/` via `image-overrides.json` | User wanted visuals now; override file keeps `cars.json` untouched and is easy to remove |
| Photos only on the model they show; body-type SVG illustrations elsewhere | A Jeep photo on a Swift card would mislead users |
| Brands without models omitted from the filter | Selecting them would always return 0 results |
| Renamed CarVista India → CarLoverz; localStorage keys keep `carvista_` prefix | Name matches the domain; keeping keys avoids wiping saved cars/preview access |
| Removed stock photos; illustrations everywhere | User plans AI-generated images; consistent placeholders until then |
| Coming-soon gate via build flag + `?show=true` remembered in localStorage | Hide unfinished site from visitors while allowing previews; one-line launch switch |

## Decision: brand visibility

- Brands with no catalogue models are hidden (18 of 33 shown). Set `HIDE_EMPTY_BRANDS` in `src/constants/index.ts` to `false` to show all 33 again (update the two brand-count test assertions).
- **Long-term goal:** every brand (all 33, including BMW, Audi and the rest) shows all of its current models. Data is added progressively, brand by brand, from official sources. A brand appears automatically once it has at least one model in `cars.json`, so no code change is needed as coverage grows. The flag `HIDE_EMPTY_BRANDS` keeps empty brand pages hidden until then, and can be removed once every brand has models.
- Focus order for data entry: Maruti Suzuki, Tata, Mahindra, Hyundai first (brochures in hand), then Toyota, Kia, Honda.
