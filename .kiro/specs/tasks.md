# Tasks — Indian Automobile Discovery & Comparison Platform

## Phase 1 — Foundation

- [x] T-01: Inspect workspace, create Kiro specs (requirements, design, tasks)
- [x] T-02: Initialize Vite + React + TypeScript project (manual scaffold; create-vite was interactive)
- [x] T-03: Install and configure Tailwind CSS, Framer Motion, React Router, Lucide React
- [x] T-04: Configure Vitest and React Testing Library (`vitest.config.ts`, `src/test/setup.ts`)
- [x] T-05: Set up ESLint (`eslint.config.js`, flat config). Prettier not added (not requested as a dependency).
- [x] T-06: Create folder structure
- [x] T-07: Configure `@/` path alias

## Phase 2 — Design System

- [x] T-08: Tailwind palette and typography
- [x] T-09–T-14: Common components (Button, Badge, Card, Modal, Tabs, Tooltip, RangeSlider, Skeleton, EmptyState, LazyImage, Breadcrumb, DataNotice)
- [x] T-15–T-17: Navbar, MobileMenu, SearchBar, Footer, PageLayout, SectionLayout
- [x] T-18: Route-keyed page transitions

## Phase 3 — Data Layer

- [x] T-19: Inspect supplied dataset (104 cars, 33 brands, 7 comparisons, 5 collections) and define raw + domain types
- [x] T-20–T-22: Integrate supplied JSON (`src/data/*.json`); remove hand-written placeholder data; add empty `upcoming-cars.json`
- [x] T-23: Mappers with validation (`repositories/mappers.ts`) and dataset loader
- [x] T-24–T-25: CarRepository search (multi-word), filtering, sorting (unverified prices last), similar cars
- [x] T-26: ComparisonService (compareCars, getSpecificationDifferences, generateComparisonSummary, estimateFuelCost)
- [x] T-27: RecommendationService (budget, family categories, city, highway, electric) — no synthetic scores
- [x] T-28: Hooks — shared localStorage store for compare/favourites/recent; filters; search; page meta
- [x] Document schema: `docs/DATA_SCHEMA.md`

## Phase 4 — Core Features

- [x] T-29–T-33: Home page (hero, brands, frequently compared, budget, body type, family, EV, comparisons, upcoming, recently viewed)
- [x] T-34–T-36: Car listing with URL-synced filters, facet counts, chips, sort, pagination, mobile drawer
- [x] T-37–T-39: Car details (gallery, sidebar, variants, specs with pending-section notice, safety/features/pros-cons when present, family facts, similar cars)
- [x] T-40–T-41: Brand list (grouped by segment) and brand detail

## Phase 5 — Advanced Features

- [x] T-42–T-45: Compare page (selector modal, shareable `?cars=`, variant select, best-value highlight, differences toggle, summary, limitations, fuel-cost estimator, compare tray)
- [x] T-46: Budget recommendations (chips, slider, custom input, editorial shortlists)
- [x] T-47: Family recommendations (5 categories, stated criteria and ordering)
- [x] T-48: Upcoming cars page (announcement-type labels, empty state)
- [x] T-49: Favourites page
- [x] T-50: Recently viewed
- [x] Data sources & methodology page (`/about/data`)

## Phase 6 — Quality

- [x] T-51–T-55: 79 tests (as of commit 4923a29) across mappers, repository, search, filtering, sorting, comparison, recommendations, missing-data formatting, URL params, storage, routing and interactions
- [x] T-58: Per-page title, meta description, OG tags, canonical URL
- [x] T-59: Route code splitting, lazy images
- [x] T-60: `npm run build`, `tsc`, `eslint` clean
- [ ] T-56: Manual responsive check in a browser at 375 / 768 / 1280 px
- [ ] T-57: Accessibility audit with axe/Lighthouse (semantic markup, labels and skip link done in code)

## Phase 7 — Deployment & polish (done)

- [x] Git repo, `.gitignore`, pushed to https://github.com/ranjithsr-tech/ind-car-info (public)
- [x] GitHub Pages workflow (lint → test → build with `VITE_BASE` → `404.html` fallback → deploy)
- [x] Configurable base path (`VITE_BASE`, router basename, `absoluteAppUrl`)
- [x] Temporary photos for Jeep Compass and Toyota Fortuner (`image-overrides.json`), home hero background
- [x] Body-type SVG illustrations for cars without photos (`CarIllustration`, `CarImage`)
- [x] Brand filter: top 8 + "Show all", brands with no models omitted; fixed clipped checkboxes
- [x] Mobile car-details order: gallery → price/actions → specs
- [x] Project docs: README, docs/ARCHITECTURE.md, docs/ROADMAP.md, steering file
- [x] Per-engine data model (`powertrains`, variant `powertrainId`): mapper, details table, compare engine picker, fuel-cost reasons; 104 tests
- [x] Security hardening: SECURITY.md, Dependabot, PR CI, least-privilege SHA-pinned deploy workflow

**The live to-do list is `docs/ROADMAP.md`.** Items below are kept for history.

## Blocked on data

- [ ] Verified ex-showroom prices with `verifiedAt` + `sourceUrl` (budget features show empty states until then)
- [ ] Engine, mileage, dimension, safety and feature specs per model/variant
- [ ] Licensed direct image URLs and brand logos
- [ ] Upcoming launches with sources
- [ ] Current sale status per model
