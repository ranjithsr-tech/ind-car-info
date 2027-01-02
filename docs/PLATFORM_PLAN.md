# Platform plan: hosting, database, accounts, images

**Status: planned, not built.** These are the current decisions. They may change once implementation starts; update this file when they do and note the change in the decision log at the end.

## Summary

| Part | Now | Planned |
|---|---|---|
| Code and car data | Public GitHub repo, car data as JSON in `src/data/` | **Private** GitHub repo, JSON stays the source until the database exists |
| Build and hosting | GitHub Pages | **Cloudflare Pages** (builds from the private repo on every push to `main`, serves carloverz.in) |
| Car database | None (JSON files) | **Supabase PostgreSQL**, Mumbai region (`ap-south-1`), added when visitor accounts are built |
| Visitor accounts | None | **Supabase Auth** |
| Images | Body-type illustrations only | **AI-generated photos in the repo** (`public/images/cars/`), moved to **Cloudflare R2** when they outgrow the repo |
| Domain | carloverz.in at Hostinger, pointed to GitHub Pages | Same domain, pointed to Cloudflare Pages |

The public site stays on "Launching soon" until the owner confirms the launch (see the standing rule in `.kiro/steering/project-context.md`).

## 1. Hosting: Cloudflare Pages

**Update:** the Cloudflare dashboard now offers **Workers (static assets)** first; it does the same job as Pages. The repo supports it with `wrangler.jsonc` (serves `dist/`, `not_found_handling: single-page-application` so deep links get `index.html` with 200). Dashboard settings: build command `npm run build`, deploy command `npx wrangler deploy`, build variables `NODE_VERSION=22` and `VITE_COMING_SOON=true` under Settings > Build > Build variables and secrets. `public/_headers` works for both, and adds `noindex` on `*.workers.dev` URLs. The notes below that mention Pages apply equally.

- The repo becomes private. Cloudflare Pages connects to the private GitHub repo on the free plan.
- Build settings: `npm run build`, output folder `dist`, base path `/` (no `VITE_BASE`).
- Free plan limits that matter (checked on the Cloudflare docs): 20,000 files per site, 25 MiB per file, 500 builds per month. The planned site is well inside these.
- Environment variables: `NODE_VERSION=22` and `VITE_COMING_SOON=true` for **both production and preview** builds. Preview URLs (`*.pages.dev`) are public. The gate is also fail-safe: every production build shows "Launching soon" unless `VITE_COMING_SOON` is exactly `false`, so a missing variable cannot expose the site.
- Deep links: no `_redirects` file. When the build has no `404.html`, Cloudflare Pages serves `index.html` for unknown paths with status 200 (a `/* /index.html 200` rule is flagged by Cloudflare as a possible infinite loop). Done.
- `public/_headers` (done): content security policy, frame options, referrer and permissions policy, long caching for hashed `assets/*`. Tested locally in headless Chrome with no violations. When Supabase or R2 are added, extend `connect-src` / `img-src`.
- Domain: point carloverz.in and www to Cloudflare Pages, either by changing the DNS records at Hostinger or by moving the domain's nameservers to Cloudflare. Then switch off GitHub Pages and remove `.github/workflows/deploy-pages.yml`.
- Owner does: create the Cloudflare account, connect the repo, set the environment variable, change DNS. The agent prepares files, settings and a checklist.

## 2. Data: JSON now, PostgreSQL later

- **Now:** car data stays in JSON in the repo. The site is read-only for visitors and only the owner and the agent edit data, so git gives free versioning, review and backup.
- **Trigger for the database:** building visitor accounts.
- **Then:** Supabase PostgreSQL holds the car data (public read-only) and user data (each user only their own rows). At build time the car data can still be exported to static JSON for speed, so the public pages do not depend on the database being up.
- Row-level security rules enforce access in the database itself, not only in app code.
- The public (anon) key is safe in the browser only with correct access rules. The service-role key never goes into the website or the repo.

### Keep the JSON database-ready (applies to all data work now)

- Stable ids for brands, models, powertrains and variants. They become primary keys.
- Records shaped like the planned tables; units in field names (`maxPowerKw`, `lengthMm`) map one-to-one to columns.
- The data validator enforces the same rules the database will (no zero for missing, positive whole-rupee prices, km/kg for CNG, valid references).
- Source notes (brochure page, cross-check notes) stay private in `work/`, never in published data.

### Planned tables (draft)

