import { useCallback, useMemo, useState } from 'react';
import type { BodyType, CarFilters, FuelType, SortOption, TransmissionGroup, TransmissionType } from '@/types';
import { carRepository } from '@/repositories/CarRepository';

export const DEFAULT_FILTERS: CarFilters = {
  brands: [],
  bodyTypes: [],
  fuelTypes: [],
  transmissions: [],
  transmissionGroups: [],
  minPrice: null,
  maxPrice: null,
  minSeats: null,
  searchQuery: '',
};

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter(x => x !== item) : [...list, item];
}

export function useCarFilters(initial: Partial<CarFilters> = {}) {
  const [filters, setFilters] = useState<CarFilters>(() => ({ ...DEFAULT_FILTERS, ...initial }));
  const [sort, setSort] = useState<SortOption>('name-asc');

  const setSearch = useCallback((q: string) => setFilters(f => ({ ...f, searchQuery: q })), []);
  const toggleBrand = useCallback((id: string) => setFilters(f => ({ ...f, brands: toggle(f.brands, id) })), []);
  const toggleBodyType = useCallback((b: BodyType) => setFilters(f => ({ ...f, bodyTypes: toggle(f.bodyTypes, b) })), []);
  const toggleFuelType = useCallback((x: FuelType) => setFilters(f => ({ ...f, fuelTypes: toggle(f.fuelTypes, x) })), []);
  const toggleTransmission = useCallback((t: TransmissionType) => setFilters(f => ({ ...f, transmissions: toggle(f.transmissions, t) })), []);
  const toggleTransmissionGroup = useCallback((g: TransmissionGroup) => setFilters(f => ({ ...f, transmissionGroups: toggle(f.transmissionGroups, g) })), []);
  const setPriceRange = useCallback((min: number | null, max: number | null) => setFilters(f => ({ ...f, minPrice: min, maxPrice: max })), []);
  const setMinSeats = useCallback((n: number | null) => setFilters(f => ({ ...f, minSeats: n })), []);
  const clearFilters = useCallback(() => setFilters(f => ({ ...DEFAULT_FILTERS, searchQuery: f.searchQuery })), []);
  const resetAll = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  /** Number of active filter groups (search text is not counted). */
  const activeFilterCount = useMemo(() =>
    [
      filters.brands.length > 0,
      filters.bodyTypes.length > 0,
      filters.fuelTypes.length > 0,
      filters.transmissions.length > 0,
      filters.transmissionGroups.length > 0,
      filters.minPrice !== null || filters.maxPrice !== null,
      filters.minSeats !== null,
    ].filter(Boolean).length,
  [filters]);

  const filteredCars = useMemo(
    () => carRepository.sortCars(carRepository.filterCars(filters), sort),
    [filters, sort],
  );

  return {
    filters, setFilters, sort, setSort,
    setSearch, toggleBrand, toggleBodyType, toggleFuelType, toggleTransmission, toggleTransmissionGroup,
    setPriceRange, setMinSeats, clearFilters, resetAll,
    activeFilterCount, filteredCars,
  };
}
