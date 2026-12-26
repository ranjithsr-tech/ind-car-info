import { useCallback } from 'react';
import { LOCALSTORAGE_KEYS, RECENT_VIEWS_LIMIT } from '@/constants';
import { carRepository } from '@/repositories/CarRepository';
import { createIdStore, useIdStore } from './persistentIdStore';

export const recentViewsStore = createIdStore(
  LOCALSTORAGE_KEYS.RECENT_VIEWS,
  id => carRepository.getCarById(id) !== undefined,
  RECENT_VIEWS_LIMIT,
);

export function useRecentlyViewed() {
  const recentIds = useIdStore(recentViewsStore);

  const addView = useCallback((carId: string) => {
    const cur = recentViewsStore.get();
    if (cur[0] === carId) return;
    recentViewsStore.set([carId, ...cur.filter(id => id !== carId)]);
  }, []);

  return { recentIds, addView };
}