| Table | Contents | Who can write |
|---|---|---|
| `brands` | Brand records | Admin / import |
| `models` | One row per model: body type, dimensions, boot, sale status | Admin / import |
| `powertrains` | One engine + gearbox (or battery) option per model | Admin / import |
| `variants` | Trim x gearbox x fuel, linked to a powertrain | Admin / import |
| `variant_prices` | Price type (ex-showroom / on-road), amount, optional city, verified date; keeps history | Admin / import |
| `ncap_ratings` | Official Bharat NCAP / Global NCAP results | Admin / import |
| `features`, `variant_features` | Feature catalogue and per-variant states | Admin / import |
| `images` | Model id, role, file path or URL, alt text, source type, credit | Admin / import |
| `profiles` | Visitor profile | The user (own row) |
| `saved_cars`, `compare_lists` | Visitor's saved models / variants | The user (own rows) |

Everyone can read the car tables. Visitors can update only their own profile and saved lists.

## 3. Visitor accounts: Supabase Auth

- Car data is read-only for visitors; the only thing they change is their own account data.
- Supabase Auth provides sign-up, login, email verification, password reset and social logins (e.g. Google).
- Favourites and compare lists are stored in the browser today through `src/hooks/persistentIdStore.ts`. For logged-in users they will sync to `saved_cars` / `compare_lists`; guests keep browser storage.
- Legal: storing accounts brings in India's Digital Personal Data Protection Act 2023. Needed before launch: privacy policy, consent at sign-up, a way to delete the account and its data. The legal text should be reviewed by someone qualified.

## 4. Cost

| Stage | Plan | Cost |
|---|---|---|
| Development | Supabase Free | $0. Projects pause after 1 week without database activity and have no automatic backups. Acceptable: no real users yet and car data is in git. Resume from the dashboard. |
| Launch with accounts | Supabase Pro | About $25/month ($300/year), plus 18% GST for an Indian billing address. Never paused, daily backups kept 7 days, 8 GB disk, 100,000 monthly users. Spend cap on by default. |
| Hosting | Cloudflare Pages Free | $0 |
| Images | Repo (free); later Cloudflare R2 | R2: 10 GB stored free per month, no bandwidth charges, then $0.0185 per GB-month (rate from 1 January 2027) |

Prices were read from the providers' pricing pages; recheck before subscribing.

Alternative considered: all-Cloudflare (Pages + Workers + D1). No pausing and about $0-5/month, but D1 is SQLite and there is no ready-made visitor login, so accounts and access rules would be built by hand. Rejected for now because a maintained login service is safer.

## 5. Images

- **Source for now:** AI-generated photos made by the owner with an AI image tool, using one standard prompt so every model has the same angle, background and size. Each image is checked against the real car (grille, lights, wheels) before use. Never images from other car portals.
- **Label:** every AI image shows "AI-generated image" in the UI.
- **Per model:** one main exterior photo (front three-quarter view) first. The data supports a gallery later (`exterior-rear`, `interior`), but AI interiors are often wrong, so those wait for better sources.
- **Storage now:** optimised images in the repo under `public/images/cars/` (WebP, two sizes of about 800 and 1600 px wide), registered in the image data and served by Cloudflare Pages. Estimated total for all models: about 150 MB.
- **Originals:** the large files from the AI tool stay on the owner's PC (for example `Downloads\Car-images`), like the brochures. Only optimised copies go into git.
- **Later:** when images pass a few hundred MB or galleries are added, move them to Cloudflare R2 on `images.carloverz.in` and remove them from the repo. Images live in one place at a time, never both. Only image addresses change, because the app builds them through one helper (`localImageUrl()`).
- Models without a photo keep the body-type illustration.
- Git limits: files under 100 MB, whole repo ideally under about 1 GB. Replaced images stay in git history, so optimise before committing and replace rarely.

## 6. Build order (planned)

1. Data tooling: one reusable import tool, a self-check in the price script, and a data validator that mirrors the database rules.
2. Image support: gallery-ready image data, the AI label, and an import script that converts the owner's files.
3. Move hosting to Cloudflare Pages and make the repo private (owner does the account and DNS steps).
4. Continue data entry for the remaining models, then the NCAP pass from the official sites.
5. Visitor accounts: Supabase project, tables, access rules, login UI, privacy policy; switch to Supabase Pro before accounts go public.

## Decision log

| Date | Decision | Why |
|---|---|---|
| 2027-01 | Keep car data as JSON until accounts are built | Free, versioned, reviewable, fast; site is read-only |
| 2027-01 | Supabase PostgreSQL + Supabase Auth for the database and accounts | Relational data, database-level access rules, ready-made login; plain PostgreSQL, so no lock-in |
| 2027-01 | Supabase Free for development, Pro at launch | Free pauses and has no backups; unacceptable once real users exist |
| 2027-01 | Cloudflare Pages for hosting, repo made private | Free with a private repo, preview builds, header and redirect files |
| 2027-01 | AI-generated main photo per model, in the repo first, R2 later | Consistent visuals now; cheap storage path when images grow |
