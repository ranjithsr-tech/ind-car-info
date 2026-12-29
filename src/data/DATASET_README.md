# Indian Car Website JSON Starter Dataset

## Included
- `brands.json`: manufacturer directory
- `cars.json`: model catalogue with normalized specification, price, image, editorial and variant structures
- `comparisons.json`: comparison templates
- `recommendations.json`: use-case recommendation collections
- `source-registry.json`: official and secondary reference sources
- `manifest.json`: schema version, coverage and data quality rules

## Important data-quality note
This is a **starter catalogue**, not a complete, fully verified 2026 variant/specification database. It contains a broad model seed across Indian-market brands. Exact live variant names, prices, powertrain combinations, equipment, safety ratings and image assets are intentionally left null/pending unless verified. Do not show null values as facts.

The first five models with explicit variant records are Dzire, Creta, Nexon, XUV 3XO and Urban Cruiser Hyryder. Variant labels themselves should be checked against each current official brochure before publishing.

## Image handling
Use direct HTTPS image asset URLs in `images.exteriorImageUrl`, `images.interiorImageUrl` and `images.galleryImageUrls`. A model-page URL is not an image URL and cannot be rendered in an `<img>` element. Prefer manufacturer media assets or properly licensed image providers. Do not hotlink images from other car portals.

## Recommended frontend data access
Create a repository layer such as `src/data/repositories/carRepository.ts` with methods:
- `getAllCars()`
- `getCarById(id)`
- `getCarsByBrand(brandId)`
- `filterCars(filters)`
- `compareCars(carIds)`
- `getRecommendations(useCaseId)`

Keep UI components independent of raw JSON structure.

## Before public launch
1. Enrich every model with official variant names and variant-specific specs.
2. Verify current ex-showroom prices and timestamp them.
3. Add city/state on-road price data separately.
4. Add Bharat NCAP/Global NCAP ratings only with test protocol, tested variant and source.
5. Validate every external image URL, licensing and hotlink policy.
6. Add `verifiedAt` and `sourceUrl` to all changing facts.
7. Review discontinuations and newly launched models monthly.
