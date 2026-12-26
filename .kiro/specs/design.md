# Design — Indian Automobile Discovery & Comparison Platform

## Visual Identity

### Color Palette

| Token              | Value       | Usage                              |
|--------------------|-------------|------------------------------------|
| `primary-900`      | `#0F172A`   | Dark headings, nav background      |
| `primary-700`      | `#1E3A5F`   | Section headings                   |
| `accent`           | `#E63946`   | CTA buttons, highlights, badges    |
| `accent-hover`     | `#C1121F`   | Button hover                       |
| `surface`          | `#FFFFFF`   | Card and page background           |
| `surface-muted`    | `#F8FAFC`   | Alternate section backgrounds      |
| `border`           | `#E2E8F0`   | Card borders, dividers             |
| `text-primary`     | `#0F172A`   | Body copy                          |
| `text-secondary`   | `#475569`   | Subtitles, labels                  |
| `text-muted`       | `#94A3B8`   | Placeholder, disabled              |
| `success`          | `#16A34A`   | Pros, available badge              |
| `warning`          | `#D97706`   | Cons, estimated data label         |
| `info`             | `#2563EB`   | Informational badges               |

### Typography

- Font family: `Inter` (Google Fonts).
- Fallback: `system-ui, -apple-system, sans-serif`.
- Scale: 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 / 48px.
- Headings: weight 700.
- Subheadings: weight 600.
- Body: weight 400.
- Labels: weight 500, uppercase tracking-wide.

### Spacing & Layout

- Base unit: 4px.
- Container max-width: 1280px, centered, horizontal padding 16px (mobile) / 24px (tablet) / 48px (desktop).
- Section vertical padding: 48px (mobile) / 72px (desktop).
- Card border-radius: 12px.
- Button border-radius: 8px.
- Card box-shadow: `0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.06)`.

---

## Component Library

### Common Components

| Component        | Description                                              |
|------------------|----------------------------------------------------------|
| `Button`         | Primary, secondary, outline, ghost variants              |
| `Badge`          | Fuel type, body type, status labels                      |
| `Card`           | Base card with optional hover lift                       |
| `Skeleton`       | Loading placeholder                                      |
| `Modal`          | Overlay dialog for car selector, gallery                 |
| `Drawer`         | Mobile sidebar / filter panel                            |
| `Tooltip`        | Spec label explanations                                  |
| `Tabs`           | Car details sections                                     |
| `RangeSlider`    | Budget filter slider                                     |
| `SearchInput`    | With autocomplete dropdown                               |
| `EmptyState`     | No results, no filters applied                           |
| `ErrorBoundary`  | Catch and display component errors                       |
| `LazyImage`      | Intersection Observer based lazy loading with fallback   |
| `Breadcrumb`     | Navigation trail                                         |

### Car Components

| Component           | Description                              |
|---------------------|------------------------------------------|
| `CarCard`           | Compact card for grids                   |
| `CarCardHorizontal` | Wider card for list view                 |
| `CarGallery`        | Image gallery with thumbnails            |
| `SpecTable`         | Key-value specification table            |
| `VariantSelector`   | Tabs or dropdown for variants            |
| `ProsConsList`      | Structured pros and cons                 |
| `PriceDisplay`      | Ex-showroom + on-road formatting         |
| `FuelBadge`         | Petrol / Diesel / CNG / Electric / Hybrid|
| `SimilarCarsRow`    | Horizontal scrollable similar cars       |

### Comparison Components

| Component              | Description                              |
|------------------------|------------------------------------------|
| `ComparisonBar`        | Sticky bottom bar showing selected cars  |
| `ComparisonTable`      | Full side-by-side table                  |
| `ComparisonCell`       | Single cell with difference highlight   |
| `CarSelectorModal`     | Search and pick a car for comparison     |
| `ComparisonSummary`    | Text summary from comparison data        |

### Navigation Components

| Component       | Description                             |
|-----------------|-----------------------------------------|
| `Navbar`        | Top navigation with search, mobile menu |
| `MobileMenu`    | Slide-in drawer for mobile              |
| `Footer`        | Site footer with links                  |

---

## Page Layouts

### Home Page
- Full-width hero with gradient overlay and search.
- 2-column "Cars by Budget" grid.
- 4-column (desktop) / 2-column (tablet) / 1-column (mobile) car card grids.
- 6-column manufacturer logo strip.
- Alternating light/muted section backgrounds.

### Car Listing Page
- Left sidebar filters (280px fixed on desktop, bottom drawer on mobile).
- Main area with sort bar and car grid.
- 3-column desktop / 2-column tablet / 1-column mobile cards.
- Sticky filter sidebar on desktop.

### Car Details Page
- Full-width image gallery at top.
- 2-column layout: main content (70%) + sticky sidebar (30%) on desktop.
- Sidebar: price, variant selector, compare/favourite buttons, quick specs.
- Tabbed sections for specifications.

### Comparison Page
- Full-width horizontal scroll table on mobile.
- Fixed first column (spec name) on mobile.
- Up to 4 car columns.

### Recommendation Pages
- Centered layout.
- Budget slider or category tiles.
- Filtered car grid below.

---

## Animations (Framer Motion)

| Interaction              | Animation                                    |
|--------------------------|----------------------------------------------|
| Page transition          | Fade + slide up (200ms ease-out)             |
| Card hover               | Lift 4px + shadow intensify (150ms)          |
| Filter panel open        | Slide in from left (250ms spring)            |
| Modal open               | Scale 0.95 → 1 + fade (200ms)               |
| Comparison bar appear    | Slide up from bottom (300ms spring)          |
| Tab switch               | Fade (150ms)                                 |
| Search suggestions       | Fade + scale down (150ms)                    |
| Skeleton → content       | Fade in (200ms)                              |

---

## Responsive Breakpoints

| Name     | Min Width | Tailwind Prefix |
|----------|-----------|-----------------|
| Mobile   | 320px     | (default)        |
| SM       | 640px     | `sm:`           |
| MD       | 768px     | `md:`           |
| LG       | 1024px    | `lg:`           |
| XL       | 1280px    | `xl:`           |

---

## URL Structure

| Route                                  | Page                  |
|----------------------------------------|-----------------------|
| `/`                                    | Home                  |
| `/cars`                                | Car Listing           |
| `/cars/:brandSlug/:modelSlug`          | Car Details           |
| `/brands`                              | All Manufacturers     |
| `/brands/:brandSlug`                   | Manufacturer Page     |
| `/compare`                             | Compare (empty)       |
| `/compare/:slugs`                      | Compare (pre-loaded)  |
| `/recommendations`                     | Recommendations Hub   |
| `/recommendations/budget`              | Budget Recommendations|
| `/recommendations/family`             | Family Cars           |
| `/upcoming`                            | Upcoming Cars         |
| `/favourites`                          | Saved Cars            |

---

## Data Display Conventions

| Situation                   | Display                        |
|-----------------------------|--------------------------------|
| Specification not available | "Not Available"                |
| Price not confirmed         | "Price TBA"                    |
| Mileage is claimed ARAI     | "X km/l (ARAI)"                |
| Mileage is real-world est.  | "~X km/l (est.)"               |
| Data is editorial estimate  | "~X (est.)"                    |
| Launch date is confirmed    | "Month Year"                   |
| Launch date is estimated    | "Expected: Q2 2026"            |
| Rating from NCAP            | "X/5 (Global NCAP YYYY)"       |
