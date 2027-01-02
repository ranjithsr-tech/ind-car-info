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
- `powertrains` entries need an `id`; duplicates are dropped. CNG gets mileage unit km/kg, everything else km/l.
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

## Engine and gearbox options (`powertrains`)

A model usually has several engine + gearbox combinations, each with its own power, torque and mileage (for example petrol manual, petrol automatic, diesel, CNG). Add them as `powertrains` on the car, one entry per row of the manufacturer's specification table:

```jsonc
"powertrains": [
  {
    "id": "nexon-1.2-petrol-mt",          // unique within the car
    "name": null,                          // optional display name; otherwise built, e.g. "1.2L Petrol · Manual"
    "fuel": "petrol",                      // petrol | diesel | cng | electric | strong-hybrid
    "transmission": "manual",              // manual | imt | amt | automatic | cvt | ivt | dct
    "displacementCc": 1199, "configuration": "3-cylinder turbo",
    "maxPowerKw": 88.2, "maxPowerPs": 120, // as the brochure states them; enter only what is published, never convert
    "maxTorque": 170,                      // Nm
    "bootSpaceLitres": 382,                // differs by fuel (CNG tanks use boot space); falls back to specifications.bootSpaceLitres
    "fuelTankLitres": 44,                  // petrol / diesel tank
    "cngTankWaterLitres": null,            // CNG tank is quoted as water-filling capacity
    "claimedMileage": 17.4,                // manufacturer / ARAI. km/l, or km/kg when fuel is cng
    "realWorldMileage": null,              // never copy a claimed figure here
    "batteryKwh": null, "claimedRangeKm": null, "charging": { "ac": null, "dc": null },
    "sourceUrl": "https://…", "verifiedAt": "2027-01-10"
  }
]
// and, on a variant, the engine it is sold with:
"variants": [{ "id": "…", "name": "…", "fuel": "petrol", "transmission": "manual", "powertrainId": "nexon-1.2-petrol-mt", "priceExShowroomINR": null, "priceOnRoadINR": null }]
```

How the app uses it:
- **Details page:** an "Engine & gearbox options" table (only columns with data); the selected variant's engine is highlighted.
- **Compare:** each car has an engine picker. With no engine chosen, figures show as a range (e.g. "99–113 kW"), are marked "(some engines)" when only part of the range is known, and are **not** ranked. Choosing a variant or an engine gives exact figures, which are ranked and used in the summary.
- **Mileage units:** CNG is km/kg and shown in its own rows; it is never mixed with km/l.
- **Fuel cost estimator:** needs one engine with verified mileage; petrol/diesel only for now.
- **Power** is stored and shown in kW and PS exactly as published (no brand uses bhp). Compare has separate "Max power (kW)" and "Max power (PS)" rows, so a PS-only car is never converted into kW.
- **Boot space and tanks** belong to the engine, because fuel changes them. `specifications.bootSpaceLitres` / `fuelTankLitres` are only defaults for engines that don't give their own. Record how boot space was measured in `specifications.bootSpaceMethod` ("VDA", "ISO V215", ...); compare warns when cars use different methods.
- The older model-level fields in `specifications` (`engine`, `claimedMileage`, `realWorldMileage`, `battery`) are **not read** any more: they don't say which engine or unit they mean. Enter engine data as `powertrains`.
- A `powertrainId` that matches no powertrain is dropped. Zero or negative figures count as missing.

## Sourcing rules for new data

- **Facts only.** Enter numbers, names and yes/no features that are publicly available (from an official brochure, price list or website). Short factual labels such as "Sunroof" or "6 airbags" are fine.
- **Never copy wording.** Don't paste sentences, marketing descriptions or editorial text from brochures or other sites. Don't use brochure photos. Write any descriptive text yourself and label it editorial.
- **Cite and date.** Changing facts (price, specs) carry `verifiedAt`. Car data has no `sourceUrl` (decision: source websites are not named in the repo). Crash ratings keep their official result link. Values come from official brochures first, cross-checked against other car websites; where no official information exists, the value from those sites is used.
- **Missing means `null`.** Never estimate, never use 0.
- **Keep source PDFs out of the repository** (copyright and size); store only the extracted values and the link.

## Database readiness

The JSON is kept shaped like the planned PostgreSQL tables (stable ids as primary keys, units in field names, same validation rules). Draft table list: [PLATFORM_PLAN.md](PLATFORM_PLAN.md#planned-tables-draft).

## Temporary images

`image-overrides.json` maps a car id to files in `public/images/` (paths like `images/cars/jeep-compass.jpg`, resolved against the deploy base path). Only plain `images/...` paths with jpg/png/webp/avif extensions are accepted. Images from `cars.json` always come first, so adding a licensed URL there takes precedence automatically. To retire a temporary photo, delete its entry and file.

Currently empty. The Jeep Compass and Toyota Fortuner stock photos were removed; all cars use body-type illustrations until final (AI-generated, labelled) images are ready.

## Units

Prices: integer INR, ex-showroom. Dimensions: mm. Boot/fuel tank: litres (CNG tank: water-filling litres). Power: kW and PS as published (no bhp, no conversion). Torque: Nm. Mileage: km/l (claimed and real-world kept separate). Range: km. Battery: kWh.

## On-road price

On-road price is stored per variant as `priceOnRoadINR` and shown as "On-road price". Ex-showroom and on-road stay separate fields. No city wording is shown for now; revisit when cross-checking.
