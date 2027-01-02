---
inclusion: always
---

# Project context: CarLoverz (ind-car-info)

Brand: **CarLoverz** (domain carloverz.in; formerly "CarVista India"). Name lives in `APP_NAME` / `BRAND_PARTS` (`src/constants`) and the `Wordmark` component; `index.html` has the static title. localStorage keys intentionally keep the `carvista_` prefix.

Indian car discovery & comparison web app. React 18 + TypeScript (strict) + Vite 5 + Tailwind 3 + React Router 6 + Framer Motion + Lucide; tests with Vitest + RTL. Static JSON data, no backend (V1).

- Live: https://carloverz.in (GitHub Pages + custom domain; DNS at Hostinger: 4 A records `@` → 185.199.108–111.153, `www` CNAME → ranjithsr-tech.github.io). Deployed by `.github/workflows/deploy-pages.yml` on every push to `main`; base path comes from `actions/configure-pages`.
- Repo: https://github.com/ranjithsr-tech/ind-car-info (public, branch `main`)
- Local path: `d:\Projects\indian-car-website`

Read before non-trivial work: `README.md`, `docs/ARCHITECTURE.md`, `docs/DATA_SCHEMA.md`, `docs/ROADMAP.md` (to-do list, known issues, decision log), `docs/PLATFORM_PLAN.md` (planned hosting, database, accounts, images; keep new data work database-ready).

## Coming-soon mode (currently ON)

**Standing rule: the public site shows only "Launching soon" until the user explicitly confirms the launch.** Never set `VITE_COMING_SOON` to `'false'`, and never add product words, data or links to the gate page, title or meta tags, on your own initiative.

Live visitors see `pages/ComingSoon` (name + "Launching soon" only; never add product text, and keep the gate importing `constants/brand.ts`, not `constants/index.ts`); `?show=true` grants remembered preview access. Controlled by `VITE_COMING_SOON`: production builds are gated unless it is exactly `'false'` (fail-safe); dev/tests are unaffected. To launch, set it to `'false'`.

## Non-negotiable data rules

- Data entry: facts only (numbers, short feature names). Source order: official brochures first, cross-checked against other car websites; if no official brochure or info is available, enter the value found on those sites. Never copy wording or photos; keep source PDFs out of the repo. No `sourceUrl` on car data and never name a source website anywhere in the repo (docs, data, code comments, commits). Changing facts get `verifiedAt`. Other-site pages are read privately under git-ignored `work/`. Engine figures go in `powertrains` (one entry per engine + gearbox; CNG mileage is km/kg). See `docs/DATA_SCHEMA.md`.
- Never invent or guess prices, specs, ratings, launch dates or images. Missing = `null` = "Not Available" / "Price not verified". Never show as 0.
- Keep claimed vs real-world mileage, ex-showroom vs on-road price (on-road is stored per variant as `priceOnRoadINR`; no city is mentioned in the UI for now), model vs variant data separate.
- Unverified sale status must be labelled; never present such cars as on sale.
- No safety/family scores without documented methodology + data.
- NCAP ratings: only from the official Bharat NCAP (bncap.in) and Global NCAP (globalncap.org) results, never from car websites or user sheets. Store agency, adult and child stars, test protocol/year, tested variant and the official result URL. Both sites render with JavaScript: read them with headless Chrome.
- Upcoming cars stay separate from the catalogue and carry Confirmed / Media report / Estimate labels.
- Images: only show a photo on the model it depicts. Otherwise the body-type `CarIllustration`. No images from other car portals. Self-hosted images go in `public/images/cars/` + `src/data/image-overrides.json` (currently empty).
- The current dataset has 0 verified prices/specs; 5 models with variants; 0 with photos (all body-type illustrations; final images planned as AI-generated, must be labelled "AI-generated image"); 15 brands with no models.

## Architecture rules

- Only `src/repositories/dataset.ts` imports JSON. Components → hooks/services → repositories → mappers.
- All localStorage via `src/hooks/persistentIdStore.ts`.
- Shared helpers go in `src/utils/`, not exported from component files.
- Base-path aware: router uses `import.meta.env.BASE_URL`; absolute URLs via `absoluteAppUrl()`; self-hosted images via `localImageUrl()`.
- Keep dependencies minimal; ask before adding packages.

## Data pipeline (dev-only, see docs/DATA_PIPELINE.md)

- Brochures live outside the repo (`C:\Users\Ranjithkumar\Downloads\Car-brochures\<brand>`). Extracted text, page images and staging go in `work/` (git-ignored; copyrighted material, never commit).
- `tools/pipeline/` is not part of the website. Approaches are pluggable; delete rejected ones and their helpers once compared. Log decisions in `docs/DATA_PIPELINE.md`.
- Run the scan with `node tools/pipeline/scan.mjs --src <folder>` (npm script args break in PowerShell).
- Brochure power is kW/PS (never bhp); feature state absent means "Not listed", not "No".

## Workflow the user expects

- Implement in small steps; after each change run: `npx tsc -p tsconfig.app.json --noEmit`, `npx vitest run`, `npx eslint .`, and `npm run build` when relevant.
- Then commit with a clear message and `git push` to `origin main` (credentials are stored in Windows Credential Manager; push works from the agent shell). Confirm local == `origin/main`.
- Update `docs/ROADMAP.md` (and other docs) when finishing or discovering work.
- Tests contain assertions about real dataset facts; update them deliberately when data changes.
- Visual checks: `npm run build`, start `npx vite preview --port 4173 --strictPort` as a background process, screenshot with headless Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe --headless=new --screenshot=... --window-size=...`). For mobile widths, serve a wrapper HTML with a 390 px iframe from `dist/` (small `--window-size` alone renders blank). Stop the preview process afterwards.

## Windows / PowerShell gotchas (learned the hard way)

- Shell is Windows PowerShell 5.1: no `&&`, no `tail`; use `;` and `Select-Object -Last N`.
- Files have CRLF line endings: multi-line `.Replace()` / regex edits in PowerShell often silently don't match. Prefer the `str_replace` tool, and verify each edit (e.g. count matches) — a bulk script once reported success while changing nothing.
- `Set-Content`/`Get-Content -Raw` can corrupt UTF-8 (₹, —, …). Use `[IO.File]::ReadAllText/WriteAllText` with UTF-8 (no BOM), or the file tools.
- `Invoke-WebRequest` hides 4xx bodies; use `curl.exe`.
- `gh` CLI is not installed.
- `npm create vite` is interactive and hangs; the project was scaffolded manually.
