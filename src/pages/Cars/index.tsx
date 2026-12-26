import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal, ChevronDown, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BodyType, Car, FuelType, SortOption, TransmissionGroup, TransmissionType } from '@/types';
import { useCarFilters } from '@/hooks/useCarFilters';
import { usePageMeta } from '@/hooks/usePageMeta';
import { carRepository } from '@/repositories/CarRepository';
import { brandRepository } from '@/repositories/BrandRepository';
import { BODY_TYPES, FUEL_TYPES, TRANSMISSION_TYPES, TRANSMISSION_GROUPS, SEATING_OPTIONS, SORT_OPTIONS, CARS_PER_PAGE } from '@/constants';
import { formatPrice, pluralise } from '@/utils/format';
import { getMinPrice, hasTransmissionGroup } from '@/utils/carHelpers';
import { parseFilterParams, serializeFilterParams } from '@/utils/filterParams';
import CarCard from '@/components/car/CarCard';
import RangeSlider from '@/components/common/RangeSlider';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';

const PRICE_MAX = 5000000;
const PRICE_STEP = 50000;
const TOP_BRANDS = 8;
const ICE_FUELS: FuelType[] = ['Petrol', 'Diesel', 'CNG', 'Strong Hybrid'];
const lakh = (v: number) => (v === 0 ? '₹0' : `₹${Math.round(v / 100000)}L`);

// ─── Small building blocks ───────────────────────────────────────────────────

