# Requirements — Indian Automobile Discovery & Comparison Platform

## Project Overview

A professional, frontend-only Indian automobile discovery platform that helps Indian consumers discover, compare, and choose cars. Version 1 uses static JSON as the sole data source, with an architecture that allows seamless future backend integration.

---

## Functional Requirements

### FR-01 — Home Page
- Display hero section with search bar.
- Display popular manufacturers with logos.
- Display popular cars with price and highlights.
- Display cars grouped by budget ranges.
- Display cars grouped by body type.
- Display best family cars.
- Display popular comparisons.
- Display electric cars section.
- Display upcoming cars preview.

### FR-02 — Car Discovery & Filtering
- List all available cars with pagination or incremental loading.
- Filter by: manufacturer, budget range, body type, fuel type, transmission, seating capacity.
- Text search by car name or manufacturer.
- Sort by: price (asc/desc), name (A–Z / Z–A), most seats. (Popularity sort dropped: the dataset has no popularity data.)
- Clear individual or all filters.
- Display active filter count.
- Responsive filter sidebar (drawer on mobile).

### FR-03 — Car Details
- Display image gallery with thumbnail navigation.
- Display manufacturer, model, variant, year.
- Display ex-showroom price per variant.
- Display engine specifications (displacement, type, cylinders).
- Display power (bhp/kW) and torque (Nm).
- Display claimed and real-world mileage (ARAI certified where available).
- Display transmission options.
- Display dimensions (L×W×H), wheelbase, ground clearance.
- Display boot space, fuel tank capacity, kerb weight.
- Display safety features, airbag count, NCAP rating where available.
- Display infotainment, comfort, interior, exterior features per variant.
- Display pros and cons.
- Display family suitability assessment.
- Display similar cars.
- Add to compare action.
- Add to favourites action.

### FR-04 — Car Comparison
- Compare 2 to 4 cars simultaneously.
- Searchable car selector modal.
- Variant selection per car where variant data exists.
- Side-by-side specification tables: price, engine, mileage, dimensions, safety, features.
- Highlight differences between cars.
- Show "Not Available" for missing data points.
- Generate comparison summary from verified data only.
- Shareable comparison URL via query parameters.

### FR-05 — Budget-Based Recommendations
- Predefined budget buckets: under ₹5L, ₹8L, ₹10L, ₹15L, ₹20L, ₹25L, above ₹25L.
- Custom budget input with slider.
- List qualifying cars sorted by value.
- Explain recommendation rationale using actual specifications.

### FR-06 — Family Car Recommendations
- Categories: family of 4, family of 5, 7-seater, budget family, family SUV.
- Filters: seating capacity, safety, boot space, mileage.
- Recommendation rationale using verified data only.
- No arbitrary safety or family scores without documented methodology.

### FR-07 — Upcoming Cars
- List expected upcoming models with launch status badge.
- Display: manufacturer, model, expected launch range, expected price range, fuel type, body type.
- Clearly distinguish: confirmed announcement, media report, estimate.
- Do not mix with currently available cars.

### FR-08 — Manufacturer Pages
- Individual page per manufacturer.
- Display manufacturer info, logo, tagline, country of origin.
- List all available models with starting price.
- Group by body type or segment.

### FR-09 — Favourites / Wishlist
- Add/remove cars to favourites using localStorage.
- Persist across sessions.
- Dedicated favourites view.

### FR-10 — Search
- Global search bar with autocomplete suggestions.
- Search by name, brand, body type, fuel type.
- Recent searches stored in localStorage.
- Recently viewed cars stored in localStorage.

---

## Non-Functional Requirements

### NFR-01 — Data Integrity
- Never display fabricated specifications or prices.
- Distinguish unavailable data (`null`) from verified zero values.
- Keep ex-showroom and on-road prices separate.
- Keep claimed mileage and real-world estimates separate.
- Keep variant-specific data separate from base model data.
- Label estimated or editorial data explicitly.

### NFR-02 — Performance
- Lighthouse Performance score target ≥ 85 on desktop.
- Lazy-load all car images.
- Code-split routes.
- No blocking render on data load (data is static).

### NFR-03 — Responsiveness
- Support: 320px mobile, 768px tablet, 1024px laptop, 1280px+ desktop.
- Comparison tables must be scrollable horizontally on mobile.
- Filter sidebar becomes a bottom drawer on mobile.

### NFR-04 — Accessibility
- Semantic HTML (nav, main, section, article, aside, header, footer).
- ARIA labels on interactive elements.
- Keyboard navigation.
- Sufficient color contrast ratios.

### NFR-05 — SEO
- Dynamic `<title>` and `<meta description>` per page.
- Semantic URL structure: `/cars/:brandSlug/:modelSlug`, `/compare`.
- Canonical URLs.

### NFR-06 — Testability
- Repository and service layers must be independently testable.
- UI components must be testable with React Testing Library.
- All filter, search, sort, and comparison logic covered by unit tests.

### NFR-07 — Future Backend Readiness
- No page or component imports JSON files directly.
- All data access via Repository → Service pattern.
- Repository interfaces defined so an API adapter can be swapped in.
- No localStorage calls outside dedicated hooks.

---

## Out of Scope (Version 1)
- User authentication.
- Real-time prices.
- Dealer listings.
- EMI calculator with live interest rates.
- Booking or lead generation.
- Backend API.
- Admin dashboard.
- User reviews and ratings.
- News/editorial articles (only if a verified source is later added).
