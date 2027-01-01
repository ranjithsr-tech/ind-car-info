# Data pipeline: brochures to `cars.json`

Turns official brochures into reviewed, structured facts for `src/data/*.json`. Dev-only: nothing here ships with the website.

**Status:** step 1 (scan) is built. The engine, power (kW/PS) and boot/tank schema is done. The feature catalogue, extraction (page images), validation and the localhost review page are next. See `docs/ROADMAP.md`.

**Decided with the user:** feature states Yes / Not fitted / Not listed (for now); power shown as kW with PS where published, no bhp conversion (for now). The Hyundai brochures are only samples; more models and brands will be added later.

## Rules

- **Facts only.** Numbers, units and short labels (e.g. "Sunroof"). Never copy sentences, descriptions, footnote text or photos.
- **Source material stays local.** Brochure PDFs, extracted text and page images live in `work/` (git-ignored) or on your disk. Never commit them.
- **Every fact is traceable:** brochure, page and the value as printed, plus `verifiedAt` once it reaches `cars.json`. Brochure and page stay in `work/` only; `cars.json` has no `sourceUrl`.
- **Nothing is guessed.** Missing stays `null`. A person approves every fact on the review page before it can be merged.
- **Approaches are pluggable and temporary.** Each extraction approach is a separate module under `tools/pipeline/approaches/<name>/` producing the same staging format. When an approach is rejected its folder is deleted, and the pipeline keeps only what the chosen approach(es) need. The decision and the reason go in the log below.

## Layout

```
tools/pipeline/
  core/pdf-text.mjs     shared PDF text reader
  scan.mjs              step 1: inventory of a brochure folder
  render-pages.mjs     renders chosen PDF pages (optionally in tiles) to PNG for reading
  approaches/<name>/    (planned) one folder per extraction approach
work/                   git-ignored: extracted text, page images, staging, inventory.json
```

`tools/` is outside `src/`, so it is never part of the website build, lint or type-check. `pdfjs-dist` is a **dev dependency** only.

## Step 1: scan

```powershell
node tools/pipeline/scan.mjs --src "C:\path\to\Car-brochures" [--force]
# or: $env:BROCHURE_DIR = "C:\path\to\Car-brochures"; npm run pipeline:scan
```

(`npm run pipeline:scan -- --src ...` does not pass the argument in Windows PowerShell; use `node` directly or the environment variable.)

Expects one sub-folder per brand. Writes `work/inventory.json` and `work/text/<brand>/<file>/pNN.txt`. Results are cached by file size and modified time; `--force` re-reads everything. A spec page is a page with many measurement lines; a feature page is one dense with feature words. Both are guesses to point a reader at the right pages, not data.

Requires Node 22.13 or newer for `pdfjs-dist` 5.x (npm prints an engine warning on 22.12, but it works).

## Render pages

```powershell
node tools/pipeline/render-pages.mjs --pdf "<file.pdf>" --pages 5 --scale 3.5 --tiles 2x3
```

Writes PNGs to `work/pages/<name>/pNN[_rRcC].png` (git-ignored). Tiles keep small print legible when the page is read as an image.

## What the first scan found (25 brochures: Maruti 6, Tata 10, Mahindra 5, Hyundai 4)

**Readability of the text layer**

| Case | Files |
|---|---|
| No text at all (images only) | Mahindra XUV 7XO, Maruti Alto K10, Maruti S-Presso |
| Partly text | Tata Nexon CNG (4 of 11 pages), Tata Sierra TMGA (16 of 26), Tata Safari Red Dark (1 of 4), Maruti Dzire (1 of 6) |
| Text present but tables scrambled (values detached from labels, ticks lost) | Maruti Wagon R, Swift feature grid, Mahindra variant grid |
| Usable spec text | most others |

So the text layer is good for locating pages and reading labels, and unreliable for tables. Per-variant availability and feature grids are ticks and dashes, which only show up in the page image.

**How brands differ (all verified in the extracted text)**