const FilterGroup: React.FC<{ title: string; defaultOpen?: boolean; children: React.ReactNode }> = ({ title, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border last:border-0">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex w-full items-center justify-between py-3 text-sm font-semibold text-text-primary">
        {title}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="-mx-1 overflow-hidden">
            <div className="px-1 pb-4 pt-0.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

function Checks<T extends string>({ items, selected, onToggle, count, label }: {
  items: readonly T[];
  selected: T[];
  onToggle: (v: T) => void;
  count: (v: T) => number;
  label?: (v: T) => string;
}) {
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map(item => {
        const n = count(item);
        if (n === 0 && !selected.includes(item)) return null;
        return (
          <li key={item}>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-text-secondary hover:text-text-primary">
              <input type="checkbox" checked={selected.includes(item)} onChange={() => onToggle(item)} className="h-4 w-4 rounded accent-accent" />
              <span className="flex-1">{label ? label(item) : item}</span>
              <span className="text-xs tabular-nums text-text-muted">{n}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

const Chip: React.FC<{ label: string; onRemove: () => void }> = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-light py-1 pl-2.5 pr-1 text-xs font-medium text-accent">
    {label}
    <button type="button" onClick={onRemove} aria-label={`Remove filter ${label}`} className="rounded-full p-0.5 hover:bg-accent/10"><X className="h-3 w-3" /></button>
  </span>
);

// ─── Page ───────────────────────────────────────────────────────────────────

const CarsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const brands = useMemo(() => [...brandRepository.getAllBrands()].sort((a, b) => a.name.localeCompare(b.name)), []);
  const brandIds = useMemo(() => brands.map(b => b.id), [brands]);
  const initial = useMemo(() => parseFilterParams(params, brandIds), []); // eslint-disable-line react-hooks/exhaustive-deps

  const f = useCarFilters(initial.filters);
  const { filters, setFilters, sort, setSort, filteredCars, activeFilterCount } = f;
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);
  const filterBrandCount = useMemo(() => brandIds.filter(id => (brandRepository.getModelCounts().get(id) ?? 0) > 0).length, [brandIds]);

  // Collapsed: brands with the most models, plus any already selected. Expanded: all, A–Z.
  const visibleBrandIds = useMemo(() => {
    const counts = brandRepository.getModelCounts();
    // Brands without any catalogue model are omitted; they would match nothing.
    const withModels = brandIds.filter(id => (counts.get(id) ?? 0) > 0 || filters.brands.includes(id));
    if (showAllBrands) return withModels;
    const top = new Set([...withModels].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0)).slice(0, TOP_BRANDS));
    filters.brands.forEach(id => top.add(id));
    return withModels.filter(id => top.has(id));
  }, [showAllBrands, brandIds, filters.brands]);

  useEffect(() => { setSort(initial.sort); }, [initial.sort, setSort]);

  // URL → state (e.g. a home-page chip while already on /cars)
  useEffect(() => {
    const parsed = parseFilterParams(params, brandIds);
    if (serializeFilterParams(parsed.filters, parsed.sort).toString() !== serializeFilterParams(filters, sort).toString()) {
      setFilters(parsed.filters);
      setSort(parsed.sort);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // State → URL (shareable, SEO-friendly)
  useEffect(() => {
    const next = serializeFilterParams(filters, sort);
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, sort]);

  const all = carRepository.getAllCars();
  const pricedCount = useMemo(() => all.filter(c => getMinPrice(c) !== null).length, [all]);
  const totalPages = Math.max(1, Math.ceil(filteredCars.length / CARS_PER_PAGE));
  const paged = filteredCars.slice((page - 1) * CARS_PER_PAGE, page * CARS_PER_PAGE);

  const heading = filters.bodyTypes.length === 1 && filters.fuelTypes.length === 0
    ? `${filters.bodyTypes[0]} cars in India`
    : filters.fuelTypes.length === 1 && filters.fuelTypes[0] === 'Electric' ? 'Electric cars in India' : 'Car catalogue';
  usePageMeta(heading, `Browse ${all.length} car models sold in India. Filter by brand, budget, body type, fuel, transmission and seating.`);

  const count = useCallback(<T,>(pred: (c: Car, v: T) => boolean) => (v: T) => all.filter(c => pred(c, v)).length, [all]);
  const powertrain = filters.fuelTypes.length === 1 && filters.fuelTypes[0] === 'Electric' ? 'ev'
    : filters.fuelTypes.length === ICE_FUELS.length && ICE_FUELS.every(x => filters.fuelTypes.includes(x)) ? 'ice' : 'any';

  const goTo = (p: number) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const sidebar = (
    <div>
      <div className="mb-1 flex items-center justify-between border-b border-border pb-3">
        <span className="text-sm font-bold">Filters</span>
        {activeFilterCount > 0 && (
          <button type="button" onClick={f.clearFilters} className="text-xs font-semibold text-accent hover:underline">Clear all ({activeFilterCount})</button>
        )}
      </div>

      <FilterGroup title="Budget (ex-showroom)">
        {pricedCount === 0 ? (
          <p className="text-xs leading-relaxed text-text-secondary">
            Prices are still being verified, so the budget filter can't match any car yet. Setting it would hide every result.
          </p>
        ) : (
          <>
            <RangeSlider min={0} max={PRICE_MAX} step={PRICE_STEP}
              value={[filters.minPrice ?? 0, filters.maxPrice ?? PRICE_MAX]}
              onChange={([min, max]) => f.setPriceRange(min === 0 ? null : min, max === PRICE_MAX ? null : max)}
              formatLabel={lakh} />
            <p className="mt-2 text-xs text-text-muted">Matches only the {pricedCount} cars with verified prices.</p>
          </>
        )}
      </FilterGroup>

      <FilterGroup title="Brand">
        <Checks items={visibleBrandIds} selected={filters.brands} onToggle={f.toggleBrand}
          count={count<string>((c, v) => c.brandId === v)} label={id => brands.find(b => b.id === id)?.name ?? id} />
        {filterBrandCount > TOP_BRANDS && (
          <button type="button" onClick={() => setShowAllBrands(s => !s)} aria-expanded={showAllBrands}
            className="mt-2 text-xs font-semibold text-accent hover:underline">
            {showAllBrands ? 'Show fewer brands' : `Show all ${filterBrandCount} brands`}
          </button>
        )}
      </FilterGroup>

      <FilterGroup title="Body type">
        <Checks<BodyType> items={BODY_TYPES} selected={filters.bodyTypes} onToggle={f.toggleBodyType} count={count<BodyType>((c, v) => c.bodyType === v)} />
      </FilterGroup>

      <FilterGroup title="Powertrain">
        <div className="flex flex-col gap-1.5 text-sm text-text-secondary" role="radiogroup" aria-label="Powertrain">
          {([['any', 'Any'], ['ev', 'Electric (EV)'], ['ice', 'Petrol, diesel, CNG & hybrid']] as const).map(([k, l]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="powertrain" checked={powertrain === k} className="h-4 w-4 accent-accent"
                onChange={() => setFilters(s => ({ ...s, fuelTypes: k === 'ev' ? ['Electric'] : k === 'ice' ? [...ICE_FUELS] : [] }))} />
              {l}
            </label>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Fuel type">
        <Checks<FuelType> items={FUEL_TYPES} selected={filters.fuelTypes} onToggle={f.toggleFuelType} count={count<FuelType>((c, v) => c.fuelTypes.includes(v))} />
      </FilterGroup>

      <FilterGroup title="Manual or automatic">
        <Checks<TransmissionGroup> items={TRANSMISSION_GROUPS} selected={filters.transmissionGroups} onToggle={f.toggleTransmissionGroup}
          count={count<TransmissionGroup>((c, v) => hasTransmissionGroup(c, v))} />
      </FilterGroup>

      <FilterGroup title="Transmission type" defaultOpen={false}>
        <Checks<TransmissionType> items={TRANSMISSION_TYPES} selected={filters.transmissions} onToggle={f.toggleTransmission}
          count={count<TransmissionType>((c, v) => c.transmissions.includes(v))} />
      </FilterGroup>

      <FilterGroup title="Seating">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Minimum seats">
          {[null, ...SEATING_OPTIONS].map(n => (
            <button key={n ?? 'any'} type="button" role="radio" aria-checked={filters.minSeats === n} onClick={() => f.setMinSeats(n)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${filters.minSeats === n ? 'border-accent bg-accent-light text-accent' : 'border-border text-text-secondary hover:border-accent'}`}>
              {n === null ? 'Any' : `${n}+`}
            </button>
          ))}
        </div>
      </FilterGroup>
    </div>
  );

  return (
    <div className="py-6">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">{heading}</h1>
        <p className="mt-1 text-sm text-text-secondary">{all.length} models from {brands.length} brands. Sale status, prices and specifications are labelled where not yet verified.</p>
      </header>

      <div className="flex items-start gap-6">
        <aside className="hidden w-72 shrink-0 lg:block" aria-label="Filters">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-card border border-border bg-white p-5 shadow-card">{sidebar}</div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-card border border-border bg-white p-3 shadow-card">
            <button type="button" onClick={() => setDrawer(true)} className="relative inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium lg:hidden">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />Filters
              {activeFilterCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-2xs font-bold text-white">{activeFilterCount}</span>}
            </button>
            <div className="relative min-w-[10rem] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
              <label htmlFor="car-search" className="sr-only">Search by car or manufacturer</label>
              <input id="car-search" type="search" value={filters.searchQuery} onChange={e => f.setSearch(e.target.value)} placeholder="Search by car or manufacturer"
                className="w-full rounded-lg border border-border bg-surface-muted py-2 pl-8 pr-3 text-sm outline-none focus:ring-2 focus:ring-accent" />
            </div>
            <label htmlFor="sort" className="sr-only">Sort by</label>
            <select id="sort" value={sort} onChange={e => setSort(e.target.value as SortOption)} className="rounded-lg border border-border bg-surface-muted py-2 pl-2 pr-7 text-sm outline-none focus:ring-2 focus:ring-accent">
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="mr-2 text-sm text-text-secondary" aria-live="polite">
              <strong className="text-text-primary">{filteredCars.length}</strong> {filteredCars.length === 1 ? 'car' : 'cars'} found
            </p>
            {filters.brands.map(id => <Chip key={id} label={brands.find(b => b.id === id)?.name ?? id} onRemove={() => f.toggleBrand(id)} />)}
            {filters.bodyTypes.map(v => <Chip key={v} label={v} onRemove={() => f.toggleBodyType(v)} />)}
            {filters.fuelTypes.map(v => <Chip key={v} label={v} onRemove={() => f.toggleFuelType(v)} />)}
            {filters.transmissionGroups.map(v => <Chip key={v} label={v} onRemove={() => f.toggleTransmissionGroup(v)} />)}
            {filters.transmissions.map(v => <Chip key={v} label={v} onRemove={() => f.toggleTransmission(v)} />)}
            {filters.minSeats !== null && <Chip label={`${filters.minSeats}+ seats`} onRemove={() => f.setMinSeats(null)} />}
            {(filters.minPrice !== null || filters.maxPrice !== null) && (
              <Chip label={`${formatPrice(filters.minPrice ?? 0)} – ${filters.maxPrice !== null ? formatPrice(filters.maxPrice) : 'any'}`} onRemove={() => f.setPriceRange(null, null)} />
            )}
            {sort.startsWith('price') && pricedCount < all.length && (
              <span className="text-xs text-text-muted">Cars without a verified price are listed last.</span>
            )}
          </div>

          {paged.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {paged.map(car => <CarCard key={car.id} car={car} />)}
            </div>
          ) : (
            <EmptyState title="No cars match these filters" description="Try removing a filter or searching for a different model." action={{ label: 'Clear filters and search', onClick: f.resetAll }} />
          )}

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1">
              <button type="button" onClick={() => goTo(page - 1)} disabled={page === 1} aria-label="Previous page" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                .map((p, i, arr) => (
                  <React.Fragment key={p}>
                    {i > 0 && p - arr[i - 1] > 1 && <span className="px-1 text-text-muted">…</span>}
                    <button type="button" onClick={() => goTo(p)} aria-current={p === page ? 'page' : undefined}
                      className={`h-9 min-w-[2.25rem] rounded-lg px-2 text-sm font-medium ${p === page ? 'bg-primary-900 text-white' : 'border border-border hover:bg-surface-dark'}`}>{p}</button>
                  </React.Fragment>
                ))}
              <button type="button" onClick={() => goTo(page + 1)} disabled={page === totalPages} aria-label="Next page" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
            </nav>
          )}
          {totalPages > 1 && <p className="mt-2 text-center text-xs text-text-muted">Page {page} of {totalPages} · {pluralise(filteredCars.length, 'car')}</p>}
        </div>
      </div>

      <Modal isOpen={drawer} onClose={() => setDrawer(false)} title="Filters" size="sm">
        {sidebar}
        <button type="button" onClick={() => setDrawer(false)} className="mt-5 w-full rounded-lg bg-accent py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
          Show {pluralise(filteredCars.length, 'car')}
        </button>
      </Modal>
    </div>
  );
};

export default CarsPage;
