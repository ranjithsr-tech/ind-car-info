# CarLoverz (ind-car-info)

A frontend web app for discovering and comparing cars sold in India: browse a catalogue, filter by budget / body type / fuel / transmission / seating, compare up to four cars side by side, and get budget and family recommendations.

- **Live site:** https://carloverz.in (GitHub Pages, custom domain registered at Hostinger; `www.carloverz.in` and the old `ranjithsr-tech.github.io/ind-car-info/` redirect here)
- **Repository:** https://github.com/ranjithsr-tech/ind-car-info (public)
- **Coming-soon mode is ON.** Visitors see a "launching soon" page. Open https://carloverz.in/?show=true once to see the full site on that device (`?show=false` hides it again). Switch: `VITE_COMING_SOON` in `.github/workflows/deploy-pages.yml`; local `npm run dev` always shows the full app.
- **Status:** Version 1 — static JSON data, no backend. The catalogue is a *starter dataset*: 104 models and 33 brands, but prices, specifications and most images are not yet verified (see [Data status](#data-status)).

## Tech stack

React 18 · TypeScript (strict) · Vite 5 · Tailwind CSS 3 · React Router 6 · Framer Motion · Lucide icons · Vitest + React Testing Library · ESLint 9

## Quick start

Requires Node.js 22 (CI uses 22; local dev was done on 22.12).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check (`tsc -b`) and production build to `dist/` |
| `npm run preview` | Serve the built `dist/` at http://localhost:4173 |
| `npm test` | Run all tests once (Vitest) |
| `npm run test:watch` | Tests in watch mode |
| `npm run lint` | ESLint |

`npm run test:coverage` is defined but `@vitest/coverage-v8` is not installed yet.

## Features

| Area | Route | Notes |
|---|---|---|
| Home | `/` | Hero search, brands, frequently compared, budget & body-type shortcuts, family/EV picks, popular comparisons, recently viewed |
| Catalogue | `/cars` | Filters (brand, budget, body type, powertrain, fuel, manual/auto, transmission, seating), search, sort, pagination. Filters sync to the URL, e.g. `/cars?bodyType=SUV&gearbox=Automatic` |
| Car details | `/cars/:brandSlug/:modelSlug` | Gallery, price, variants, specs, safety, features, pros/cons, family suitability, similar cars. Empty sections are hidden or explained |
| Compare | `/compare?cars=id1,id2` | 2–4 cars, variant select, best-value highlight, "only differences", data-limitation notes, factual summary, fuel-cost estimator, shareable URL |
| Brands | `/brands`, `/brands/:brandSlug` | Grouped by segment; brand page lists models by body type |
| Recommendations | `/recommendations`, `/recommendations/budget`, `/recommendations/family` | Budget chips/slider/custom input; family categories; city, highway and EV shortlists |
| Upcoming | `/upcoming` | Separate from the catalogue; labelled Confirmed / Media report / Estimate (currently empty) |
| Saved cars | `/favourites` | Stored in `localStorage` on this device |
| Data sources | `/about/data` | Disclaimer, live coverage figures, display rules, source list |

## Data status

The data lives in `src/data/*.json` and is the supplied starter dataset (`schemaVersion 1.0.0`). As of the last update:

- 104 models, 33 brands (15 brands have no models yet).
- **0** models have verified prices, engine specs, mileage, dimensions, safety ratings or features.
- 5 models have variant names (Dzire, Creta, Nexon, XUV 3XO, Urban Cruiser Hyryder).
- No model has a photo; every car shows a neutral body-type illustration (final images will be AI-generated and labelled).
- Every model's sale status is "unverified".
- No upcoming launches are listed.

The UI never invents values: missing data shows "Not Available" / "Price not verified". See [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md) for how to add data.

## Deployment

Every push to `main` runs `.github/workflows/deploy-pages.yml`: `npm ci` → lint → tests → `configure-pages` (reports the base path: `/` for the custom domain) → build with that `VITE_BASE` → copy `index.html` to `404.html` → deploy to GitHub Pages. A failing lint or test blocks the deploy.

Planned: move hosting to Cloudflare Pages with a private repo (see [docs/PLATFORM_PLAN.md](docs/PLATFORM_PLAN.md)). To deploy to your own web server instead: run `npm run build` (base defaults to `/`), upload `dist/`, and configure the server to serve `index.html` for unknown paths (Apache: `.htaccess` rewrite; Nginx: `try_files $uri /index.html;`). See [docs/ROADMAP.md](docs/ROADMAP.md#hosting-on-own-web-server).

## Documentation

| Document | Contents |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layers, data flow, key modules, conventions, how to extend |
| [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md) | JSON files, mapping rules, optional fields, units, temporary images |
| [docs/DATA_PIPELINE.md](docs/DATA_PIPELINE.md) | Brochure-to-JSON pipeline: rules, scan tool, findings, approach log |
| [docs/PLATFORM_PLAN.md](docs/PLATFORM_PLAN.md) | Planned hosting (Cloudflare Pages), database and accounts (Supabase), images (repo, later R2), costs |
| [docs/ROADMAP.md](docs/ROADMAP.md) | To-do list, known issues, tech debt, decision log |
| [.kiro/specs/](.kiro/specs/) | Original requirements, design and task list |
| [.kiro/steering/project-context.md](.kiro/steering/project-context.md) | Working rules for AI-assisted development (loaded automatically by Kiro) |
| `src/data/DATASET_README.md` | README supplied with the dataset |
