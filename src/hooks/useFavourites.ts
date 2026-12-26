import { useCallback } from 'react';
import { LOCALSTORAGE_KEYS } from '@/constants';
import { carRepository } from '@/repositories/CarRepository';
import { createIdStore, useIdStore } from './persistentIdStore';

export const favouritesStore = createIdStore(
  LOCALSTORAGE_KEYS.FAVOURITES,
  id => carRepository.getCarById(id) !== undefined,
);

export function useFavourites() {
  const favouriteIds = useIdStore(favouritesStore);

  const toggle = useCallback((carId: string) => {
    const cur = favouritesStore.get();
    favouritesStore.set(cur.includes(carId) ? cur.filter(id => id !== carId) : [...cur, carId]);
  }, []);

  const isFavourite = useCallback((carId: string) => favouriteIds.includes(carId), [favouriteIds]);
  const clear = useCallback(() => favouritesStore.set([]), []);

  return { favouriteIds, toggle, isFavourite, clear };
}
