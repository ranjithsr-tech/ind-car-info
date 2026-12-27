# Design — Indian Automobile Discovery & Comparison Platform

This is the UI design spec. Code structure is in `docs/ARCHITECTURE.md`; data rules in `docs/DATA_SCHEMA.md`.

## Visual identity

| Token (Tailwind) | Value | Usage |
|---|---|---|
| `primary-900` | `#0F172A` | Headings, active chips, hero background |
| `primary-700` | `#1E3A5F` | Section headers, icons |
| `primary-600` | `#2563EB` | Links |
| `accent` / `accent-hover` / `accent-light` | `#E63946` / `#C1121F` / `#FEE2E2` | CTAs, selected states, compare, favourites |
| `surface` / `surface-muted` / `surface-dark` | `#FFF` / `#F8FAFC` / `#F1F5F9` | Cards / page background / chips |
| `border` | `#E2E8F0` | Borders |
| `text-primary` / `text-secondary` / `text-muted` | `#0F172A` / `#475569` / `#94A3B8` | Text |
| `success` / `warning` | `#16A34A` / `#D97706` | Pros, notices |

- Font: Inter (Google Fonts), fallback system-ui. Headings 700–800, body 400.
- Cards: `rounded-card` (12px), `shadow-card`, hover lift 4px. Container `max-w-container` (1280px), padding 16/24px.
- Notices: `DataNotice` amber (verification pending) or blue (information).
- Missing image: `CarIllustration` — neutral slate side-profile SVG per body type + "Photo coming soon".

## Layouts

- **Home** (full-bleed): hero with background photo + dark gradient, search, quick chips, stats; then sections in a centred container.
- **Catalogue**: 288px sticky filter sidebar (lg+), filters in a modal drawer on mobile; toolbar (filters button, search, sort); active-filter chips; 1/2/3-column card grid; numbered pagination.
- **Car details**: desktop two columns (content + 22rem sticky sidebar spanning both rows). Mobile order: gallery → price & actions → notices & tabs. Tabs: Specifications, Variants, Safety, Features, Pros & cons, Family suitability (tabs without data are hidden).
- **Compare**: chip strip of selected cars + "Add a car"; options (only differences / show empty rows); table with sticky first column, horizontal scroll on mobile; best value highlighted green; summary; fuel-cost estimator.
- **Recommendations**: category tabs/chips, stated criteria and ordering, cards with reason bullets.

## Motion (Framer Motion)

Page fade/slide-up (250ms), card hover lift, collapsible filter groups (height), modal scale+fade, compare tray slide-up, variant pill `layoutId`.

## Breakpoints

Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Mobile-first.

## URL structure

| Route | Page |
|---|---|
| `/` | Home |
| `/cars` (+ query `q, brand, bodyType, fuelType, transmission, gearbox, seats, minPrice, maxPrice, sort`) | Catalogue |
| `/cars/:brandSlug/:modelSlug` | Car details |
| `/brands`, `/brands/:brandSlug` | Brands |
| `/compare?cars=id1,id2,…` | Compare |
| `/recommendations`, `/recommendations/budget?min=&max=`, `/recommendations/family?type=` | Recommendations |
| `/upcoming` | Upcoming cars |
| `/favourites` | Saved cars |
| `/about/data` | Data sources & methodology |
| `*` | 404 |

On GitHub Pages all routes are prefixed with `/ind-car-info`.

## Data display conventions

| Situation | Display |
|---|---|
| Value not verified / null | "Not Available" (italic, muted) |
| Price not verified | "Price not verified" |
| Price range | "₹X.XX Lakh – ₹Y.YY Lakh", "₹X.XX Lakh onwards", "₹X.XX Cr" |
| Claimed mileage | "X km/l (claimed)" |
| Real-world mileage | "~X km/l (real-world)" |
| Crash test | "X/5 adult — Agency (protocol)" + source link |
| Sale status unverified | amber badge "Sale status unverified" |
| Upcoming status | Confirmed (green) / Media report (amber) / Estimate (grey) |
| Editorial content | labelled "Editorial assessment" / "editorial shortlist" |