| Topic | What brochures do |
|---|---|
| Power units | **No brand uses bhp.** Maruti: kW and PS. Hyundai: kW and PS. Tata: mostly PS, some kW. Mahindra: kW only. kW is the only unit that appears for every brand. |
| Number formats | Thin-space thousands ("4 565"), combined dimensions ("3995*1804*1620", "3990 × 1821 × 1647 (with ski racks)"), ranges ("1500-3500 r/min"), footnote marks on values |
| Boot space | Measured differently: VDA (Maruti), ISO V215 (Mahindra). Values are not directly comparable. Varies by fuel (CNG often "-") |
| Fuel tank | CNG tank quoted as water-filling capacity |
| Mileage | Present on Maruti spec pages. Not on the Hyundai, Tata or Mahindra spec pages read so far (needs another official source) |
| Bi-fuel cars | Separate petrol-mode and CNG-mode power and torque (Tata, Celerio) |
| Variants | Trim names differ per brand (LXi/VXi/ZXi, HX 2..HX 10, MX1/AX7L, Smart/Pure/Creative/Fearless with "+ S / + PS" suffixes), combined with engine and gearbox availability |
| Special editions | Dark, Red Dark, Camo: short separate brochures |

**Feature vocabulary.** About 1,280 distinct feature labels were found in the feature pages; only 5 are identical across all four brands and about 1,200 appear in one brand. Many are the same feature worded differently ("Body Coloured ORVMs" / "Body Coloured Outside Rear View Mirrors"), so text matching cannot unify them. A curated catalogue with synonyms is required.

## Common dataset design

Proposed, awaiting confirmation unless marked decided.

- **Open feature catalogue (data, not code).** `src/data/feature-catalogue.json`: each feature has a key, label, group (Safety, Comfort, Infotainment, Interior, Exterior), value type (yes/no, text, number with unit) and synonyms. The car page and compare table are rendered from the catalogue, so a feature that first appears in a new brand's brochure is added to the catalogue (approved in review) and then shows for every model that has a state for it, with no code change.
- **Feature state per variant:** `yes`, `optional`, `no`, or absent.
  - `yes`: the brochure lists it for that variant.
  - `optional`: listed as optional or accessory.
  - `no`: the brochure's grid explicitly shows it absent for that variant (dash).
  - absent: the brochure doesn't mention it. This means "unknown", not "no".
- **Compare labels:** Yes (tick), "Not fitted" for `no`, "Not listed" for absent. Never "N/A" for a feature, and never treat "Not listed" as "doesn't have it". Rows where every selected car is "Not listed" are hidden. "Not listed" versus "Yes" is shown as a data gap, not as a real difference.
- **Specs keep the unit as published** (kW, PS, Nm, kgm), with a small units table for conversion where needed. Store the boot-space method next to the value; compare warns when methods differ.
- **Variants** are trim x gearbox x fuel, each pointing at its engine and carrying its own feature states.

## Approach log

| Approach | Status | Result |
|---|---|---|
| Text-layer scan (`scan.mjs`) | Built, kept as core | Locates pages and reads labels; cannot read tables or grids reliably |
| Vision: read page images, fill staging, you review | Next | Planned for tables, variant grids and image-only PDFs |
| Official website HTML pages | Not tried | Candidate cross-check where a brand publishes HTML specs |

## Prices and cross-checks (current practice)

- Per-variant ex-showroom and on-road prices are read from rendered price-breakup pages (each variant row opened in turn). The helper lives in git-ignored `work/portal/`; raw output stays there.
- Spec values: brochure first. User-supplied sheets fill gaps and are checked against the brochure and other car websites. Where they disagree, the brochure wins and the difference is reported to the user.
- A trim's dual-tone (DT) price row is skipped when the plain trim exists; edition trims (Dark, CAMO) are not entered as separate variants.
- Power is stored only in kW/PS as published. Websites that show only bhp leave `maxPowerKw` null.
- One powertrain row per certified mileage figure: if MT mileage differs by trim, there are two MT rows named with their trims.

## Cleanup rule

When the approaches are compared, delete every rejected approach folder and any helper used only by it. Keep the thin shared interface only if more than one approach remains or a future one is planned; otherwise remove it too. Update this page and `docs/ROADMAP.md` in the same commit.
