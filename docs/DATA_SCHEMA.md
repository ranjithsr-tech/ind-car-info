# Data schema and integration

Version 1 reads static JSON from `src/data/`. The dataset (schema `1.0.0`) was supplied as a starter catalogue; see `src/data/DATASET_README.md`.

## Data flow

```
src/data/*.json ──► repositories/dataset.ts ──► repositories/mappers.ts ──► domain types (src/types/index.ts)
                         (only JSON import)        (validation + normalisation)
                                                                │
                     CarRepository / BrandRepository / UpcomingCarRepository / CatalogueRepository
                                                                │
                              ComparisonService / RecommendationService / hooks
                                                                │
                                                        pages & components
```

Components never import JSON. To move to an API, replace `dataset.ts` (or the repository classes) with an adapter that returns the same domain types.

## Files

| File | Shape | Used for |
|---|---|---|
| `brands.json` | `RawBrand[]` | Brand pages, filters |
| `cars.json` | `RawCar[]` | Catalogue, details, comparison |
| `comparisons.json` | `RawComparison[]` | "Popular comparisons" |
| `recommendations.json` | `RawRecommendation[]` | Editorial shortlists (budget, family, city, highway, EV) |
| `source-registry.json` | `RawSource[]` | Data sources page |
| `manifest.json` | dataset metadata | Disclaimer, schema version |
| `upcoming-cars.json` | `RawUpcomingCar[]` | Upcoming page — **added by us, currently `[]`** |
| `image-overrides.json` | `RawImageOverrides` | Temporary self-hosted photos per car id, plus hero images — **added by us** |

Raw types live in `src/types/raw.ts`.

## Mapping rules (enforced in `mappers.ts`)

- `null`, wrong types, `0` and negative numbers become `null` and are shown as **Not Available**.
- Only `https:` URLs are kept for images, brand logos, websites and sources.
- Variants with `name: null` (the `…-variant-data-pending` placeholders) are dropped.
- `marketStatus` other than `on-sale`/`available`/`discontinued` → `saleStatus: 'unverified'` (shown with a label, never as on sale).
- `bodyType` is mapped to a filter category (Hatchback, Sedan, SUV, MUV, Pickup); the original label is kept as `segmentLabel` (e.g. "Midsize SUV").
- Fuel: `petrol, diesel, cng, electric, strong-hybrid`. Transmission: `manual, imt, amt, automatic, cvt, ivt, dct`. iMT counts as *manual* for the manual/automatic filter.
- A family-suitability `score` is discarded unless `methodology` is also provided.
- An NCAP rating is discarded unless it has an `agency` and an https `sourceUrl`.
- Cars with an unknown `brandId` or `bodyType` are rejected and listed in `dataset.rejectedCarIds` (the test suite asserts this list is empty for the real data).
- Comparison/recommendation ids that don't match a car are removed.

## Optional fields the app already reads

Not present in the starter data. When you add them, the UI shows them without code changes.

```jsonc
// on a car
"price": { "...": "...", "sourceUrl": "https://…", "verifiedAt": "2027-01-10" },
"specifications": { "...": "...", "sourceUrl": "https://…", "verifiedAt": "2027-01-10" },
"variants": [{ "...": "...", "priceVerifiedAt": "2027-01-10", "sourceUrl": "https://…" }],
"safety": {
  "airbags": 6,
  "ncap": { "agency": "Bharat NCAP", "protocol": "BNCAP 2023", "adultRating": 5, "childRating": 5,
            "testedVariant": "…", "testedAt": "2024-…", "sourceUrl": "https://…" }
},
"features": { "safety": [], "infotainment": [], "comfort": [], "interior": [], "exterior": [] },
"editorial": { "pros": ["…"] /* or {"text","category"} */, "familySuitability": { "score": 8, "reasons": [], "methodology": "…" } }

// on a brand
"logoUrl": "https://…"   // licensed direct image URL
```

`upcoming-cars.json` entry:

```json
{
  "id": "brand-model", "brandId": "tata", "name": "Model", "bodyType": "compact-suv",
  "fuelTypes": ["electric"], "announcementType": "confirmed | media-report | estimate",
  "expectedLaunch": "Q3 2027", "expectedPriceMinINR": null, "expectedPriceMaxINR": null,
  "imageUrl": null, "highlights": [], "sourceUrl": "https://…", "verifiedAt": "2027-01-10"
}
```

## Temporary images

`image-overrides.json` maps a car id to files in `public/images/` (paths like `images/cars/jeep-compass.jpg`, resolved against the deploy base path). Only plain `images/...` paths with jpg/png/webp/avif extensions are accepted. Images from `cars.json` always come first, so adding a licensed URL there takes precedence automatically. To retire a temporary photo, delete its entry and file.

Currently empty. The Jeep Compass and Toyota Fortuner stock photos were removed; all cars use body-type illustrations until final (AI-generated, labelled) images are ready.

## Units

Prices: integer INR, ex-showroom. Dimensions: mm. Boot/fuel tank: litres. Power: bhp. Torque: Nm. Mileage: km/l (claimed and real-world kept separate). Range: km. Battery: kWh.
