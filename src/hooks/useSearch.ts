import { useCallback, useMemo, useState } from 'react';
import type { SearchSuggestion } from '@/types';
import { carRepository } from '@/repositories/CarRepository';
import { brandRepository } from '@/repositories/BrandRepository';
import { LOCALSTORAGE_KEYS, RECENT_SEARCHES_LIMIT } from '@/constants';
import { getBrandUrl, getCarUrl } from '@/utils/carHelpers';
import { createIdStore, useIdStore } from './persistentIdStore';

/** Recent search strings (reuses the id-store mechanism; any non-empty string is valid). */
const recentSearchStore = createIdStore(LOCALSTORAGE_KEYS.RECENT_SEARCHES, s => s.trim().length > 0, RECENT_SEARCHES_LIMIT);

export function getSearchSuggestions(query: string, limit = 8): SearchSuggestion[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const brands: SearchSuggestion[] = brandRepository
    .getAllBrands()
    .filter(b => b.name.toLowerCase().includes(q))
    .slice(0, 3)
    .map(b => ({ type: 'brand', label: b.name, href: getBrandUrl(b.slug) }));
  const cars: SearchSuggestion[] = carRepository
    .searchCars(q)
    .slice(0, limit - brands.length)
    .map(c => ({ type: 'car', label: `${c.brandName} ${c.model}`, href: getCarUrl(c) }));
  return [...brands, ...cars];
}

export function useSearch() {
  const [query, setQuery] = useState('');
  const recentSearches = useIdStore(recentSearchStore);
  const suggestions = useMemo(() => getSearchSuggestions(query), [query]);

  const commitSearch = useCallback((q: string) => {
    const t = q.trim();
    if (!t) return;
    recentSearchStore.set([t, ...recentSearchStore.get().filter(s => s !== t)]);
  }, []);

  return { query, setQuery, suggestions, recentSearches, commitSearch };
}
