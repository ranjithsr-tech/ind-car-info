import type { BodyType, CarFilters, FuelType, SortOption, TransmissionGroup, TransmissionType } from '@/types';
import { BODY_TYPES, FUEL_TYPES, SORT_OPTIONS, TRANSMISSION_GROUPS, TRANSMISSION_TYPES } from '@/constants';
import { DEFAULT_FILTERS } from '@/hooks/useCarFilters';

/**
 * URL <-> filter state. Keys: q, brand, bodyType, fuelType, transmission, gearbox,
 * seats, minPrice, maxPrice, sort. Multi-values are comma-separated.
 */
const list = <T extends string>(p: URLSearchParams, key: string, allowed: readonly T[]): T[] =>
  (p.get(key) ?? '').split(',').filter((v): v is T => (allowed as readonly string[]).includes(v));

const int = (p: URLSearchParams, key: string): number | null => {
  const n = Number(p.get(key));
  return p.has(key) && Number.isInteger(n) && n > 0 ? n : null;
};

export function parseFilterParams(p: URLSearchParams, knownBrandIds: string[]): { filters: CarFilters; sort: SortOption } {
  const sortValue = p.get('sort');
  const sort = SORT_OPTIONS.some(o => o.value === sortValue) ? (sortValue as SortOption) : 'name-asc';
  return {
    sort,
    filters: {
      ...DEFAULT_FILTERS,
      searchQuery: p.get('q') ?? '',
      brands: list(p, 'brand', knownBrandIds),
      bodyTypes: list<BodyType>(p, 'bodyType', BODY_TYPES),
      fuelTypes: list<FuelType>(p, 'fuelType', FUEL_TYPES),
      transmissions: list<TransmissionType>(p, 'transmission', TRANSMISSION_TYPES),
      transmissionGroups: list<TransmissionGroup>(p, 'gearbox', TRANSMISSION_GROUPS),
      minSeats: int(p, 'seats'),
      minPrice: int(p, 'minPrice'),
      maxPrice: int(p, 'maxPrice'),
    },
  };
}

export function serializeFilterParams(f: CarFilters, sort: SortOption): URLSearchParams {
  const p = new URLSearchParams();
  if (f.searchQuery.trim()) p.set('q', f.searchQuery.trim());
  if (f.brands.length) p.set('brand', f.brands.join(','));
  if (f.bodyTypes.length) p.set('bodyType', f.bodyTypes.join(','));
  if (f.fuelTypes.length) p.set('fuelType', f.fuelTypes.join(','));
  if (f.transmissions.length) p.set('transmission', f.transmissions.join(','));
  if (f.transmissionGroups.length) p.set('gearbox', f.transmissionGroups.join(','));
  if (f.minSeats !== null) p.set('seats', String(f.minSeats));
  if (f.minPrice !== null) p.set('minPrice', String(f.minPrice));
  if (f.maxPrice !== null) p.set('maxPrice', String(f.maxPrice));
  if (sort !== 'name-asc') p.set('sort', sort);
  return p;
}
